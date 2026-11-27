"use client";

import { Button } from "@ui-sdk/react/button";
import { ScanSearch } from "lucide-react";

import { MAX_QUERY_CHARS, type AskState } from "@/lib/ask";
import { formatCount, plural, relativeTime } from "@/lib/format";
import { describeSync } from "@/lib/sync-panel";
import { syncProgress } from "@/lib/sync-progress";
import type { FilterResult, FilterState, Snapshot, SyncState } from "@/lib/types";

import { EmptyState } from "./empty-state";
import { quietAnswer } from "./styles";
import { useMinuteClock } from "./sync-status";
import { SyncStepsList } from "./sync-steps";

const narrowing = (filter: FilterState): boolean =>
  filter.collection !== "everything" ||
  filter.author !== null ||
  filter.keyword.trim() !== "" ||
  filter.timeRange !== "all" ||
  filter.mediaOnly;

export const solidButton = (label: string, action: () => void) => (
  <Button data-variant="solid" onClick={action} className="pressable focus-ring h-9 px-4">
    {label}
  </Button>
);

function SyncingPosts({ sync }: { sync: SyncState }) {
  const clock = useMinuteClock();
  const now = clock === null ? sync.readAt : Math.max(clock, sync.readAt);
  const firstSync = sync.lastCompleteRunAt === null;
  if (describeSync(sync, sync.readAt).kind === "requested") {
    return (
      <EmptyState title="Syncing your saved posts">
        The sync starts within half a minute. Your bookmarks and likes show up here when it finishes.
      </EmptyState>
    );
  }
  const progress = syncProgress(sync);
  const step = progress.phases.findIndex((phase) => phase.status === "current") + 1;
  return (
    <EmptyState
      title={firstSync ? "Your first sync is running" : "Syncing your saved posts"}
      details={
        <div className="w-[min(22rem,calc(100vw-5rem))] rounded-[14px] bg-sunken p-4">
          <p className="mb-3 flex items-baseline justify-between gap-3 text-[12px] font-medium text-ink-muted tabular-nums">
            <span>
              Step {step} of {progress.phases.length}
            </span>
            {progress.startedAt ? <span>Started {relativeTime(progress.startedAt, now)}</span> : null}
          </p>
          <SyncStepsList progress={progress} tone="page" />
        </div>
      }
    >
      {firstSync ? "Magpie is pulling in your whole history. " : null}
      Your bookmarks and likes show up here when the sync finishes.
    </EmptyState>
  );
}

const syncing = (sync: SyncState): boolean => {
  const kind = describeSync(sync, sync.readAt).kind;
  return kind === "running" || kind === "requested";
};

export function emptyPosts(snapshot: Snapshot, sync: SyncState, result: FilterResult, clear: () => void, clearCategories: () => void, find: (query: string) => void) {
  const filter = result.state;
  if ((!snapshot.storeExists || snapshot.posts.length === 0) && syncing(sync)) return <SyncingPosts sync={sync} />;
  if (!snapshot.storeExists) {
    return (
      <EmptyState title="Nothing has synced yet">
        The sync job has not run on this computer. After its first run, every bookmark and like shows up here.
      </EmptyState>
    );
  }
  if (snapshot.posts.length === 0) {
    return (
      <EmptyState title="No saved posts yet">
        Bookmark or like a post on X and it appears here after the next sync.
      </EmptyState>
    );
  }
  const selected = filter.topicIds.length + filter.areaIds.length;
  const keyword = filter.keyword.trim();
  if (keyword !== "") {
    return (
      <EmptyState
        title="No posts match"
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button data-variant="solid" onClick={() => find(keyword.slice(0, MAX_QUERY_CHARS))} className="pressable focus-ring h-9 gap-1.5 px-4">
              <ScanSearch className="size-3.5" aria-hidden="true" />
              Find by meaning
            </Button>
            <Button onClick={clear} className={quietAnswer}>
              Clear filters
            </Button>
          </div>
        }
      >
        Nothing you saved says “{keyword}” under these filters. Find it by meaning to catch posts about it in other words, or try fewer words.
      </EmptyState>
    );
  }
  if (narrowing(filter)) {
    return (
      <EmptyState title="No posts match" action={solidButton("Clear filters", clear)}>
        No saved post fits every filter that is on. Widen the time range or remove a filter.
      </EmptyState>
    );
  }
  if (filter.unfiled) {
    return (
      <EmptyState title="Nothing is unfiled">
        Every saved post has at least one topic it clearly belongs to.
      </EmptyState>
    );
  }
  if (selected > 1) {
    return (
      <EmptyState title="No post is in all of these" action={solidButton("Clear categories", clearCategories)}>
        Selecting several categories shows only posts that are in every one. Remove one to see more.
      </EmptyState>
    );
  }
  if (selected === 1) {
    return (
      <EmptyState title="No posts here yet">
        Nothing you saved matches this category so far. New saves are sorted into it on every sync.
      </EmptyState>
    );
  }
  return (
    <EmptyState title="No posts to show">
      Every saved post is in a hidden category. Use Show hidden in the sidebar to see them.
    </EmptyState>
  );
}

export function emptyAsk(ask: AskState, anyMatch: boolean, retry: () => void, clearFilters: () => void) {
  if (ask.status === "running") {
    return (
      <EmptyState title="Judging your saved posts">
        Matches appear here as they are found, strongest first.
      </EmptyState>
    );
  }
  if (ask.scores.length === 0) {
    return (
      <EmptyState title="The search could not be run" action={solidButton("Try again", retry)}>
        {ask.refusal ?? "No post could be judged. Check that this computer is online, then try again."}
      </EmptyState>
    );
  }
  if (anyMatch) {
    return (
      <EmptyState title="No matches under these filters" action={solidButton("Clear filters", clearFilters)}>
        Posts match “{ask.query}”, but none of them fit the filters that are on.
      </EmptyState>
    );
  }
  if (ask.failed > 0) {
    return (
      <EmptyState title="Some posts could not be read" action={solidButton("Try again", retry)}>
        <span className="tabular-nums">{formatCount(ask.failed)}</span> {plural(ask.failed, "post")} could not be read, so matches may be missing. Check that this computer is online, then try again.
      </EmptyState>
    );
  }
  return (
    <EmptyState title="Nothing matches">
      No saved post is about “{ask.query}”. Try describing the topic in other words.
    </EmptyState>
  );
}

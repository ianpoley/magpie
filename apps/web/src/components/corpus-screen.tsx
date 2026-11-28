"use client";

import { Button } from "@ui-sdk/react/button";
import { createDialogController, Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@ui-sdk/react/dialog";
import { toast } from "@ui-sdk/react/toast";
import { Menu as MenuIcon, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { pinQuery, purgeRemoved, removePost, restorePost } from "@/app/actions";
import {
  applyFilter,
  DEFAULT_FILTER,
  inView,
  MOST_SAVED_AUTHORS,
  mostSavedAuthors,
  postChips,
  selectTopicOnly,
  toggleArea,
  toggleAuthor,
  toggleTopic,
  toggleUnfiled,
} from "@/lib/filter";
import { linkedQuery, withView, type LinkedFilter, type LinkedView } from "@/lib/filter-url";
import { formatCount, plural } from "@/lib/format";
import { debugSnapshot, debugSyncState, homeDebugFlags } from "@/lib/home-debug-flags";
import { listHeading } from "@/lib/list-heading";
import { resourcesFor } from "@/lib/resources";
import { similarPosts } from "@/lib/similar";
import type { FilterState, Post, SettingsState, Snapshot, SyncState } from "@/lib/types";
import { updateDebugFlags } from "@/lib/update-debug-flags";

import { emitMagpie } from "./magpie-events";
import { AnswerCard } from "./answer-card";
import { CategoryDialogs, createCategoryEdits } from "./category-menu";
import { ConnectXDialog, createConnectXController } from "./connect-x-dialog";
import { createSettingsController, SettingsDialog, settingsNeedAttention } from "./settings-dialog";
import { areaNode } from "./category-tree";
import { emptyAsk, emptyPosts, solidButton } from "./corpus-empty";
import { EmptyState } from "./empty-state";
import { Flock } from "./flock";
import { PageHeader } from "./page-header";
import { postCardOpen } from "./post-card";
import { PostDialog } from "./post-dialog";
import { saveLayout, type PostLayout } from "./post-layout";
import { PostList } from "./post-list";
import { createPostTopicsController, PostTopicsEditor } from "./post-topics-editor";
import { ConfirmRemove, createConfirmRemoveController, createRemovedPostsController, RemovedPosts } from "./removed-posts";
import { ResourcesView } from "./resources-view";
import { runAction } from "./run-action";
import { useRefreshOnFocus, useScreenShortcuts } from "./screen-listeners";
import { Sidebar, type SidebarProps } from "./sidebar";
import { SidebarDeck } from "./sidebar-deck";
import { useSettledKeyword } from "./settled-keyword";
import { SidebarResizer } from "./sidebar-resizer";
import { useSyncStatus } from "./sync-status";
import { joinQuery, useDebugFlagActive, useDebugFlagQuery, useDebugFlagValue } from "./debug-flags/client";
import { iconButton } from "./styles";
import { TipProvider } from "./tip";
import { Toasts } from "./toasts";
import { useAddressSync } from "./use-address-sync";
import { useAskSession } from "./use-ask-session";
import { prefersReducedMotion } from "./reduced-motion";

const RESOURCE_KINDS = [
  { value: "repo", label: "Repos", none: "No repos here" },
  { value: "package", label: "Packages", none: "No packages here" },
  { value: "video", label: "Videos", none: "No videos here" },
  { value: "page", label: "Pages", none: "No pages here" },
];

const RESOURCE_ROWS = 100;
const SIMILAR_POSTS = 4;
const DEBUG_FLAG_SETS = [homeDebugFlags, updateDebugFlags];

const SIDE_BUTTON =
  "focus-ring-side pressable flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-side-hover px-3 text-[13px] font-semibold text-side-ink hover:bg-side-wash";
const SIDE_CLOSE = "focus-ring-side pressable flex size-8 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-side-ink hover:bg-side-hover";

const randomItem = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const focusWhenShown = (postId: string, framesLeft: number) => {
  const card = document.querySelector<HTMLElement>(postCardOpen(postId));
  if (card && !card.closest("[inert]")) card.focus({ preventScroll: true });
  else if (framesLeft > 0) requestAnimationFrame(() => focusWhenShown(postId, framesLeft - 1));
};

export function CorpusScreen({
  snapshot: storedSnapshot,
  sync: initialSync,
  now,
  linked,
  view: initialView,
  layout: initialLayout,
  closedSections,
  settings: initialSettings,
}: {
  snapshot: Snapshot;
  sync: SyncState;
  now: number;
  linked: LinkedFilter;
  view: LinkedView;
  layout: PostLayout;
  closedSections: string[];
  settings: SettingsState;
}) {
  const router = useRouter();
  const fakePosts = useDebugFlagValue(homeDebugFlags.posts, "default");
  const snapshot = useMemo(() => debugSnapshot(storedSnapshot, fakePosts), [storedSnapshot, fakePosts]);
  const [filter, setFilter] = useState<FilterState>(() => ({ ...DEFAULT_FILTER, ...linked }));
  const [view, setView] = useState<LinkedView>(initialView);
  const [layout, setLayout] = useState(initialLayout);
  const [resourceKind, setResourceKind] = useState("all");
  const [expanded, setExpanded] = useState<string[]>(() => [
    ...new Set(snapshot.topics.flatMap((topic) => (topic.areaId !== null && linked.topicIds.includes(topic.id) ? [areaNode(topic.areaId)] : []))),
  ]);
  const [postDialog] = useState(() => createDialogController<string>());
  const [connectX] = useState(createConnectXController);
  const [settingsDialog] = useState(createSettingsController);
  const [settings, setSettings] = useState(initialSettings);
  const { state: liveSyncState, update: updateSync } = useSyncStatus(initialSync);
  const fakeSync = useDebugFlagValue(homeDebugFlags.sync, "default");
  const fakeStage = useDebugFlagValue(homeDebugFlags.syncStage, "default");
  const fakeKeyFile = useDebugFlagActive(homeDebugFlags.keyFile);
  const sync = useMemo(
    () => ({ state: debugSyncState(liveSyncState, fakeSync, fakeStage, fakeKeyFile), update: updateSync }),
    [liveSyncState, updateSync, fakeSync, fakeStage, fakeKeyFile],
  );
  const [removedPosts] = useState(createRemovedPostsController);
  const [confirmRemove] = useState(createConfirmRemoveController);
  const [sidebarPanel] = useState(() => createDialogController());
  const [categoryEdits] = useState(createCategoryEdits);
  const [topicsEditor] = useState(createPostTopicsController);
  const [edited, setEdited] = useState<{ view: string; ids: string[] }>({ view: "", ids: [] });

  useRefreshOnFocus();
  useScreenShortcuts(settingsDialog);

  const keyword = useSettledKeyword(filter.keyword, snapshot.posts);
  const listView = JSON.stringify({ ...filter, keyword });
  const held = new Set(edited.view === listView ? edited.ids : []);
  const holdPost = (postId: string) =>
    setEdited((current) => {
      if (current.view !== listView) return { view: listView, ids: [postId] };
      return current.ids.includes(postId) ? current : { view: listView, ids: [...current.ids, postId] };
    });
  const browsed = applyFilter(snapshot, { ...filter, keyword }, now, held);
  const session = useAskSession(snapshot, browsed.state, now, () => setFilter((current) => ({ ...current, keyword: "" })));
  const { ask } = session;
  const result = session.ranked ?? browsed;
  const applied = result.state;

  const shownQuery = joinQuery(withView(linkedQuery(browsed.state), view), useDebugFlagQuery(DEBUG_FLAG_SETS));
  const heldSelection = withView(linkedQuery({ ...filter, keyword: "" }), view);
  const appliedSelection = withView(linkedQuery({ ...browsed.state, keyword: "" }), view);
  useAddressSync({ query: shownQuery, heldSelection, appliedSelection }, (addressed, addressedView) => {
    session.leaveIfAsking();
    setFilter((current) => ({ ...current, ...addressed }));
    setView(addressedView);
  });

  const disconnected = sync.state.connection === "not_connected";
  useEffect(() => {
    if (disconnected) router.refresh();
  }, [disconnected, router]);

  const topicsById = new Map(snapshot.topics.map((topic) => [topic.id, topic]));
  const areasById = new Map(snapshot.areas.map((area) => [area.id, area]));
  const postsById = new Map(snapshot.posts.map((post) => [post.id, post]));

  const shownPosts = snapshot.posts.filter((post) => applied.revealHidden || !post.hidden);
  const totals = {
    everything: shownPosts.length,
    bookmarks: shownPosts.filter((post) => post.bookmarked).length,
    likes: shownPosts.filter((post) => post.liked).length,
  };
  const authors = mostSavedAuthors(
    snapshot.posts.filter(inView({ ...applied, author: null }, now)),
    applied.revealHidden,
    MOST_SAVED_AUTHORS,
    applied.author,
  );
  const authorHandles = new Set(shownPosts.map((post) => post.authorHandle.toLowerCase()));
  const authorName =
    applied.author === null
      ? null
      : (snapshot.posts.find((post) => post.authorHandle.toLowerCase() === applied.author?.toLowerCase())?.authorName ?? null);

  const shownSelection = (current: FilterState): FilterState => ({ ...current, topicIds: applied.topicIds, areaIds: applied.areaIds });

  const selectTopic = (topicId: number, givenAreaId?: number | null) => {
    const areaId = givenAreaId === undefined ? topicsById.get(topicId)?.areaId : givenAreaId;
    if (ask) session.leave();
    if (areaId != null) setExpanded((open) => (open.includes(areaNode(areaId)) ? open : [...open, areaNode(areaId)]));
    setFilter((current) => selectTopicOnly(current, topicId));
    setView("posts");
  };
  const selectAuthor = (author: string) => {
    setFilter((current) => ({ ...current, author }));
    setView("posts");
  };
  const showAuthor = (author: string) => {
    if (ask) session.leave();
    setFilter((current) => ({ ...current, author, keyword: "", topicIds: [], areaIds: [], unfiled: false }));
    setView("posts");
  };
  const clearCategories = () => setFilter((current) => ({ ...current, topicIds: [], areaIds: [], unfiled: false }));
  const clearPills = () => setFilter((current) => ({ ...current, topicIds: [], areaIds: [], unfiled: false, author: null, keyword: "" }));
  const clearAll = () => setFilter((current) => ({ ...DEFAULT_FILTER, sort: current.sort, revealHidden: current.revealHidden }));
  const pin = async () => {
    if (!ask) return;
    const pinned = await runAction(pinQuery(ask.query, ask.scores));
    if (!pinned) return;
    selectTopic(pinned.topicId, pinned.areaId);
    toast.success("Pinned as a topic");
    emitMagpie("pin");
  };

  const copyLink = (post: Post) => {
    navigator.clipboard.writeText(post.url).then(
      () => {
        toast.success("Link copied");
        emitMagpie("copy");
      },
      () => toast.error("The link could not be copied"),
    );
  };
  const restore = async (postId: string) => {
    await runAction(restorePost(postId));
  };
  const undoRemove = async (postId: string) => {
    if (await runAction(restorePost(postId))) focusWhenShown(postId, 60);
  };
  const emptyRemoved = async () => {
    const emptied = await runAction(purgeRemoved());
    if (!emptied) return;
    removedPosts.close();
    toast.success(`Emptied ${formatCount(emptied.purged)} removed ${plural(emptied.purged, "post")}`);
  };
  const remove = async (post: Post) => {
    void confirmRemove.open({ payload: post });
  };
  const focusAfterRemove = useRef<string | null>(null);
  const removeConfirmed = async (post: Post) => {
    const at = result.posts.findIndex((other) => other.id === post.id);
    focusAfterRemove.current = at === -1 ? null : (result.posts[at + 1]?.id ?? result.posts[at - 1]?.id ?? null);
    if (!(await runAction(removePost(post.id)))) {
      focusAfterRemove.current = null;
      return;
    }
    postDialog.close();
    emitMagpie("remove");
    toast.success("Removed from corpus", { action: { label: "Undo", onAction: () => undoRemove(post.id) } });
  };
  const surprise = () => {
    if (result.posts.length === 0) return;
    emitMagpie("surprise");
    void postDialog.open({ payload: randomItem(result.posts).id });
  };

  const sidebar: SidebarProps = {
    snapshot,
    sync,
    connectX,
    settings: settingsDialog,
    settingsAttention: settingsNeedAttention(settings, sync.state),
    filter: applied,
    viewed: inView(applied, now),
    totals,
    authors,
    expanded,
    removedPosts,
    categoryEdits,
    closedSections,
    onCollection: (collection) => setFilter((current) => ({ ...current, collection })),
    onExpandedChange: setExpanded,
    onToggleTopic: (topicId) => {
      if (ask) session.leave();
      setFilter((current) => toggleTopic(shownSelection(current), topicId));
    },
    onToggleArea: (areaId) => {
      if (ask) session.leave();
      setFilter((current) => toggleArea(shownSelection(current), areaId));
    },
    onToggleUnfiled: () => {
      if (ask) session.leave();
      setFilter((current) => toggleUnfiled(current));
    },
    onToggleAuthor: (handle) => setFilter((current) => toggleAuthor(current, handle)),
    onRevealHidden: (revealHidden) => setFilter((current) => ({ ...current, revealHidden })),
  };

  const contentColumn = useRef<HTMLDivElement>(null);

  const pendingCite = useRef<string | null>(null);
  const showCited = (postId: string) => {
    const card = document.querySelector<HTMLElement>(postCardOpen(postId));
    if (!card) {
      if (postsById.has(postId)) void postDialog.open({ payload: postId });
      return;
    }
    card.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    card.focus({ preventScroll: true });
  };
  const cite = (postId: string) => {
    session.markCited(postId);
    if (!sidebarPanel.isOpen()) {
      showCited(postId);
      return;
    }
    pendingCite.current = postId;
    sidebarPanel.close();
  };
  const { asked, writing, answerNews } = session;
  const deckButton = (
    <Button onClick={session.openAnswer} className={SIDE_BUTTON}>
      <span className="relative flex">
        <Sparkles className="size-3.5" aria-hidden="true" />
        {answerNews ? (
          <span
            aria-hidden="true"
            className={`absolute -top-1 -right-1 size-2 rounded-full bg-primary-fill shadow-[0_0_0_2px_var(--color-side-0)] ${writing ? "animate-pulse motion-reduce:animate-none" : ""}`}
          />
        ) : null}
      </span>
      <span className="@max-[17rem]:sr-only">{asked ? "Answer" : "Ask"}</span>
      {answerNews ? <span className="sr-only">. {answerNews}</span> : null}
    </Button>
  );
  const answerCard = {
    ask: asked,
    chat: session.chat,
    snapshot,
    postsById,
    listed: new Set(result.posts.map((post) => post.id)),
    cited: session.cited,
    onAsk: session.startAsk,
    onFollowUp: session.followUp,
    onRetryAnswer: session.retryAnswer,
    onRetryAsk: session.retryAsk,
    onCite: cite,
    onNew: session.newChat,
    onFilters: () => session.swapDeck("filters"),
    onAnswerSettings: () => void settingsDialog.open({ payload: "answers" }),
  };
  const { eyebrow, title, detail } = listHeading(snapshot, applied, authorName);
  const allGroups = view === "resources" ? resourcesFor(snapshot, result.posts) : [];
  const groups = resourceKind === "all" ? allGroups : allGroups.filter((group) => group.resource.kind === resourceKind);
  const kinds = RESOURCE_KINDS.filter((kind) => kind.value === resourceKind || allGroups.some((group) => group.resource.kind === kind.value));
  const shownKind = RESOURCE_KINDS.find((kind) => kind.value === resourceKind);
  const listKey = JSON.stringify([ask?.query, applied.collection, applied.topicIds, applied.areaIds, applied.unfiled, applied.author, keyword, applied.timeRange, applied.sort, applied.mediaOnly, applied.revealHidden]);

  return (
    <TipProvider>
      <div className="flex min-h-dvh">
        <aside id="sidebar" className="w-sidebar sticky top-0 z-10 hidden h-dvh shrink-0 lg:block">
          <SidebarDeck deck={session.deck} onSwap={session.swapDeck} filters={<Sidebar {...sidebar} headerAction={deckButton} />} answer={<AnswerCard {...answerCard} />} />
          <SidebarResizer controls="sidebar" />
        </aside>

        <main className="bg-wash relative min-w-0 flex-1">
          <Flock count={result.posts.length} collection={totals.everything} asking={ask?.status === "running"} column={contentColumn} />
          <div className="relative z-[1] mx-auto flex max-w-[800px] flex-col pt-4 pb-24 lg:pt-10">
            <PageHeader
              menuButton={
                <DialogTrigger controller={sidebarPanel} aria-label="Open filters" className={`${iconButton} size-10 bg-surface text-ink shadow-card lg:hidden`}>
                  <MenuIcon aria-hidden="true" />
                </DialogTrigger>
              }
              eyebrow={eyebrow}
              title={title}
              detail={detail}
              onSurprise={surprise}
              canSurprise={result.posts.length > 0}
              mode={session.mode}
              keyword={filter.keyword}
              askDraft={session.draft}
              ask={ask}
              intent={session.intent}
              timeRange={applied.timeRange}
              sort={applied.sort}
              mediaOnly={applied.mediaOnly}
              onKeyword={(next) => setFilter((current) => ({ ...current, keyword: next }))}
              onAskDraft={session.setDraft}
              onRun={asked ? session.startAsk : session.startFind}
              onLeaveAsk={session.leave}
              onPin={pin}
              onRetry={session.retryAsk}
              onShowAnswer={() => {
                session.swapDeck("answer");
                void sidebarPanel.open();
              }}
              onTimeRange={(timeRange) => setFilter((current) => ({ ...current, timeRange }))}
              onSort={(sort) => setFilter((current) => ({ ...current, sort }))}
              onMediaOnly={(mediaOnly) => setFilter((current) => ({ ...current, mediaOnly }))}
              layout={layout}
              onLayout={(next) => {
                saveLayout(next);
                setLayout(next);
              }}
              view={view}
              onView={setView}
              posts={result.posts}
              bookmarked={result.posts.filter((post) => post.bookmarked).length}
              liked={result.posts.filter((post) => post.liked).length}
              resourceCount={view === "resources" ? groups.length : null}
              kinds={view === "resources" && kinds.length > 1 ? kinds : []}
              resourceKind={resourceKind}
              onResourceKind={setResourceKind}
              filter={applied}
              topicsById={topicsById}
              areasById={areasById}
              authorName={authorName}
              onRemoveTopic={sidebar.onToggleTopic}
              onRemoveArea={sidebar.onToggleArea}
              onRemoveUnfiled={sidebar.onToggleUnfiled}
              onRemoveAuthor={() => setFilter((current) => ({ ...current, author: null }))}
              onClearPills={clearPills}
              onSelectTopic={(topicId) => selectTopic(topicId)}
            />
            <div ref={contentColumn} className="flex flex-col gap-5 px-4 pt-3 sm:px-8">

              {ask && result.posts.length === 0 ? (
                emptyAsk(ask, ask.scores.some((score) => score.probability >= (ask.bands?.unsure ?? 1)), session.retryAsk, clearAll)
              ) : view === "posts" ? (
                result.posts.length === 0 ? (
                  emptyPosts(snapshot, sync.state, result, clearAll, clearCategories, session.startFind)
                ) : (
                  <PostList
                    key={listKey}
                    posts={result.posts}
                    unsureStart={result.unsureStart}
                    filter={applied}
                    layout={layout}
                    cited={session.cited}
                    ranked={ask !== null}
                    arriving={ask?.status === "running"}
                    topicsById={topicsById}
                    dialog={postDialog}
                    topicsEditor={topicsEditor}
                    onSelectTopic={selectTopic}
                    onSelectAuthor={selectAuthor}
                    onCopyLink={copyLink}
                    onRemove={remove}
                  />
                )
              ) : groups.length === 0 ? (
                result.posts.length === 0 ? (
                  emptyPosts(snapshot, sync.state, result, clearAll, clearCategories, session.startFind)
                ) : shownKind && allGroups.length > 0 ? (
                  <EmptyState title={shownKind.none} action={solidButton("Show all kinds", () => setResourceKind("all"))}>
                    These posts link to other kinds of resources.
                  </EmptyState>
                ) : (
                  <EmptyState title="No resources here">
                    None of these posts link to a repo, package, video, or page that could be read. They are still listed under Posts.
                  </EmptyState>
                )
              ) : (
                <>
                  <ResourcesView key={listKey} groups={groups.slice(0, RESOURCE_ROWS)} dialog={postDialog} />
                  {groups.length > RESOURCE_ROWS ? (
                    <p className="text-center text-[13px] text-ink-muted">
                      Showing the {RESOURCE_ROWS} most saved of <span className="tabular-nums">{formatCount(groups.length)}</span>.
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </main>
      </div>

      <Dialog
        controller={sidebarPanel}
        onOpenChangeComplete={(open) => {
          const postId = pendingCite.current;
          pendingCite.current = null;
          if (!open && postId !== null) window.requestAnimationFrame(() => showCited(postId));
        }}
      >
        <DialogBackdrop />
        <DialogContent
          initialFocus="content"
          className="inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-[min(19rem,calc(100%-3rem))] gap-0 overflow-visible rounded-none border-0 bg-transparent p-0 shadow-none data-ending-style:-translate-x-6 data-starting-style:-translate-x-6"
        >
          <DialogTitle className="sr-only">Filters and answer</DialogTitle>
          <SidebarDeck
            deck={session.deck}
            onSwap={session.swapDeck}
            filters={
              <Sidebar
                {...sidebar}
                headerAction={
                  <div className="flex items-center gap-1">
                    {deckButton}
                    <DialogClose aria-label="Close filters" className={SIDE_CLOSE}>
                      <X className="size-4" aria-hidden="true" />
                    </DialogClose>
                  </div>
                }
              />
            }
            answer={
              <AnswerCard
                {...answerCard}
                headerAction={
                  <DialogClose aria-label="Close answer" className={SIDE_CLOSE}>
                    <X className="size-4" aria-hidden="true" />
                  </DialogClose>
                }
              />
            }
          />
        </DialogContent>
      </Dialog>

      <PostDialog
        controller={postDialog}
        postsById={postsById}
        topics={snapshot.topics}
        areas={snapshot.areas}
        topicsById={topicsById}
        chipsFor={(post) => postChips(post, applied)}
        similarFor={(post) => similarPosts(snapshot, post, shownPosts, SIMILAR_POSTS)}
        quotedByFor={(post) => shownPosts.filter((other) => other.quoted?.id === post.id)}
        isAuthor={(handle) => authorHandles.has(handle.toLowerCase())}
        onShowAuthor={showAuthor}
        neighborsOf={(postId) => {
          const at = result.posts.findIndex((post) => post.id === postId);
          if (at === -1) return { previous: null, next: null };
          return { previous: result.posts[at - 1]?.id ?? null, next: result.posts[at + 1]?.id ?? null };
        }}
        activeTopicIds={applied.topicIds}
        keyword={applied.keyword === "" ? "" : keyword}
        onSelectTopic={selectTopic}
        onSelectAuthor={selectAuthor}
        onCopyLink={copyLink}
        onRemove={remove}
        onEditTopics={holdPost}
      />
      <PostTopicsEditor
        controller={topicsEditor}
        postsById={postsById}
        topics={snapshot.topics}
        areas={snapshot.areas}
        topicsById={topicsById}
        listed={new Set(result.posts.map((post) => post.id))}
        onSelectTopic={selectTopic}
        onEdit={holdPost}
      />
      <SettingsDialog controller={settingsDialog} settings={initialSettings} sync={sync} connectX={connectX} onLoad={setSettings} />
      <ConnectXDialog controller={connectX} sync={sync} />
      <RemovedPosts controller={removedPosts} posts={snapshot.removed} onRestore={restore} onEmpty={emptyRemoved} />
      <ConfirmRemove
        controller={confirmRemove}
        onConfirm={removeConfirmed}
        focusAfter={() => {
          const next = focusAfterRemove.current;
          focusAfterRemove.current = null;
          return next === null ? undefined : (document.querySelector<HTMLElement>(postCardOpen(next)) ?? undefined);
        }}
      />
      <CategoryDialogs edits={categoryEdits} topics={snapshot.topics} areas={snapshot.areas} topicsById={topicsById} areasById={areasById} />

      <Toasts />
    </TipProvider>
  );
}

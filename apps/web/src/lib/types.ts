import type { BANDS } from "@magpie/engine/src/config.ts";
import type { ResortArea, ResortPreview as ResortOutcome } from "@magpie/engine/src/focus/resort.ts";
import type { FocusMode, ResolvedFocus } from "@magpie/engine/src/focus/setting.ts";
import type { ResourceKind } from "@magpie/engine/src/links/canonical.ts";
import type { StageName, StageOutcome, StageReason, UpstreamSync } from "@magpie/engine/src/pipeline.ts";
import type { BackendName } from "@magpie/engine/src/secrets/store.ts";
import type { SkillState } from "@magpie/engine/src/setup/walkthrough.ts";
import type { EditErrorCode } from "@magpie/engine/src/store/edits.ts";
import type { PlayableMedia } from "@magpie/engine/src/x/birdclaw.ts";

export type { FocusMode, PlayableMedia, ResortArea, ResourceKind, StageName, StageOutcome, StageReason, UpstreamSync };

export type Band = keyof typeof BANDS;

export type Membership = { topicId: number; band: Band };

export type Media = { type: string; url: string };

export type LinkedPage = { url: string | null; title: string; host: string | null; description: string | null };

export type QuotedPost = {
  id: string | null;
  text: string;
  createdAt: string | null;
  authorHandle: string | null;
  authorName: string | null;
  authorAvatarUrl: string | null;
  authorAvatarHue: number | null;
  media: Media[];
};

export type Post = {
  id: string;
  text: string;
  createdAt: string | null;
  createdAtMs: number | null;
  addedAtMs: number | null;
  url: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorAvatarHue: number | null;
  likeCount: number;
  replyToId: string | null;
  quoted: QuotedPost | null;
  media: Media[];
  bookmarked: boolean;
  liked: boolean;
  linkedPages: LinkedPage[];
  linkText: string;
  hidden: boolean;
  unfiled: boolean;
  pending: boolean;
  memberships: Membership[];
};

export type RemovedPost = {
  id: string;
  text: string;
  createdAt: string | null;
  url: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string | null;
  bookmarked: boolean;
  liked: boolean;
  removedAt: string;
};

export type AreaKind = "auto" | "system";
export type TopicKind = "auto" | "pinned";
export type RunStatus = "running" | "complete" | "failed";

export type Area = {
  id: number;
  name: string;
  kind: AreaKind;
  hidden: boolean;
  locked: boolean;
  postCount: number;
};

export type Topic = {
  id: number;
  areaId: number | null;
  name: string;
  definition: string;
  kind: TopicKind;
  hidden: boolean;
  hiddenSelf: boolean;
  locked: boolean;
  postCount: number;
  confidentCount: number;
};

export type Resource = {
  id: number;
  kind: ResourceKind;
  url: string;
  host: string | null;
  title: string | null;
  description: string | null;
  postIds: string[];
};

export type RunStage = {
  stage: StageName;
  outcome: StageOutcome;
  message: string | null;
  reason: StageReason | null;
  counts: Record<string, number>;
};

export type Run = {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: RunStatus;
  upstreamSync: UpstreamSync;
  upstreamSyncDetail: string | null;
  message: string | null;
  stages: RunStage[];
};

export type Snapshot = {
  storeExists: boolean;
  posts: Post[];
  removed: RemovedPost[];
  areas: Area[];
  topics: Topic[];
  resources: Resource[];
  lastRun: Run | null;
  lastCompleteRunAt: string | null;
};

export type SyncState = {
  readAt: number;
  connection: "connected" | "needs_reconnect" | "not_connected";
  handle: string | null;
  secretBackend: BackendName | null;
  secretStoreLocked: boolean;
  running: boolean;
  requested: boolean;
  workerAlive: boolean;
  nextRunAt: string | null;
  storeExists: boolean;
  lastRun: Run | null;
  lastCompleteRunAt: string | null;
};

export type Collection = "everything" | "bookmarks" | "likes";
export type TimeRange = "all" | "week" | "month" | "year";
export type Sort = "newest" | "added" | "oldest" | "most_liked";

export type FilterState = {
  collection: Collection;
  topicIds: number[];
  areaIds: number[];
  unfiled: boolean;
  author: string | null;
  keyword: string;
  timeRange: TimeRange;
  sort: Sort;
  mediaOnly: boolean;
  revealHidden: boolean;
};

export type FilterResult = {
  state: FilterState;
  dropped: { topicIds: number[]; areaIds: number[] };
  posts: Post[];
  unsureStart: number | null;
};

export type AuthorCount = {
  handle: string;
  name: string;
  avatarUrl: string | null;
  avatarHue: number | null;
  count: number;
};

export type Chip = { topicId: number; possible: boolean };

export type Range = [start: number, end: number];

export type ResourceGroup = { resource: Resource; posts: Post[] };

export type ActionErrorCode =
  | EditErrorCode
  | "invalid_input"
  | "no_store"
  | "x_rejected"
  | "x_unreachable"
  | "jev_rejected"
  | "jev_unreachable"
  | "not_connected"
  | "run_in_progress"
  | "no_worker"
  | "secret_store_locked"
  | "resort_failed"
  | "failed";

export type FormField = "auth_token" | "ct0" | "jev";

export type ActionResult<T> = ({ ok: true } & T) | { ok: false; code: ActionErrorCode; message: string; field?: FormField };

export type FocusState = ResolvedFocus;

export type ResortPreview = Omit<Extract<ResortOutcome, { ok: true }>, "ok">;

export type ResortChoice = { toHide: Pick<ResortArea, "id">[]; toShow: Pick<ResortArea, "id">[] };

export type SkillLink = SkillState;

export type AnswerModelOption = { id: string; label: string };

export type AnswerModelState = { model: string; effort: string; models: readonly AnswerModelOption[]; efforts: readonly string[] };

export type SettingsState = { focus: FocusState; skillLink: SkillLink; skillTarget: string | null; jevKeyStored: boolean; answerModel: AnswerModelState };


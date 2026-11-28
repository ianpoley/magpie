import type { FilterState, Snapshot } from "./types.ts";

const COLLECTION_TITLES = { everything: "Everything", bookmarks: "Bookmarks", likes: "Likes" } as const;

export function listHeading(snapshot: Snapshot, filter: FilterState, authorName: string | null): { eyebrow: string | null; title: string; detail: string | null } {
  const collection = COLLECTION_TITLES[filter.collection];
  const selected = filter.topicIds.length + filter.areaIds.length;
  if (filter.unfiled) return { eyebrow: collection, title: "Unfiled", detail: "Posts no topic has claimed with confidence yet." };
  if (selected === 1 && filter.topicIds.length === 1) {
    const topic = snapshot.topics.find((candidate) => candidate.id === filter.topicIds[0]);
    const area = snapshot.areas.find((candidate) => candidate.id === topic?.areaId);
    if (topic) return { eyebrow: area ? `${collection} · ${area.name}` : collection, title: topic.name, detail: topic.definition && topic.definition !== topic.name ? topic.definition : null };
  }
  if (selected === 1) {
    const area = snapshot.areas.find((candidate) => candidate.id === filter.areaIds[0]);
    if (area) return { eyebrow: collection, title: area.name, detail: "Posts in any topic of this area." };
  }
  if (selected > 1) return { eyebrow: collection, title: `${selected} categories`, detail: "Posts that are in every one of them." };
  if (filter.author !== null) return { eyebrow: `${collection} · @${filter.author}`, title: authorName ?? `@${filter.author}`, detail: null };
  return { eyebrow: null, title: collection, detail: null };
}

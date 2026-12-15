import type { DatabaseSync } from "node:sqlite";

import { AREAS, AUTHORS, LIBRARY_SIZE, POSTS, RESOURCES, TOPICS, fillerText, type SamplePost } from "./library.ts";

const HOUR = 3_600_000;
const authorKeys = Object.keys(AUTHORS);

const authorPool = authorKeys.flatMap((key, rank) => Array.from({ length: Math.ceil(60 / (rank + 1.6)) }, () => key));

type Link = NonNullable<SamplePost["link"]> & { kind?: string };
type Row = SamplePost & { index: number; link?: Link };

function library(): Row[] {
  const cuts = TOPICS.flatMap((topic) => Array.from({ length: topic.size }, () => topic.key));
  const filler = Array.from({ length: LIBRARY_SIZE - POSTS.length }, (_, n): SamplePost => {
    const topic = cuts[(n * 389) % cuts.length];
    return { by: authorPool[(n * 61 + 3) % authorPool.length], topics: [topic], text: fillerText(topic, n), likes: 40 + ((n * 7919) % 2400), liked: n % 5 < 2, bookmarked: n % 5 !== 1 };
  });
  for (const { topic, saves, ...link } of RESOURCES) {
    filler.filter((post) => post.topics[0] === topic && !post.link).slice(0, saves).forEach((post) => (post.link = link));
  }
  return [...POSTS, ...filler].map((post, index) => ({ ...post, index }));
}

export const topicsOf = new Map(library().map((post) => [postId(post.index), post.topics]));

export function postId(index: number): string {
  return String(9_000_000_000_000_000_000n + BigInt(index));
}

export function seed(db: DatabaseSync, assets: string, now: number): void {
  const iso = (ago: number) => new Date(now - ago).toISOString();
  const seeded = iso(400 * 24 * HOUR);
  const insert = (table: string, row: Record<string, string | number | null>) =>
    db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...Object.values(row));

  db.exec("BEGIN");
  AREAS.forEach((name, position) => insert("areas", { id: position + 1, name, position, created_at: seeded }));
  TOPICS.forEach((topic, position) =>
    insert("topics", { id: position + 1, area_id: AREAS.indexOf(topic.area as (typeof AREAS)[number]) + 1, name: topic.name, definition: topic.definition, position, created_at: seeded }),
  );
  const resources = new Map<string, number>();
  for (const post of library()) {
    const id = postId(post.index);
    const author = AUTHORS[post.by];
    const age = post.index < POSTS.length ? post.index * 5.3 * HOUR + 2 * HOUR : (POSTS.length * 5.3 + (post.index - POSTS.length) * 5.1) * HOUR;
    const shortLink = `https://t.co/sample${post.index}`;
    insert("posts", {
      id,
      text: post.link ? `${post.text} ${shortLink}` : post.text,
      created_at: iso(age),
      url: `https://example.com/sample/${post.index}`,
      author_handle: author.handle,
      author_name: author.name,
      author_avatar_url: `${assets}/avatar/${post.by}.svg`,
      like_count: post.likes,
      media_json: JSON.stringify(post.art ? [{ type: "image", url: `${assets}/art/${post.art}-${post.index}.svg` }] : []),
      bookmarked: post.bookmarked === false ? 0 : 1,
      liked: post.liked ? 1 : 0,
      first_seen_at: iso(Math.max(age - HOUR, 0)),
    });
    TOPICS.forEach((topic, position) => insert("scores", { post_id: id, topic_id: position + 1, probability: post.topics.includes(topic.key) ? 0.95 : 0.02, scored_at: iso(0) }));
    if (!post.link) continue;
    const host = new URL(post.link.url).hostname.replace("www.", "");
    if (!resources.has(post.link.url)) {
      resources.set(post.link.url, resources.size + 1);
      insert("resources", { id: resources.size, canonical_key: post.link.url, kind: post.link.kind ?? "page", url: post.link.url, host, title: post.link.title, created_at: seeded });
    }
    insert("links", { url: shortLink, expanded_url: post.link.url, status: "resolved", final_url: post.link.url, host, title: post.link.title, resource_id: resources.get(post.link.url)!, resolved_at: seeded, first_seen_at: seeded });
    insert("post_links", { post_id: id, link_url: shortLink });
  }
  insert("runs", { started_at: iso(0.4 * HOUR), finished_at: iso(0.39 * HOUR), status: "complete", upstream_sync: "ok" });
  db.exec("COMMIT");
}

import { topicsOf } from "../sample/seed.ts";
import { AREAS, AUTHORS, MEANING, POSTS, TOPICS } from "../sample/library.ts";

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

const sizeOf = (key: string) => [...topicsOf.values()].filter((topics) => topics.includes(key)).length;

const nests = () =>
  AREAS.map((area) => {
    const topics = TOPICS.flatMap((topic, index) => (topic.area === area ? [{ ...topic, index }] : []));
    const buttons = topics.map(
      ({ name, key, index }) =>
        `<li><button type="button" data-nest="${index}" data-size="${sizeOf(key)}" aria-pressed="false"><span class="nest" aria-hidden="true"></span><span class="nest-name">${escape(name)}</span> <span class="nest-count">${sizeOf(key)}</span></button></li>`,
    );
    return `<div class="area"><h3 data-shy>${escape(area)}</h3><ul>${buttons.join("")}</ul></div>`;
  }).join("");

const results = () =>
  POSTS.map((post, index) => {
    const { name, handle } = AUTHORS[post.by];
    return `<li data-post="${index}"${index > 3 ? " hidden" : ""}><img src="asset:avatar-${post.by}.svg" alt="" width="36" height="36" loading="lazy" /><div><p class="who"><strong>${escape(name)}</strong> @${handle}</p><p class="said">${escape(post.text.replaceAll("\n\n", " "))}</p></div></li>`;
  }).join("");

const tries = () => MEANING.map(({ words }, index) => `<button type="button" data-try="${index}">${escape(words)}</button>`).join("");

type Line = ["you" | "does" | "says" | "item", string];

const SESSIONS: Line[][] = [
  [
    ["you", "What have I saved about scroll animations?"],
    ["does", 'query.mjs topic "Scroll Animations" --limit 8'],
    ["says", `You have ${sizeOf("scroll")} posts on this. Three ideas come up most:`],
    ["item", "Use animation-timeline: view(), with no library. @wren_writes_shaders"],
    ["item", "Pin the scene and leave the wheel alone. @kestrel_hovers_states"],
    ["item", "Let a headline's weight follow the scroll. @swift_not_the_language"],
    ["says", "Want me to try the first one on the hero?"],
  ],
  [
    ["you", "Which libraries do my saved posts keep linking to?"],
    ["does", 'query.mjs resources "Coding Agents"'],
    ["does", 'query.mjs resources "Graphics"'],
    ["says", "Most saved first:"],
    ["item", "modelcontextprotocol/servers, in 14 posts"],
    ["item", "mrdoob/three.js, in 11 posts"],
    ["item", "The Book of Shaders, in 6 posts"],
  ],
  [
    ["you", "Use my bookmarks to plan a SQLite setup."],
    ["does", 'query.mjs topic "SQLite" --limit 8'],
    ["says", "From your saves, I'd do this:"],
    ["item", "Turn on WAL and set busy_timeout. @plover_plays_with_sql"],
    ["item", "Use FTS5 before adding a search service. @plover_plays_with_sql"],
    ["item", "Keep it as one file you can copy. @ibis_indexes_everything"],
    ["says", "I'll write the migration and cite each post in the PR."],
  ],
];

const sessions = () =>
  SESSIONS.map(
    (lines, index) =>
      `<div class="session" data-session="${index}"${index ? " hidden" : ""}>${lines.map(([kind, text], line) => `<p class="${kind}" style="--line:${line}">${escape(text).replace(/@\w+/, "<b>$&</b>")}</p>`).join("")}</div>`,
  ).join("");

export const FRAGMENTS: Record<string, () => string> = { nests, results, tries, sessions };

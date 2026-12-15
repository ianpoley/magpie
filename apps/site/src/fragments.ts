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
    ["you", "Plan three days in a new city from my saves."],
    ["does", 'query.mjs topic "Trip Planning" --limit 8'],
    ["says", `You have ${sizeOf("trips")} posts on this. Here's a plan that follows them:`],
    ["item", "Day 1: drop your bag at the station and start early. @heron_waits_for_trains"],
    ["item", "Day 2: eat where the front desk eats on a day off. @kestrel_takes_the_hill"],
    ["item", "Day 3: nothing booked. Leave the gap. @heron_waits_for_trains"],
    ["says", "Which city? I'll look up the trains."],
  ],
  [
    ["you", "What should I cook this week?"],
    ["does", 'query.mjs topic "Weeknight Dinners" --limit 8'],
    ["says", "Three dinners you already saved:"],
    ["item", "Miso butter noodles. @puffin_cooks_at_home"],
    ["item", "Sheet pan sausages, grapes and onion. @finch_has_one_good_pan"],
    ["item", "Fried rice, if you cook double today. @plover_counts_pennies"],
    ["says", "Want a shopping list?"],
  ],
  [
    ["you", "Use what I saved about AI agents to set rules for this repo."],
    ["does", 'query.mjs topic "AI Tools" --limit 8'],
    ["says", "From your saves, I'd add these:"],
    ["item", "List every caller before a refactor. @starling_in_a_swarm"],
    ["item", "Show a screenshot before saying done. @starling_in_a_swarm"],
    ["item", "Check trusted sources first. @ibis_indexes_everything"],
    ["says", "I'll write them up and cite each post."],
  ],
];

const sessions = () =>
  SESSIONS.map(
    (lines, index) =>
      `<div class="session" data-session="${index}"${index ? " hidden" : ""}>${lines.map(([kind, text], line) => `<p class="${kind}" style="--line:${line}">${escape(text).replace(/@\w+/, "<b>$&</b>")}</p>`).join("")}</div>`,
  ).join("");

export const FRAGMENTS: Record<string, () => string> = { nests, results, tries, sessions };

import { MEANING, POSTS } from "../sample/library.ts";
import { BIRDS, mood } from "./scenes.ts";

const all = <T extends HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];

function wordsIn(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}@:-]+/u).filter(Boolean);
}

function keywordMatches(words: string, texts: string[]): number[] {
  const wanted = wordsIn(words);
  return texts.flatMap((text, index) => (wanted.every((word) => text.includes(word)) ? [index] : []));
}

const STEMS = new Map(MEANING.flatMap((query, index) => wordsIn(query.words).filter((word) => word.length > 4).map((word) => [word, index] as const)));
const HINTS: [string[], number][] = [
  [["cook", "dinner", "recipe", "food", "meal", "supper", "noodle", "pasta"], 0],
  [["city", "travel", "trip", "vacation", "holiday", "hotel", "train"], 1],
  [["sleep", "tired", "wake", "bedtime", "morning", "night"], 2],
];

function nearestMeaning(words: string): number {
  const wanted = wordsIn(words).filter((word) => word.length > 2);
  const exact = wanted.flatMap((word) => STEMS.get(word) ?? []);
  if (exact.length > 0) return exact[0];
  return HINTS.find(([hints]) => wanted.some((word) => hints.some((hint) => word.startsWith(hint) || hint.startsWith(word))))?.[1] ?? -1;
}

function highlight(element: HTMLElement, words: string[]) {
  const text = element.textContent ?? "";
  element.textContent = text;
  const lower = text.toLowerCase();
  const hit = words.map((word) => ({ at: lower.indexOf(word), size: word.length })).filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at)[0];
  if (!hit) return;
  const range = document.createRange();
  range.setStart(element.firstChild!, hit.at);
  range.setEnd(element.firstChild!, hit.at + hit.size);
  range.surroundContents(document.createElement("mark"));
}

export function searchDemo() {
  const form = document.querySelector<HTMLFormElement>("[data-find]")!;
  const input = form.querySelector("input")!;
  const tally = document.querySelector<HTMLElement>("[data-tally]")!;
  const list = document.querySelector<HTMLElement>("[data-results]")!;
  const items = all("[data-post]", list);
  const texts = items.map((item) => item.textContent!.toLowerCase());

  const show = (order: number[], words: string[]) => {
    for (const item of items) item.hidden = true;
    order.forEach((index, at) => {
      const item = items[index];
      item.style.setProperty("--at", String(Math.min(at, 8)));
      list.append(item);
      item.hidden = false;
      highlight(item.querySelector(".said")!, words);
    });
    list.scrollTop = 0;
    mood.found = order.length === items.length ? 0 : Math.round((order.length / items.length) * BIRDS);
  };

  const filter = () => {
    const words = input.value.trim();
    const order = keywordMatches(words, texts);
    show(order, words ? wordsIn(words) : []);
    if (!words) tally.textContent = `${items.length} sample posts`;
    else if (order.length === 0) tally.textContent = "No post has those words. Press Find topic to search by meaning.";
    else tally.textContent = `${order.length} of ${items.length} sample posts have those words`;
  };

  const findTopic = () => {
    const words = input.value.trim();
    if (!words) return input.focus();
    const meaning = nearestMeaning(words);
    if (meaning < 0) {
      const order = keywordMatches(words, texts);
      show(order, wordsIn(words));
      const reach = "This demo can only search by meaning for a few things, like the examples above.";
      tally.textContent = order.length === 0 ? reach : `${reach} ${order.length === 1 ? "This post has" : "These posts have"} your words.`;
      return;
    }
    const { matches } = MEANING[meaning];
    const sameWords = keywordMatches(words, texts).filter((index) => matches.includes(index)).length;
    show(matches, []);
    tally.textContent = `${matches.length} posts match by meaning. ${sameWords === 0 ? "None of them has" : `Only ${sameWords} of them ${sameWords === 1 ? "has" : "have"}`} all of your words.`;
  };

  input.addEventListener("input", filter);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    findTopic();
  });
  for (const button of all("[data-try]")) {
    button.addEventListener("click", () => {
      input.value = button.textContent!;
      findTopic();
    });
  }
  for (const item of items) item.hidden = false;
}

export const postsAbout = (topic: string) => POSTS.filter((post) => post.topics.includes(topic));

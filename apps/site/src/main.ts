import { AUTHORS, TOPICS } from "../sample/library.ts";
import { copyButtons } from "./copy.ts";
import { postsAbout, searchDemo } from "./demo.ts";
import { launch, mood } from "./scenes.ts";

const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const one = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const flock = launch();

function press(group: HTMLElement[], chosen: HTMLElement | null) {
  for (const button of group) button.setAttribute("aria-pressed", String(button === chosen));
}

function topicNests() {
  const buttons = all<HTMLButtonElement>("[data-nest]");
  const line = one("[data-nest-post]");
  const turn = new Map<number, number>();
  for (const button of buttons) {
    const index = Number(button.dataset.nest);
    const light = (on: boolean) => () => {
      const chosen = buttons.find((other) => other.getAttribute("aria-pressed") === "true");
      mood.topic = on ? index : Number(chosen?.dataset.nest ?? -1);
    };
    button.addEventListener("pointerenter", light(true));
    button.addEventListener("pointerleave", light(false));
    button.addEventListener("click", () => {
      const posts = postsAbout(TOPICS[index].key);
      const seen = turn.get(index) ?? 0;
      const post = posts[seen % posts.length];
      turn.set(index, seen + 1);
      press(buttons, button);
      mood.topic = index;
      const from = document.createElement("strong");
      from.textContent = `${AUTHORS[post.by].name}, in ${TOPICS[index].name}`;
      line.replaceChildren(from, post.text.replaceAll("\n\n", " "));
      line.classList.add("picked");
    });
  }
}

function goldHunt() {
  const gold = one<HTMLButtonElement>("[data-gold]");
  const card = one("[data-caught]");
  const words = one(".lost-words");
  let started = 0;
  let caught = false;

  const watch = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !started) started = performance.now();
    gold.hidden = !entry.isIntersecting || caught || document.documentElement.classList.contains("grounded");
  }, { threshold: 0.9 });
  watch.observe(one("#lost .pin"));

  gold.addEventListener("click", () => {
    caught = true;
    gold.hidden = true;
    const seconds = (performance.now() - started) / 1000;
    one("[data-caught-time]").textContent = `Got it in ${seconds.toFixed(1)} seconds. Your real ones hide better.`;
    flock?.burst({ x: mood.goldX, y: mood.goldY, force: 3200, reach: 700 });
    card.hidden = false;
    words.style.visibility = "hidden";
    card.querySelector("a")!.focus({ preventScroll: true });
  });
}

function appViews() {
  const buttons = all<HTMLButtonElement>("[data-view]");
  const shots = all("[data-shot]");
  let layer = 1;
  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    for (const shot of shots) shot.querySelector("img")!.loading = "eager";
    nearby.disconnect();
  }, { rootMargin: "100% 0px" });
  nearby.observe(one("#app"));
  for (const button of buttons) {
    button.addEventListener("click", async () => {
      const next = shots.find((shot) => shot.dataset.shot === button.dataset.view)!;
      if (button.getAttribute("aria-pressed") === "true") return;
      press(buttons, button);
      await next.querySelector("img")!.decode().catch(() => undefined);
      if (button.getAttribute("aria-pressed") !== "true") return;
      const old = shots.filter((shot) => shot !== next);
      next.hidden = false;
      next.style.zIndex = String(++layer);
      next.classList.remove("arriving");
      void next.offsetWidth;
      next.classList.add("arriving");
      const { left, top, width } = one(".shots").getBoundingClientRect();
      flock?.burst({ x: left + width / 2, y: top + 30, force: 1500, reach: width * 0.7 });
      const coverOld = () => {
        if (button.getAttribute("aria-pressed") === "true") for (const shot of old) shot.hidden = true;
      };
      if (next.getAnimations().length === 0) coverOld();
      else next.addEventListener("animationend", coverOld, { once: true });
    });
  }
}

function agentSessions() {
  const buttons = all<HTMLButtonElement>("[data-asks]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      press(buttons, button);
      for (const session of all("[data-session]")) session.hidden = session.dataset.session !== button.dataset.asks;
      one("[data-terminal]").scrollTop = 0;
    });
  }
}

copyButtons((button) => {
  const { left, top, width, height } = button.getBoundingClientRect();
  flock?.burst({ x: left + width / 2, y: top + height / 2, force: 2600, reach: 900 });
});
topicNests();
goldHunt();
searchDemo();
appViews();
agentSessions();

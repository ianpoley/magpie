"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { createChatRunner, type AnswerRequest } from "@/lib/answer";
import { cleanQuery, createAskRunner, rankAsk } from "@/lib/ask";
import { appFetch } from "@/lib/request-guard";
import type { FilterState, Snapshot } from "@/lib/types";

import { emitMagpie } from "./magpie-events";
import type { SearchMode } from "./page-header";
import type { DeckFront, DeckState } from "./sidebar-deck";

const postAsk = (query: string, signal: AbortSignal): Promise<Response> =>
  appFetch("/api/ask", { method: "POST", body: JSON.stringify({ query }), signal });

const postAnswer = (request: AnswerRequest, signal: AbortSignal): Promise<Response> =>
  appFetch("/api/answer", { method: "POST", body: JSON.stringify(request), signal });

const focusAnswerField = () =>
  window.requestAnimationFrame(() =>
    [...document.querySelectorAll<HTMLInputElement>("[data-card=answer]:not([inert]) [data-answer-field]")].find((field) => field.checkVisibility())?.focus({ preventScroll: true }),
  );

export function useAskSession(snapshot: Snapshot, browsed: FilterState, now: number, clearKeyword: () => void) {
  const [mode, setMode] = useState<SearchMode>("search");
  const [draft, setDraft] = useState("");
  const [askRunner] = useState(() => createAskRunner(postAsk));
  const ask = useSyncExternalStore(askRunner.subscribe, askRunner.getState, () => null);
  const [chatRunner] = useState(() => createChatRunner(postAnswer));
  const chat = useSyncExternalStore(chatRunner.subscribe, chatRunner.getState, () => null);
  const [chatWanted, setChatWanted] = useState(false);
  const [deck, setDeck] = useState<DeckState>({ front: "filters" });
  const [cited, setCited] = useState<string[]>([]);
  const [seenTurns, setSeenTurns] = useState(0);

  const swapDeck = (front: DeckFront) => setDeck({ front });
  const end = (front: DeckFront) => {
    askRunner.clear();
    chatRunner.clear();
    setDraft("");
    setMode("search");
    setCited([]);
    setChatWanted(false);
    setDeck((current) => (current.front === front ? current : { front }));
  };
  const start = (query: string, chatToo: boolean) => {
    emitMagpie("ask");
    if (!chatToo || chatRunner.getState()?.root !== cleanQuery(query)) chatRunner.clear();
    setCited([]);
    if (chatToo) swapDeck("answer");
    setChatWanted(chatToo);
    clearKeyword();
    setDraft(query);
    setMode(chatToo ? "ask" : "find");
    askRunner.ask(query);
  };

  const ranked = ask ? rankAsk(snapshot, browsed, ask.scores, ask.bands ?? { confident: 1, unsure: 1 }, now) : null;
  const rankedKey = ranked ? ranked.posts.map((post) => post.id).join(",") : "";
  const confidentCount = ranked ? (ranked.unsureStart ?? ranked.posts.length) : 0;
  const judged = ask?.status === "done" ? ask.query : null;
  useEffect(() => {
    if (judged !== null && chatWanted) chatRunner.start(judged, rankedKey === "" ? [] : rankedKey.split(","), confidentCount);
  }, [judged, rankedKey, confidentCount, chatRunner, chatWanted]);

  const asked = chatWanted ? ask : null;
  const writing = asked?.status === "running" || (asked !== null && (chat?.turns.some((turn) => turn.status === "writing") ?? false));
  const finishedTurns = chat?.turns.filter((turn) => turn.status !== "writing").length ?? 0;
  if ((deck.front === "answer" || finishedTurns < seenTurns) && seenTurns !== finishedTurns) setSeenTurns(finishedTurns);
  const answerNews = writing
    ? "The answer is on its way"
    : finishedTurns > seenTurns
      ? chat?.turns.at(-1)?.status === "done"
        ? "The answer is ready"
        : "No answer was written"
      : null;

  return {
    mode,
    draft,
    setDraft,
    ask,
    asked,
    chat,
    intent: chatWanted ? ("ask" as const) : ("find" as const),
    ranked,
    deck,
    swapDeck,
    cited,
    markCited: (postId: string) => setCited([postId]),
    writing,
    answerNews,
    startAsk: (query: string) => start(query, true),
    startFind: (query: string) => start(query, false),
    retryAsk: () => {
      if (ask) askRunner.ask(ask.query);
    },
    followUp: chatRunner.followUp,
    retryAnswer: chatRunner.retry,
    leave: () => end("filters"),
    leaveIfAsking: () => {
      if (askRunner.getState() !== null) end("filters");
    },
    newChat: () => {
      end("answer");
      focusAnswerField();
    },
    openAnswer: () => {
      swapDeck("answer");
      if (!asked) focusAnswerField();
    },
  };
}

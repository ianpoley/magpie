"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { SEARCH_INPUT_ID } from "./page-header";
import { postCardOpen } from "./post-card";

const REFRESH_GAP_MS = 2000;

export function useRefreshOnFocus() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < REFRESH_GAP_MS) return;
      last = Date.now();
      router.refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
}

export function useScreenShortcuts(settings: { open: () => unknown }) {
  useEffect(() => {
    const openSettings = (event: KeyboardEvent) => {
      if (event.key !== "," || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.defaultPrevented) return;
      if (document.querySelector("[role=dialog], [role=alertdialog]")) return;
      event.preventDefault();
      void settings.open();
    };
    window.addEventListener("keydown", openSettings);
    return () => window.removeEventListener("keydown", openSettings);
  }, [settings]);

  useEffect(() => {
    const shortcuts = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=dialog]")) return;
      if (event.key === "/") {
        const input = document.getElementById(SEARCH_INPUT_ID);
        if (!input) return;
        event.preventDefault();
        input.focus();
        return;
      }
      if (event.key !== "j" && event.key !== "k") return;
      const onCard = target?.closest("article") ?? null;
      if (target !== document.body && onCard === null) return;
      const cards = [...document.querySelectorAll<HTMLElement>(postCardOpen())];
      if (cards.length === 0) return;
      const at = cards.findIndex((card) => card.closest("article") === onCard);
      const firstInView = Math.max(0, cards.findIndex((card) => card.getBoundingClientRect().top >= 0));
      const next = cards[at === -1 ? firstInView : Math.min(Math.max(at + (event.key === "j" ? 1 : -1), 0), cards.length - 1)];
      event.preventDefault();
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, []);
}

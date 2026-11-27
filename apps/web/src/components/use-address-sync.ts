"use client";

import { useEffect, useRef } from "react";

import { linkedQuery, parseLinked, parseView, queryValues, withView, type LinkedFilter, type LinkedView } from "@/lib/filter-url";

const selectionInAddress = (): LinkedFilter => parseLinked(queryValues(window.location.search));

const viewInAddress = (): LinkedView => parseView(queryValues(window.location.search));

export function useAddressSync(
  shown: { query: string; heldSelection: string; appliedSelection: string },
  onAddressChange: (linked: LinkedFilter, view: LinkedView) => void,
): void {
  const { query, heldSelection, appliedSelection } = shown;
  useEffect(() => {
    const search = query === "" ? "" : `?${query}`;
    if (window.location.search === search) return;
    const addressed = withView(linkedQuery({ ...selectionInAddress(), keyword: "" }), viewInAddress());
    const step = addressed === heldSelection || addressed === appliedSelection ? "replaceState" : "pushState";
    window.history[step](null, "", `${window.location.pathname}${search}${window.location.hash}`);
  }, [query, heldSelection, appliedSelection]);

  const latest = useRef(onAddressChange);
  useEffect(() => {
    latest.current = onAddressChange;
  });
  useEffect(() => {
    const follow = () => latest.current(selectionInAddress(), viewInAddress());
    window.addEventListener("popstate", follow);
    return () => window.removeEventListener("popstate", follow);
  }, []);
}

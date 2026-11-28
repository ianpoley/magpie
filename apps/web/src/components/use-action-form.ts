"use client";

import { useState, useTransition } from "react";

import type { ActionResult } from "@/lib/types";

import type { Done } from "./run-action";

export type Refusal = Extract<ActionResult<unknown>, { ok: false }>;

export function useActionForm<F>(toFailure: (refusal: Refusal) => F, thrown: F) {
  const [failure, setFailure] = useState<F | null>(null);
  const [pending, start] = useTransition();
  const run = <T,>(action: () => Promise<ActionResult<T>>, done: (result: Done<T>) => void, undo?: () => void) => {
    setFailure(null);
    start(async () => {
      try {
        const result = await action();
        if (result.ok) {
          done(result);
          return;
        }
        undo?.();
        setFailure(toFailure(result));
      } catch {
        undo?.();
        setFailure(thrown);
      }
    });
  };
  return { failure, pending, run };
}

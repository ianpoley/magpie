import assert from "node:assert/strict";
import { test } from "node:test";

import { searchPosts } from "../../../packages/skill/corpus.mjs";
import { POSTS, corpus } from "../../../packages/skill/test/fixtures/parity.mjs";
import { RECORD_TEXT_KEYS } from "../../../packages/engine/src/record-text.ts";
import { TRACKING_PARAM } from "../../../packages/engine/src/links/tracking.ts";
import { readSnapshot } from "../src/lib/read-snapshot.ts";
import { matchesKeyword } from "../src/lib/search.ts";

test("the web search and the skill's search find a post by the same link titles, link descriptions and quoted text", (t) => {
  const { db, paths } = corpus(t);
  const posts = readSnapshot(db, { tracking: TRACKING_PARAM, textKeys: RECORD_TEXT_KEYS }).posts;
  const verdicts = POSTS.flatMap((fixture) =>
    fixture.words.map((word) => {
      const post = posts.find((candidate) => candidate.id === fixture.id);
      return {
        post: fixture.id,
        word,
        web: post !== undefined && matchesKeyword(post, word),
        skill: searchPosts(paths, db, [word]).posts.some((hit) => hit.id === fixture.id),
      };
    }),
  );
  assert.deepEqual(
    verdicts.filter((verdict) => verdict.web !== verdict.skill),
    [],
    "apps/web/src/lib/read-snapshot.ts (linkText) and packages/skill/corpus.mjs (sharedText) must change together: ADR 0019.13",
  );
});

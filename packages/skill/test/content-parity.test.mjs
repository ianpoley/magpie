import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readPostContent } from '../../engine/src/jev/questions.ts';
import { searchPosts } from '../corpus.mjs';
import { POSTS, corpus } from './fixtures/parity.mjs';

function judgedText(db, id) {
  const content = readPostContent(db, [id], Number.MAX_SAFE_INTEGER).get(id);
  const pages = content.linked_pages ?? [];
  return [content.text, content.quoted_post, ...pages.flatMap((page) => [page.title, page.description])].filter(Boolean).join('\n').toLowerCase();
}

test('keyword search and Jev read the same quoted text, link titles and link descriptions', (t) => {
  const { db, paths } = corpus(t);
  const verdicts = POSTS.flatMap((post) =>
    post.words.map((word) => ({
      post: post.id,
      word,
      judged: judgedText(db, post.id).includes(word),
      found: searchPosts(paths, db, [word]).posts.some((hit) => hit.id === post.id),
    })),
  );
  assert.deepEqual(
    verdicts.filter((verdict) => verdict.judged !== verdict.found),
    [],
    'packages/skill/corpus.mjs (sharedText) and packages/engine/src/jev/questions.ts (postContent) must change together: ADR 0012.11',
  );
  assert.deepEqual(
    verdicts.filter((verdict) => verdict.found).map((verdict) => verdict.word),
    ['nutext', 'alphaquote', 'betaquote', 'gammaquote', 'epsilonfull', 'etatitle', 'thetadesc', 'lambdadesc', 'pifirst', 'rhofallback', 'taudesc', 'upsilonfirst', 'phisecond', 'chidesc', 'omegatweet', 'psicontent', 'bethdesc', 'gimeltitle', 'dalethdesc'],
  );
});

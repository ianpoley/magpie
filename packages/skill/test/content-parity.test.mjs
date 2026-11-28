import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { readPostContent } from '../../engine/src/jev/questions.ts';
import { seedLink, seedPost, tempStore } from '../../engine/test/fixtures/corpus.ts';
import { searchPosts } from '../corpus.mjs';

const POSTS = [
  { id: '1', text: 'nutext stands alone', words: ['nutext'] },
  { id: '2', quoted: { full_text: 'alphaquote' }, words: ['alphaquote'] },
  { id: '3', quoted: { text: 'betaquote' }, words: ['betaquote'] },
  { id: '4', quoted: { content: 'gammaquote' }, words: ['gammaquote'] },
  { id: '5', quoted: { body: 'deltaquote' }, words: ['deltaquote'] },
  { id: '6', quoted: { full_text: 'epsilonfull', text: 'zetasecond' }, words: ['epsilonfull', 'zetasecond'] },
  { id: '7', link: { status: 'resolved', host: 'example.com', title: 'Etatitle guide', description: 'Covers thetadesc' }, words: ['etatitle', 'thetadesc'] },
  { id: '8', link: { status: 'resolved', host: 'kappasite.dev', title: 'Kappasite.dev', description: 'About lambdadesc' }, words: ['kappasite', 'lambdadesc'] },
  { id: '9', link: { status: 'new', host: 'example.org', title: 'Mutitle pending' }, words: ['mutitle'] },
  { id: '10', link: { status: 'failed', host: 'example.net', description: 'Never xidesc' }, words: ['xidesc'] },
  { id: '11', quoted: { content: 'omicronlater', text: 'pifirst' }, words: ['omicronlater', 'pifirst'] },
  { id: '12', quoted: { full_text: '', text: 'rhofallback' }, words: ['rhofallback'] },
  { id: '13', link: { status: 'resolved', host: 'sigmahost.dev', title: ' Sigmahost.dev ', description: 'Has taudesc' }, words: ['sigmahost', 'taudesc'] },
  {
    id: '14',
    links: [
      { status: 'resolved', host: 'one.example', title: 'Upsilonfirst page' },
      { status: 'resolved', host: 'two.example', title: 'Phisecond page', description: 'With chidesc' },
    ],
    words: ['upsilonfirst', 'phisecond', 'chidesc'],
  },
  { id: '15', quoted: { tweet: 'omegatweet' }, words: ['omegatweet'] },
  { id: '16', quoted: { content: 'psicontent', tweet: 'alephlater' }, words: ['psicontent', 'alephlater'] },
];

function corpus(t) {
  const { db, path } = tempStore(t);
  const dir = mkdtempSync(join(tmpdir(), 'magpie-parity-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const records = POSTS.map((post) => {
    const text = post.text ?? `post ${post.id}`;
    seedPost(db, post.id, { text, quoted: post.quoted });
    const links = post.links ?? (post.link ? [post.link] : []);
    links.forEach((link, index) => seedLink(db, post.id, `https://t.co/${post.id}-${index}`, link));
    return { type: 'bookmark', id: post.id, handle: 'someone', name: 'Some One', created: '2026-01-01T00:00:00.000Z', url: `https://x.com/someone/status/${post.id}`, text };
  });
  writeFileSync(join(dir, 'bookmarks.normalized.jsonl'), `${records.map((record) => JSON.stringify(record)).join('\n')}\n`);
  return { db, paths: { dir, store: path } };
}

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
    ['nutext', 'alphaquote', 'betaquote', 'gammaquote', 'epsilonfull', 'etatitle', 'thetadesc', 'lambdadesc', 'pifirst', 'rhofallback', 'taudesc', 'upsilonfirst', 'phisecond', 'chidesc', 'omegatweet', 'psicontent'],
  );
});

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

const ADR = "docs/adr/0001-first.md";
const SOURCE = "packages/engine/src/thing.ts";
const SECTION = `### \`${SOURCE}\``;

const REPO = {
  [ADR]: "",
  "docs/adr/README.md": "[first](0001-first.md)",
  "docs/usage.md": "",
  "docs/architecture/README.md": "",
  "apps/web/README.md": "",
  "apps/web/DESIGN.md": "",
  "packages/engine/README.md": "",
  ".claude/skills/one/SKILL.md": "",
  "packages/skill/SKILL.md": "",
  "packages/mcp/skills/magpie/SKILL.md": "",
  "README.md": "",
  "CLAUDE.md": "",
  "CONCEPTS.md": "",
  "eslint-rules/boundaries.mjs": "",
  "eslint.config.mjs": "",
  [SOURCE]: "export const keepThing = () => store.openThing; const MAX = 1;",
};

function check(t, files) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "magpie-docs-check-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries({ ...REPO, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  copyFileSync(new URL("./check.mjs", import.meta.url), join(root, "docs/check.mjs"));
  const { status, stderr } = spawnSync(process.execPath, [join(root, "docs/check.mjs")], { encoding: "utf8" });
  return { status, stderr };
}

const entry = (title, number = "0001.1") => `${SECTION}\n\n#### ${number} ${title}\n`;

const PASSES = {
  "an empty repo": {},
  "a path that exists": { "docs/usage.md": `See \`${SOURCE}\`.` },
  "a path in a generated directory": { "docs/usage.md": "See `apps/web/.next/server` and `apps/web/node_modules/next`." },
  "a path outside the checked directories": { "docs/usage.md": "See `state/nothing.json`." },
  "an entry whose code is in its file": { [ADR]: entry("`keepThing`") },
  "an entry for a call": { [ADR]: entry("`keepThing()`") },
  "an entry for a dotted name": { [ADR]: entry("`store.openThing`") },
  "an entry with a plain title": { [ADR]: entry("Things are kept") },
  "a citation of an entry": { [ADR]: entry("`keepThing`"), "docs/usage.md": "See 0001.1." },
  "a number that only looks like a citation": { "docs/usage.md": "Versions 0009.1.2, 10009.1 and v0009.1." },
};

const FAILS = {
  "a path that does not exist": [{ "docs/usage.md": "See `packages/engine/src/gone.ts`." }, /docs\/usage\.md names `packages\/engine\/src\/gone\.ts`, which does not exist/],
  "an entry whose code left its file": [{ [ADR]: entry("`dropThing`") }, /entry 0001\.1 is about `dropThing`/],
  "an entry for a longer name than the file holds": [{ [ADR]: entry("`keepThin_g`") }, /entry 0001\.1 is about `keepThin_g`/],
  "an entry for a part of a name in the file": [{ [ADR]: entry("`openThin()`") }, /entry 0001\.1 is about `openThin`/],
  "an entry in the wrong record": [{ [ADR]: entry("`keepThing`", "0002.1") }, /holds entry 0002\.1, which belongs to ADR 0002/],
  "an entry number used twice": [{ [ADR]: entry("`keepThing`") + entry("`MAX`") }, /Entry 0001\.1 appears twice/],
  "a citation of no entry": [{ "docs/usage.md": "See 0001.7." }, /docs\/usage\.md cites 0001\.7, which is not an entry/],
  "a citation at the end of a lint message": [{ "eslint-rules/boundaries.mjs": 'message: "No (ADR 0001.7)."' }, /boundaries\.mjs cites 0001\.7/],
  "two records with one number": [{ "docs/adr/0001-second.md": "", "docs/adr/README.md": "(0001-first.md) (0001-second.md)" }, /share the ADR number 0001/],
  "a record that the index leaves out": [{ "docs/adr/0002-second.md": "" }, /has no row for 0002-second\.md/],
};

for (const [name, files] of Object.entries(PASSES)) {
  test(`the docs check passes ${name}`, (t) => {
    assert.deepEqual(check(t, files), { status: 0, stderr: "" });
  });
}

for (const [name, [files, message]] of Object.entries(FAILS)) {
  test(`the docs check fails ${name}`, (t) => {
    const { status, stderr } = check(t, files);
    assert.equal(status, 1);
    assert.match(stderr, message);
    assert.equal(stderr.trim().split("\n").length, 1);
  });
}

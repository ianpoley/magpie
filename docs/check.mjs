import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const adrDir = "docs/adr";

const REPO_PATH = /`((?:apps|packages|docs|eslint-rules|\.claude|\.github)\/[A-Za-z0-9_.@/-]+)`/g;
const GENERATED = /(^|\/)\.next(-[ab]|-active)?(\/|$)/;
const ENTRY_ID = /^#### (\d{4})\.(\d+)\b/gm;
const ADR_FILE = /^(\d{4})-.+\.md$/;

const read = (path) => readFileSync(join(root, path), "utf8");
const markdownIn = (dir) => readdirSync(join(root, dir)).filter((name) => name.endsWith(".md")).map((name) => `${dir}/${name}`);

const adrFiles = markdownIn(adrDir).filter((path) => ADR_FILE.test(path.slice(adrDir.length + 1)));
const liveDocs = [
  ...markdownIn(adrDir),
  ...markdownIn("docs"),
  ...markdownIn("docs/architecture"),
  "apps/web/README.md",
  "apps/web/DESIGN.md",
  ...markdownIn("packages/engine"),
  "README.md",
  "CLAUDE.md",
  "CONCEPTS.md",
];

const problems = [];

for (const doc of liveDocs) {
  for (const [, path] of read(doc).matchAll(REPO_PATH)) {
    if (!GENERATED.test(path) && !existsSync(join(root, path))) problems.push(`${doc} names \`${path}\`, which does not exist.`);
  }
}

const seen = new Map();
for (const file of adrFiles) {
  const number = ADR_FILE.exec(file.slice(adrDir.length + 1))[1];
  for (const [, prefix, entry] of read(file).matchAll(ENTRY_ID)) {
    const id = `${prefix}.${entry}`;
    if (prefix !== number) problems.push(`${file} holds entry ${id}, which belongs to ADR ${prefix}.`);
    if (seen.has(id)) problems.push(`Entry ${id} appears twice (${[...new Set([seen.get(id), file])].join(" and ")}). Give the later one the next free number.`);
    seen.set(id, file);
  }
}

const index = read(`${adrDir}/README.md`);
for (const file of adrFiles) {
  const name = file.slice(adrDir.length + 1);
  if (!index.includes(`(${name})`)) problems.push(`${adrDir}/README.md has no row for ${name}.`);
}

if (problems.length > 0) {
  console.error([...new Set(problems)].join("\n"));
  process.exit(1);
}

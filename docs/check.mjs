import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const adrDir = "docs/adr";

const REPO_PATH = /`((?:apps|packages|docs|eslint-rules|\.claude|\.github)\/[A-Za-z0-9_.@/-]+)`/g;
const GENERATED = /(^|\/)(\.next(-[ab]|-active)?|node_modules)(\/|$)/;
const ADR_FILE = /^(\d{4})-.+\.md$/;
const SECTION = /^### (.+)$/;
const ENTRY = /^#### (\d{4})\.(\d+)\b(?: `([^`]+)`)?/;
const CITED_ID = /(?<![0-9A-Za-z.])(0\d{3})\.(\d+)(?![0-9A-Za-z]|\.\d)/g;
const BACKTICKED = /`([^`]+)`/g;
const CODE_NAME = /^[A-Za-z_$][\w$]*/;
const LOOKS_LIKE_CODE = /[a-z][A-Z]|_|^[A-Z0-9]+$/;
const FILE_NAME = /\.(?:[cm]?[jt]sx?|md|json|sh|env|toml|ya?ml|css)$/;
const ONE_NAME = /^(?:[A-Za-z_$][\w$]*(?:\(\))?\.)*[A-Za-z_$][\w$]*(?:\(\))?$/;

const read = (path) => readFileSync(join(root, path), "utf8");
const isFile = (path) => existsSync(join(root, path)) && statSync(join(root, path)).isFile();
const isDirectory = (path) => existsSync(join(root, path)) && statSync(join(root, path)).isDirectory();
const filesUnder = (dir) => readdirSync(join(root, dir), { recursive: true }).map((name) => `${dir.replace(/\/$/, "")}/${name}`).filter((path) => !GENERATED.test(path) && isFile(path));
const filesNamed = (path) => (isFile(path) ? [path] : isDirectory(path) ? filesUnder(path) : []);
const markdownIn = (dir) => readdirSync(join(root, dir)).filter((name) => name.endsWith(".md")).map((name) => `${dir}/${name}`);
const skillsIn = (dir) => readdirSync(join(root, dir)).map((name) => `${dir}/${name}/SKILL.md`).filter(isFile);

const adrFiles = markdownIn(adrDir).filter((path) => ADR_FILE.test(path.slice(adrDir.length + 1)));
const adrNumber = (path) => ADR_FILE.exec(path.slice(adrDir.length + 1))[1];
const liveDocs = [
  ...markdownIn(adrDir),
  ...markdownIn("docs"),
  ...markdownIn("docs/architecture"),
  "apps/web/README.md",
  "apps/web/DESIGN.md",
  ...markdownIn("packages/engine"),
  ...skillsIn(".claude/skills"),
  "packages/skill/SKILL.md",
  "packages/mcp/skills/magpie/SKILL.md",
  "README.md",
  "CLAUDE.md",
  "CONCEPTS.md",
];
const citingFiles = [...liveDocs, "eslint-rules/boundaries.mjs", "eslint.config.mjs"];

const problems = [];

for (const doc of liveDocs) {
  for (const [, path] of read(doc).matchAll(REPO_PATH)) {
    if (!GENERATED.test(path) && !existsSync(join(root, path))) problems.push(`${doc} names \`${path}\`, which does not exist.`);
  }
}

const numbers = new Map();
for (const file of adrFiles) {
  if (numbers.has(adrNumber(file))) problems.push(`${numbers.get(adrNumber(file))} and ${file} share the ADR number ${adrNumber(file)}.`);
  numbers.set(adrNumber(file), file);
}

const entries = new Map();
for (const file of adrFiles) {
  let sectionFiles = [];
  for (const line of read(file).split("\n")) {
    const section = SECTION.exec(line);
    if (section) sectionFiles = [...section[1].matchAll(BACKTICKED)].flatMap(([, path]) => filesNamed(path));
    const entry = ENTRY.exec(line);
    if (!entry) continue;
    const [, prefix, number, title] = entry;
    const id = `${prefix}.${number}`;
    if (prefix !== adrNumber(file)) problems.push(`${file} holds entry ${id}, which belongs to ADR ${prefix}.`);
    if (entries.has(id)) problems.push(`Entry ${id} appears twice (${[...new Set([entries.get(id), file])].join(" and ")}). Give the later one the next free number.`);
    entries.set(id, file);
    const first = CODE_NAME.exec(title ?? "")?.[0];
    const lead = (title ?? "").split(/[\s:,/']/)[0];
    const codeLike = lead.includes("()") || !FILE_NAME.test(lead);
    const dotted = !codeLike ? null : ONE_NAME.test(title ?? "") ? title : lead.includes(".") && ONE_NAME.test(lead) ? lead : null;
    const names = dotted ? dotted.replaceAll("()", "").split(".") : first && LOOKS_LIKE_CODE.test(first) ? [first] : [];
    if (names.length === 0 || sectionFiles.length === 0 || sectionFiles.some((path) => path.endsWith(`/${lead}`))) continue;
    const texts = sectionFiles.map(read);
    const holds = (text, part) => new RegExp(`(?<![\\w$])${part.replaceAll("$", "\\$")}(?![\\w$])`).test(text);
    const name = texts.some((text) => names.every((part) => holds(text, part))) ? undefined : (names.find((part) => !texts.some((text) => holds(text, part))) ?? names.join("."));
    if (name !== undefined) {
      const where = sectionFiles.length > 2 ? `none of the ${sectionFiles.length} files of its section` : `${sectionFiles.join(" and ")} does not`;
      problems.push(`${file}: entry ${id} is about \`${name}\`, but ${where} contain${sectionFiles.length > 2 ? "s" : ""} that name. Move the entry under the file that does, rename it, or delete it.`);
    }
  }
}

for (const doc of citingFiles) {
  for (const [, prefix, number] of read(doc).matchAll(CITED_ID)) {
    if (!entries.has(`${prefix}.${number}`)) problems.push(`${doc} cites ${prefix}.${number}, which is not an entry in ${numbers.get(prefix) ?? "any ADR"}.`);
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

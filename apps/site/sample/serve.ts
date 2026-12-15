import { spawn } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { zstdDecompressSync } from "node:zlib";

import { avatar, picture } from "./art.ts";
import { FIND_WORDS } from "./answer.ts";
import { positionOf } from "./library.ts";
import { postId, seed, topicsOf } from "./seed.ts";

const HOUR = 3_600_000;
const here = import.meta.dirname;
const repo = resolve(here, "../../..");
const port = process.argv[2] ?? "3140";
const fresh = process.argv.includes("--fresh");
const scratch = mkdtempSync(join(tmpdir(), "magpie-sample-"));
const state = join(scratch, "state");
const config = join(scratch, "config");
const bird = join(scratch, "bird");
const claude = join(scratch, "claude");

const RIPE_BANANAS = positionOf("ripe-bananas");
const likelihood = (topic: string, id: string): number => {
  const wanted = topic === FIND_WORDS ? "dinner" : "trips";
  const rank = Number(BigInt(id) - BigInt(postId(0)));
  if (wanted === "dinner" && rank === RIPE_BANANAS) return 0.86;
  return topicsOf.get(id)?.includes(wanted) ? 0.97 - Math.min(rank, 1600) / 8000 : 0.04;
};

const assets = createServer(async (request, response) => {
  const [, kind, file = ""] = (request.url ?? "").split("?")[0].split("/");
  const name = file.replace(".svg", "");
  if (kind === "avatar") return response.writeHead(200, { "content-type": "image/svg+xml" }).end(avatar(name));
  if (kind === "art") return response.writeHead(200, { "content-type": "image/svg+xml" }).end(picture(name.split("-")[0], Number(name.split("-")[1])));
  if (file === "models") return response.writeHead(200, { "content-type": "application/json" }).end('{"models":[]}');
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks);
  const body = JSON.parse((request.headers["content-encoding"] === "zstd" ? zstdDecompressSync(raw) : raw).toString());
  const answers = Object.fromEntries(
    Object.entries(body.questions as Record<string, { type: string }>).map(([id, question]) => [
      id,
      question.type === "choice" ? { choice: "howto", probabilities: { howto: 0.96 } } : { noul: likelihood(String(body.state.topic), id.replace("post_", "")) },
    ]),
  );
  response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ answers }));
});
await new Promise<void>((ready) => assets.listen(0, "127.0.0.1", ready));
const assetsUrl = `http://127.0.0.1:${(assets.address() as { port: number }).port}`;

for (const dir of [state, config]) mkdirSync(dir, { recursive: true, mode: 0o700 });
writeFileSync(bird, "#!/bin/sh\nexit 99\n");
writeFileSync(claude, `#!/bin/sh\nexec '${process.execPath}' '${join(here, "claude-stub.ts")}'\n`);
for (const tool of [bird, claude]) chmodSync(tool, 0o755);

Object.assign(process.env, {
  MAGPIE_ROOT: scratch,
  MAGPIE_STORE: join(state, "corpus.sqlite"),
  MAGPIE_DATA_DIR: join(scratch, "data"),
  MAGPIE_CONFIG_DIR: config,
  MAGPIE_SECRET_BACKEND: "file",
  MAGPIE_KEYCHAIN_SERVICE: "magpie-sample",
  BIRDCLAW_HOME: join(scratch, "birdclaw"),
  MAGPIE_BIRD_BIN: bird,
  MAGPIE_BIRDCLAW_BIN: bird,
  MAGPIE_CLAUDE_BIN: claude,
  TYPESAFE_API_KEY: "",
  TYPESAFE_BASE_URL: assetsUrl,
});

const { paths } = await import("../../../packages/engine/src/config.ts");
const { openStore } = await import("../../../packages/engine/src/store/db.ts");
const { createSecretStore } = await import("../../../packages/engine/src/secrets/store.ts");
const { writeFocus } = await import("../../../packages/engine/src/focus/setting.ts");
const { writeConnection } = await import("../../../packages/engine/src/sync/state.ts");

const { repoRoot: _root, ...writable } = paths();
const outside = Object.entries(writable).filter(([, path]) => !path.startsWith(scratch));
if (outside.length > 0) throw new Error(`These paths are outside the sample: ${JSON.stringify(outside)}`);

const db = openStore(paths().store);
seed(db, assetsUrl, Date.now());
db.close();
if (!fresh) {
  await createSecretStore().set("typesafe-api-key", "sample");
  writeFocus(paths().categoryFocus, { mode: "all", focus: "" });
  writeConnection(paths().xConnection, { handle: "your_handle", connectedAt: new Date().toISOString() });
}
const beat = () =>
  writeFileSync(
    paths().workerStatus,
    JSON.stringify({ pid: process.pid, heartbeatAt: new Date().toISOString(), state: "idle", schedule: "scheduled", nextRunAt: new Date(Date.now() + 2.6 * HOUR).toISOString(), lastAttempt: null, secretBackend: "file" }),
  );
beat();
setInterval(beat, 30_000);

console.log(`sample library in ${scratch}`);
const app = spawn("bun", ["run", "start", "-p", port], { cwd: join(repo, "apps/web"), stdio: "inherit", env: process.env });
app.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => app.kill(signal));

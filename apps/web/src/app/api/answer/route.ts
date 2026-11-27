import { existsSync } from "node:fs";

import {
  ANSWER_SCHEMAS,
  answerPrompt,
  answerTimeoutMs,
  askedQuestion,
  checkQuotes,
  INTENT_QUESTION,
  intentFrom,
  readAnswerPosts,
  readAnswerRequest,
  toAnswer,
  type AnswerFailure,
  type AnswerPosts,
  type AnswerRecord,
} from "@/lib/answer";
import { engineAnswerModel, engineClaude, engineConfig, engineJev, engineQuestions, engineStore } from "@/lib/engine";
import { errorName } from "@/lib/error-name";
import { ndjsonLine, ndjsonResponse } from "@/lib/ndjson";
import { isSameOriginJson, refuse, refuseForeign } from "@/lib/request-guard";

const FAILURES: Record<string, AnswerFailure> = { missing: "missing", timeout: "timeout" };

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginJson(request.headers)) return refuseForeign("question");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return refuse(400, "The question could not be read.");
  }
  const asked = readAnswerRequest(body);
  if (asked === null) return refuse(400, "An answer needs a question and the posts to read.");

  const [{ openStore }, { paths, ASK }, questions, { createClaudeCli, askJson }, { createJevClient }, { readAnswerModel, answerModelLabel }] = await Promise.all([
    engineStore(),
    engineConfig(),
    engineQuestions(),
    engineClaude(),
    engineJev(),
    engineAnswerModel(),
  ]);
  const { store } = paths();
  if (!existsSync(store)) return refuse(503, "Nothing has been synced yet.");

  let read: AnswerPosts;
  try {
    const db = openStore(store, { readOnly: true });
    try {
      read = readAnswerPosts(db, asked.postIds, questions.readPostContent, ASK.answerCharLimit);
    } finally {
      db.close();
    }
  } catch (error) {
    console.error("answer: could not read posts:", errorName(error));
    return refuse(503, "Answers are not available right now.");
  }
  const { refs, posts, sources } = read;
  if (posts.length === 0) return refuse(400, "None of those posts can be read.");

  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort(), { once: true });

  const intent = intentFrom(
    await createJevClient()
      .then((jev) => jev.choose?.({ question: askedQuestion(asked) }, INTENT_QUESTION, { signal: abort.signal }) ?? null)
      .catch((error: unknown) => {
        console.error("answer: could not tell the question's intent:", errorName(error));
        return null;
      }),
  );
  const choice = readAnswerModel();
  const model = `${answerModelLabel(choice.model)} · ${choice.effort} effort`;
  const cli = createClaudeCli({ timeoutMs: answerTimeoutMs(choice.effort), choice });
  const today = new Date().toLocaleDateString("en-CA");
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (record: AnswerRecord): void => {
        if (!abort.signal.aborted) controller.enqueue(ndjsonLine(record));
      };
      send({ type: "start", refs, read: posts.length, intent, model });
      const written = await askJson<unknown>(
        { send: (claudeRequest) => cli.send(claudeRequest, { onPartial: (text) => send({ type: "delta", text }), signal: abort.signal }) },
        { prompt: answerPrompt(asked, posts, intent, today), schema: ANSWER_SCHEMAS[intent] },
      );
      if (abort.signal.aborted) return;
      const shaped = written.ok ? toAnswer(written.value, intent, refs, { read: posts.length, model }, false) : null;
      const answer = shaped ? checkQuotes(shaped, sources) : null;
      if (!written.ok) console.error("answer: Claude did not answer:", written.reason);
      send(answer ? { type: "done", answer } : { type: "error", reason: written.ok ? "failed" : (FAILURES[written.reason] ?? "failed") });
      controller.close();
    },
    cancel() {
      abort.abort();
    },
  });
  return ndjsonResponse(stream);
}

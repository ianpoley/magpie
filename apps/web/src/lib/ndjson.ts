const encoder = new TextEncoder();

export const ndjsonLine = (record: unknown): Uint8Array => encoder.encode(`${JSON.stringify(record)}\n`);

export const ndjsonResponse = (stream: ReadableStream<Uint8Array>): Response =>
  new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });

export async function* readNdjson<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffered += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffered.split("\n");
      buffered = done ? "" : (lines.pop() ?? "");
      for (const line of lines) if (line.trim() !== "") yield JSON.parse(line) as T;
      if (done) break;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

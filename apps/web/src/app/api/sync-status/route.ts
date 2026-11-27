import { isSameOriginJson, refuseForeign } from "@/lib/request-guard";
import { readSyncState } from "@/lib/sync-state";

export async function GET(request: Request): Promise<Response> {
  if (!isSameOriginJson(request.headers)) return refuseForeign();
  return Response.json(await readSyncState(), { headers: { "Cache-Control": "no-store" } });
}

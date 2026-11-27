import { isSameOriginJson, refuseForeign } from "@/lib/request-guard";
import { pullUpdate } from "@/lib/update-status";

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginJson(request.headers)) return refuseForeign();
  const outcome = await pullUpdate();
  return Response.json(outcome, { status: outcome.ok ? 200 : 409, headers: { "Cache-Control": "no-store" } });
}

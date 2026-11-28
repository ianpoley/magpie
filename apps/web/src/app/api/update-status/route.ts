import { isSameOriginJson, refuseForeign } from "@/lib/request-guard";
import { readUpdateState } from "@/lib/update-status";

export async function GET(request: Request): Promise<Response> {
  if (!isSameOriginJson(request.headers)) return refuseForeign();
  return Response.json(await readUpdateState(), { headers: { "Cache-Control": "no-store" } });
}

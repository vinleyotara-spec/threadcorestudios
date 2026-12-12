import { adminGuard, fail, isUuid, ok, readJson } from "@/lib/admin-api";

const PAGE = 1000;

/**
 * One-by-one sending from your own phone.
 *  GET  -> every message of this offer, in order, with its status.
 *  POST -> { logId, status: "sent" | "skipped" | "queued" } marks one message
 *          after you've sent it (or skipped it, or want to undo).
 */
export async function GET(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]/manual">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown offer.", 404);

  const { data: campaign } = await guard.db
    .from("campaigns")
    .select("id, name, mode, body, tag, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!campaign) return fail("not_found", "Offer not found.", 404);

  const messages: unknown[] = [];
  for (let from = 0; from < 10000; from += PAGE) {
    const { data, error } = await guard.db
      .from("message_log")
      .select("id, phone, rendered, status, sent_at, clients(name, preferred_name, opted_out)")
      .eq("campaign_id", id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) {
      console.error("[admin/manual] list failed:", error.message);
      return fail("db_error", "Couldn't load the messages.", 500);
    }
    messages.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return ok({ campaign, messages });
}

export async function POST(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]/manual">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown offer.", 404);
  const body = await readJson(request, 1024);
  const status = body?.status;
  if (!isUuid(body?.logId) || (status !== "sent" && status !== "skipped" && status !== "queued")) {
    return fail("bad_request", "That request couldn't be read.");
  }

  const { error } = await guard.db
    .from("message_log")
    .update({
      status,
      sent_at: status === "sent" ? new Date().toISOString() : null,
      error: null,
    })
    .eq("id", body.logId)
    .eq("campaign_id", id);
  if (error) {
    console.error("[admin/manual] update failed:", error.message);
    return fail("db_error", "Couldn't save that.", 500);
  }
  return ok();
}

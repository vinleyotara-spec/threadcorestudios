import { adminGuard, fail, isUuid, ok } from "@/lib/admin-api";

/**
 * Puts failed messages back in the queue so they can be sent again. Messages
 * that were skipped on purpose (client removed or opted out) stay skipped.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]/retry">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown campaign.", 404);

  const { data, error } = await guard.db
    .from("message_log")
    .update({ status: "queued", error: null })
    .eq("campaign_id", id)
    .eq("status", "failed")
    .not("error", "like", "Skipped:%")
    .select("id");
  if (error) {
    console.error("[admin/retry] failed:", error.message);
    return fail("db_error", "Couldn't queue the failed messages again.", 500);
  }
  return ok({ requeued: data?.length ?? 0 });
}

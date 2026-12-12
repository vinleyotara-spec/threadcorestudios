import { adminGuard, fail, isUuid, ok } from "@/lib/admin-api";

/** One offer: its counts and the messages that failed. */
export async function GET(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]">) {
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

  const [{ data: stats }, { data: failures }] = await Promise.all([
    guard.db.from("campaign_stats").select("*").eq("campaign_id", id).maybeSingle(),
    guard.db
      .from("message_log")
      .select("id, phone, error, clients(name, preferred_name)")
      .eq("campaign_id", id)
      .eq("status", "failed")
      .order("created_at", { ascending: true })
      .limit(100),
  ]);

  const n = (key: string) => Number((stats as Record<string, unknown> | null)?.[key] ?? 0);
  return ok({
    campaign,
    counts: {
      total: n("total"),
      queued: n("queued"),
      sending: n("sending"),
      sent: n("sent"),
      failed: n("failed"),
      skipped: n("skipped"),
    },
    failures: failures ?? [],
  });
}

/** Deletes an offer and its message records (the clients themselves are kept). */
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown offer.", 404);
  const { error } = await guard.db.from("campaigns").delete().eq("id", id);
  if (error) {
    console.error("[admin/campaigns] delete failed:", error.message);
    return fail("db_error", "Couldn't delete that offer.", 500);
  }
  return ok();
}

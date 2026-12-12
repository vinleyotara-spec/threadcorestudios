import { adminGuard, fail, isUuid, ok } from "@/lib/admin-api";

/** One campaign: its counts and the messages that failed. */
export async function GET(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown campaign.", 404);

  const { data: campaign } = await guard.db
    .from("campaigns")
    .select("id, name, channel, body, tag, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!campaign) return fail("not_found", "Campaign not found.", 404);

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

  return ok({
    campaign,
    counts: {
      total: Number(stats?.total ?? 0),
      queued: Number(stats?.queued ?? 0),
      sending: Number(stats?.sending ?? 0),
      sent: Number(stats?.sent ?? 0),
      failed: Number(stats?.failed ?? 0),
    },
    failures: failures ?? [],
  });
}

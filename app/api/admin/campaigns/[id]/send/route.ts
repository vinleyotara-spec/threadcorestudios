import { adminGuard, fail, isUuid, ok } from "@/lib/admin-api";
import { displayName, NAME_FALLBACK } from "@/lib/personalise";
import { isWhatsAppConfigured, sendWhatsAppTemplate, type SendResult } from "@/lib/whatsapp-api";

export const maxDuration = 60;

const BATCH = 10;
const CONCURRENCY = 5;

interface ClientRef {
  name: string;
  preferred_name: string | null;
  opted_out: boolean;
}

/**
 * Automatic sending (WhatsApp Business API): sends the next few lined-up
 * messages and reports what is left. The page calls this repeatedly until
 * nothing remains, so a long list never hits a time limit. Each message is
 * "claimed" (queued -> sending) before it is sent, so pressing the button
 * twice, or two tabs, can never send one twice.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/campaigns/[id]/send">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const db = guard.db;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown offer.", 404);

  const { data: campaign } = await db.from("campaigns").select("id, mode").eq("id", id).maybeSingle();
  if (!campaign) return fail("not_found", "Offer not found.", 404);
  if (campaign.mode !== "api") return fail("bad_request", "This offer is sent one by one from your phone.", 400);
  if (!isWhatsAppConfigured()) return fail("not_configured", "Automatic WhatsApp isn't connected.", 503);

  const { data: next, error } = await db
    .from("message_log")
    .select("id")
    .eq("campaign_id", id)
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(BATCH);
  if (error) {
    console.error("[admin/send] fetch failed:", error.message);
    return fail("db_error", "Couldn't read the queue.", 500);
  }

  let sent = 0;
  let failed = 0;

  if (next && next.length > 0) {
    // Claim: only rows still 'queued' flip to 'sending', and only those are sent.
    const { data: claimed, error: claimError } = await db
      .from("message_log")
      .update({ status: "sending" })
      .in("id", next.map((r) => r.id))
      .eq("status", "queued")
      .select("id, phone, rendered, clients(name, preferred_name, opted_out)");
    if (claimError) {
      console.error("[admin/send] claim failed:", claimError.message);
      return fail("db_error", "Couldn't start sending.", 500);
    }

    const rows = claimed ?? [];
    const worker = async (row: (typeof rows)[number]) => {
      const rawClient = row.clients as unknown as ClientRef | ClientRef[] | null;
      const client = Array.isArray(rawClient) ? rawClient[0] : rawClient;

      if (!client || client.opted_out) {
        await db
          .from("message_log")
          .update({ status: "skipped", error: "Client was removed or opted out." })
          .eq("id", row.id);
        return;
      }
      const result: SendResult = await sendWhatsAppTemplate(
        row.phone,
        displayName(client) || NAME_FALLBACK,
        row.rendered,
      );
      await db
        .from("message_log")
        .update(
          result.ok
            ? { status: "sent", provider_id: result.providerId ?? null, sent_at: new Date().toISOString(), error: null }
            : { status: "failed", error: (result.error ?? "Unknown error").slice(0, 300) },
        )
        .eq("id", row.id);
      if (result.ok) sent++;
      else failed++;
    };

    for (let i = 0; i < rows.length; i += CONCURRENCY) {
      await Promise.all(rows.slice(i, i + CONCURRENCY).map(worker));
    }
  }

  const { count } = await db
    .from("message_log")
    .select("id", { count: "exact", head: true })
    .eq("campaign_id", id)
    .eq("status", "queued");

  return ok({ sent, failed, remaining: count ?? 0 });
}

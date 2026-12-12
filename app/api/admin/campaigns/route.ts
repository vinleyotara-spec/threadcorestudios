import { adminGuard, fail, ok, readJson, str } from "@/lib/admin-api";
import { displayName, NAME_FALLBACK, renderMessage, unknownPlaceholders } from "@/lib/personalise";
import { isWhatsAppConfigured } from "@/lib/whatsapp-api";

const PAGE = 1000;
const MAX_AUDIENCE = 5000;
const INSERT_CHUNK = 400;

interface Recipient {
  id: string;
  name: string;
  preferred_name: string | null;
  phone: string;
}

/** Recent offers with their counts. */
export async function GET(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { data: campaigns, error } = await guard.db
    .from("campaigns")
    .select("id, name, mode, body, tag, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    console.error("[admin/campaigns] list failed:", error.message);
    return fail("db_error", "Couldn't load history. Has supabase/messaging.sql been run?", 500);
  }
  const ids = (campaigns ?? []).map((c) => c.id);
  const stats = new Map<string, Record<string, number>>();
  if (ids.length > 0) {
    const { data } = await guard.db.from("campaign_stats").select("*").in("campaign_id", ids);
    for (const row of data ?? []) stats.set(row.campaign_id, row);
  }
  const n = (id: string, key: string) => Number(stats.get(id)?.[key] ?? 0);
  return ok({
    campaigns: (campaigns ?? []).map((c) => ({
      ...c,
      total: n(c.id, "total"),
      queued: n(c.id, "queued"),
      sending: n(c.id, "sending"),
      sent: n(c.id, "sent"),
      failed: n(c.id, "failed"),
      skipped: n(c.id, "skipped"),
    })),
  });
}

/**
 * Two steps:
 *  - preview: true -> counts who will get it and shows sample messages. Creates nothing.
 *  - otherwise     -> creates the offer and lines up one personalised message per client.
 *                     Nothing goes out until you send them (one by one, or automatically).
 * Clients who opted out are always left out.
 */
export async function POST(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const body = await readJson(request, 16 * 1024);
  if (!body) return fail("bad_request", "That request couldn't be read.");

  const mode = body.mode === "api" ? "api" : "manual";
  const template = str(body.body, 1000);
  const tag = str(body.tag, 40);
  const name = str(body.name, 120) || `Offer ${new Date().toISOString().slice(0, 10)}`;
  const preview = body.preview === true;

  if (template.length < 5) return fail("validation", "Write your message first.", 422);
  const bad = unknownPlaceholders(template);
  if (bad.length > 0) {
    return fail("validation", `These look like typos: ${bad.join(" ")}. Only {name} and {first_name} are filled in.`, 422);
  }
  if (!preview && mode === "api" && !isWhatsAppConfigured()) {
    return fail("not_configured", "Automatic WhatsApp isn't connected yet. Choose “One by one from my phone”.", 503);
  }

  const audience: Recipient[] = [];
  for (let from = 0; from < MAX_AUDIENCE; from += PAGE) {
    let query = guard.db
      .from("clients")
      .select("id, name, preferred_name, phone")
      .eq("opted_out", false)
      .order("name", { ascending: true })
      .range(from, from + PAGE - 1);
    if (tag) query = query.contains("tags", [tag]);
    const { data, error } = await query;
    if (error) {
      console.error("[admin/campaigns] audience failed:", error.message);
      return fail("db_error", "Couldn't read your client list.", 500);
    }
    audience.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  if (audience.length === 0) {
    return fail("validation", tag ? `Nobody is in the “${tag}” group (or they have all opted out).` : "You have no clients to message yet.", 422);
  }

  if (preview) {
    return ok({
      count: audience.length,
      samples: audience.slice(0, 3).map((c) => ({
        to: displayName(c) || c.phone,
        name: displayName(c) || NAME_FALLBACK,
        text: renderMessage(template, c),
      })),
    });
  }

  const { data: campaign, error: campaignError } = await guard.db
    .from("campaigns")
    .insert({ name, mode, body: template, tag: tag || null })
    .select("id")
    .single();
  if (campaignError || !campaign) {
    console.error("[admin/campaigns] create failed:", campaignError?.message);
    return fail("db_error", "Couldn't create the offer.", 500);
  }

  for (let i = 0; i < audience.length; i += INSERT_CHUNK) {
    const rows = audience.slice(i, i + INSERT_CHUNK).map((c) => ({
      campaign_id: campaign.id,
      client_id: c.id,
      phone: c.phone,
      rendered: renderMessage(template, c),
      status: "queued",
    }));
    const { error } = await guard.db.from("message_log").insert(rows);
    if (error) {
      console.error("[admin/campaigns] queue failed:", error.message);
      await guard.db.from("campaigns").delete().eq("id", campaign.id); // cascades to queued rows
      return fail("db_error", "Couldn't line up the messages. Nothing was sent.", 500);
    }
  }

  return ok({ id: campaign.id, count: audience.length, mode });
}

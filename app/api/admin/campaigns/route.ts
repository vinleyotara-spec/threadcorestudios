import { adminGuard, fail, ok, readJson, str } from "@/lib/admin-api";
import { displayName, NAME_FALLBACK, renderMessage, unknownPlaceholders } from "@/lib/personalise";
import { isSmsConfigured } from "@/lib/sms";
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

/** Recent campaigns with their delivery counts. */
export async function GET(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { data: campaigns, error } = await guard.db
    .from("campaigns")
    .select("id, name, channel, body, tag, created_at")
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
  return ok({
    campaigns: (campaigns ?? []).map((c) => ({
      ...c,
      total: Number(stats.get(c.id)?.total ?? 0),
      queued: Number(stats.get(c.id)?.queued ?? 0),
      sending: Number(stats.get(c.id)?.sending ?? 0),
      sent: Number(stats.get(c.id)?.sent ?? 0),
      failed: Number(stats.get(c.id)?.failed ?? 0),
    })),
  });
}

/**
 * Two modes:
 *  - preview: true  -> counts the audience and shows sample messages. Creates nothing.
 *  - otherwise      -> creates the campaign and queues one personalised message per
 *                      client. Nothing is sent until /campaigns/[id]/send is called.
 * Clients who opted out are always skipped.
 */
export async function POST(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const body = await readJson(request, 16 * 1024);
  if (!body) return fail("bad_request", "That request couldn't be read.");

  const channel = body.channel === "sms" || body.channel === "whatsapp" ? body.channel : null;
  const template = str(body.body, 1000);
  const tag = str(body.tag, 40);
  const name = str(body.name, 120) || `${channel === "sms" ? "SMS" : "WhatsApp"} ${new Date().toISOString().slice(0, 10)}`;
  const preview = body.preview === true;

  if (!channel) return fail("validation", "Choose SMS or WhatsApp.", 422);
  if (template.length < 5) return fail("validation", "Write your message first.", 422);
  const bad = unknownPlaceholders(template);
  if (bad.length > 0) {
    return fail("validation", `These look like typos: ${bad.join(" ")}. Only {name} and {first_name} are filled in.`, 422);
  }
  if (!preview) {
    if (channel === "sms" && !isSmsConfigured()) {
      return fail("not_configured", "SMS isn't connected yet (Africa's Talking keys are missing).", 503);
    }
    if (channel === "whatsapp" && !isWhatsAppConfigured()) {
      return fail("not_configured", "WhatsApp isn't connected yet (Meta keys or template name are missing).", 503);
    }
  }

  // Audience: everyone who hasn't opted out, optionally only one tag.
  const audience: Recipient[] = [];
  for (let from = 0; from < MAX_AUDIENCE; from += PAGE) {
    let query = guard.db
      .from("clients")
      .select("id, name, preferred_name, phone")
      .eq("opted_out", false)
      .order("created_at", { ascending: true })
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
    return fail("validation", tag ? `Nobody is tagged "${tag}" (or they have all opted out).` : "You have no clients to message yet.", 422);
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
    .insert({ name, channel, body: template, tag: tag || null })
    .select("id")
    .single();
  if (campaignError || !campaign) {
    console.error("[admin/campaigns] create failed:", campaignError?.message);
    return fail("db_error", "Couldn't create the campaign.", 500);
  }

  for (let i = 0; i < audience.length; i += INSERT_CHUNK) {
    const rows = audience.slice(i, i + INSERT_CHUNK).map((c) => ({
      campaign_id: campaign.id,
      client_id: c.id,
      phone: c.phone,
      channel,
      rendered: renderMessage(template, c),
      status: "queued",
    }));
    const { error } = await guard.db.from("message_log").insert(rows);
    if (error) {
      console.error("[admin/campaigns] queue failed:", error.message);
      await guard.db.from("campaigns").delete().eq("id", campaign.id); // cascades to queued rows
      return fail("db_error", "Couldn't queue the messages. Nothing was sent.", 500);
    }
  }

  return ok({ id: campaign.id, count: audience.length });
}

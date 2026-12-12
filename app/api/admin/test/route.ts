import { adminGuard, fail, ok, readJson, str } from "@/lib/admin-api";
import { normalisePhone } from "@/lib/phone";
import { renderMessage, unknownPlaceholders } from "@/lib/personalise";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendSms } from "@/lib/sms";
import { sendWhatsAppTemplate } from "@/lib/whatsapp-api";

/** Sends one message to one number (usually your own) so you can see it before a real send. Not logged. */
export async function POST(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const limit = rateLimit(`admin-test:${clientIp(request)}`, 20, 60 * 60 * 1000);
  if (!limit.ok) return fail("rate_limited", "That's a lot of test messages. Try again later.", 429);

  const body = await readJson(request, 16 * 1024);
  if (!body) return fail("bad_request", "That request couldn't be read.");

  const channel = body.channel === "sms" || body.channel === "whatsapp" ? body.channel : null;
  const template = str(body.body, 1000);
  const phone = normalisePhone(str(body.phone, 30));
  const name = str(body.name, 120);
  if (!channel) return fail("validation", "Choose SMS or WhatsApp.", 422);
  if (template.length < 5) return fail("validation", "Write your message first.", 422);
  if (!phone) return fail("validation", "That phone number doesn't look right.", 422);
  const bad = unknownPlaceholders(template);
  if (bad.length > 0) return fail("validation", `These look like typos: ${bad.join(" ")}.`, 422);

  const text = renderMessage(template, { name });
  const result =
    channel === "sms" ? await sendSms(phone, text) : await sendWhatsAppTemplate(phone, name || "there", text);
  if (!result.ok) return fail("send_failed", result.error ?? "The message wasn't accepted.", 502);
  return ok({ providerId: result.providerId ?? null });
}

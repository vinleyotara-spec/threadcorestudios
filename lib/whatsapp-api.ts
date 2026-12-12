import "server-only";

export interface SendResult {
  ok: boolean;
  providerId?: string;
  error?: string;
}

/**
 * WhatsApp through Meta's official WhatsApp Business (Cloud) API.
 *
 * Meta only lets a business START a conversation with an approved message
 * TEMPLATE. This sends one template that has exactly two variables:
 *
 *   {{1}}  the client's name
 *   {{2}}  your offer text
 *
 * Example template body (category: Marketing):
 *   Hi {{1}}, {{2}}  Reply STOP to opt out.
 *
 * Needs WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_TEMPLATE_NAME.
 * WHATSAPP_TEMPLATE_LANG defaults to "en".
 */

const GRAPH_VERSION = "v21.0";

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TEMPLATE_NAME,
  );
}

/** Template variables can't contain line breaks, tabs or long runs of spaces. */
export function cleanTemplateText(text: string): string {
  return text.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
}

interface GraphResponse {
  messages?: Array<{ id: string }>;
  error?: { message?: string; code?: number; error_data?: { details?: string } };
}

export async function sendWhatsAppTemplate(
  phoneDigits: string,
  clientName: string,
  offerText: string,
): Promise<SendResult> {
  if (!isWhatsAppConfigured()) {
    return { ok: false, error: "WhatsApp is not set up yet (Meta keys or template name missing)." };
  }
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phoneDigits,
        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: cleanTemplateText(clientName) || "there" },
                { type: "text", text: cleanTemplateText(offerText) },
              ],
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json().catch(() => ({}))) as GraphResponse;
    const id = data.messages?.[0]?.id;
    if (res.ok && id) return { ok: true, providerId: id };
    const detail = data.error?.error_data?.details ?? data.error?.message ?? `HTTP ${res.status}`;
    return { ok: false, error: `WhatsApp${data.error?.code ? ` (${data.error.code})` : ""}: ${detail}`.slice(0, 240) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "WhatsApp request failed." };
  }
}

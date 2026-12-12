import "server-only";

/**
 * SMS through Africa's Talking.
 *
 * Needs AT_USERNAME and AT_API_KEY. AT_SENDER_ID is optional (an approved
 * sender name such as THREADCORE; without it, messages come from a shared
 * number). With AT_USERNAME=sandbox it talks to Africa's Talking's free
 * sandbox, where nothing is actually delivered.
 */

export interface SendResult {
  ok: boolean;
  providerId?: string;
  error?: string;
}

export function isSmsConfigured(): boolean {
  return Boolean(process.env.AT_USERNAME && process.env.AT_API_KEY);
}

interface AtRecipient {
  statusCode: number;
  status: string;
  messageId?: string;
  number?: string;
}

export async function sendSms(phoneDigits: string, message: string): Promise<SendResult> {
  const username = process.env.AT_USERNAME;
  const apiKey = process.env.AT_API_KEY;
  if (!username || !apiKey) return { ok: false, error: "SMS is not set up yet (Africa's Talking keys missing)." };

  const endpoint =
    username === "sandbox"
      ? "https://api.sandbox.africastalking.com/version1/messaging"
      : "https://api.africastalking.com/version1/messaging";

  const form = new URLSearchParams({ username, to: `+${phoneDigits}`, message });
  if (process.env.AT_SENDER_ID) form.set("from", process.env.AT_SENDER_ID);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apiKey,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: `SMS provider said ${res.status}: ${text.slice(0, 160)}` };

    const data = JSON.parse(text) as { SMSMessageData?: { Message?: string; Recipients?: AtRecipient[] } };
    const recipient = data.SMSMessageData?.Recipients?.[0];
    // 100 Processed, 101 Sent, 102 Queued.
    if (recipient && [100, 101, 102].includes(recipient.statusCode)) {
      return { ok: true, providerId: recipient.messageId };
    }
    return { ok: false, error: recipient?.status ?? data.SMSMessageData?.Message ?? "SMS was not accepted." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "SMS request failed." };
  }
}

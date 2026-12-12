/**
 * Phone number clean-up for the client list.
 *
 * Numbers are stored as digits only in international format with no "+",
 * e.g. 254712345678. That is the form WhatsApp wants.
 */

/**
 * Turns whatever was typed or exported into digits-only international format,
 * or null if it can't be a real number.
 *
 * Kenyan numbers are accepted as 0712 345 678, 712345678, 254712345678 or
 * +254 712 345 678 (07xx and 01xx lines). Numbers from other countries must
 * start with "+" or "00" so they are never guessed wrongly.
 */
export function normalisePhone(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const hasPlus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  if (!hasPlus && digits.startsWith("00")) digits = digits.slice(2);

  if (digits.startsWith("254")) {
    return /^254[17]\d{8}$/.test(digits) ? digits : null;
  }
  if (!hasPlus && !raw.startsWith("00")) {
    if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
    if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
    return null;
  }
  // Explicit international number from another country.
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/**
 * Click-to-chat link that opens WhatsApp (phone app or WhatsApp Web) to this
 * number with the message already typed. You still press send yourself.
 */
export function chatLink(phoneDigits: string, message?: string): string {
  return `https://wa.me/${phoneDigits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

/** Display form, e.g. +254 712 345 678. */
export function formatPhone(digits: string): string {
  if (/^254\d{9}$/.test(digits)) {
    return `+254 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return `+${digits}`;
}

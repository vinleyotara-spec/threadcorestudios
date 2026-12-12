/**
 * Fills a message template with a client's name.
 *
 *   {name}        what you call them: the "preferred name" if you set one,
 *                 otherwise the name saved in the contact list
 *   {first_name}  the first word of that name
 *
 * If a client has no name, "there" is used, so "Hi {name}" reads "Hi there".
 */

export const NAME_FALLBACK = "there";

export interface Nameable {
  name: string;
  preferred_name?: string | null;
}

export function displayName(client: Nameable): string {
  return (client.preferred_name?.trim() || client.name?.trim() || "").replace(/\s+/g, " ");
}

export function renderMessage(template: string, client: Nameable): string {
  const full = displayName(client) || NAME_FALLBACK;
  const firstName = full.split(" ")[0] || NAME_FALLBACK;
  return template
    .replace(/\{\s*first[_ ]?name\s*\}/gi, firstName)
    .replace(/\{\s*name\s*\}/gi, full);
}

/** Placeholders other than {name} / {first_name}: likely typos the owner should fix. */
export function unknownPlaceholders(template: string): string[] {
  const found = template.match(/\{[^{}]*\}/g) ?? [];
  return [...new Set(found.filter((p) => !/^\{\s*(first[_ ]?name|name)\s*\}$/i.test(p)))];
}

/** SMS segments: 160 characters for plain text, 70 when any non-GSM character is used. */
export function smsSegments(text: string): { length: number; segments: number } {
  const unicode = /[^\x20-\x7E\n£¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ¤¡ÄÖÑÜ§¿äöñüà]/.test(text);
  const length = [...text].length;
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  return { length, segments: length <= single ? 1 : Math.ceil(length / multi) };
}

/**
 * Fills a message template with a client's name.
 *
 *   {name}        what you call them: their "Call them" name if set, otherwise a
 *                 cleaned version of the saved contact name (see suggestCallName)
 *   {first_name}  the first word of that name, keeping a title with it
 *                 ("Mr Otieno" stays "Mr Otieno", "Caroline Kamutu" becomes "Caroline")
 *
 * If no usable name is left (a company, or a number saved as the name), "there"
 * is used, so "Hi {first_name}" reads "Hi there".
 */

import { GIVEN_NAMES, PLACES, SURNAMES, TERMS } from "./name-lexicon";

export const NAME_FALLBACK = "there";

export interface Nameable {
  name: string;
  preferred_name?: string | null;
}

/** Words used before a name when addressing someone: kept together with the name. */
const TITLE =
  /^(mr|mrs|ms|miss|dr|prof|pastor|pst|past|rev|bishop|madam|mdm|eng|hon|sir|fr|sr|mwalimu|mzee|mama|baba|aunt|auntie|aunty|uncle|cucu|shosh|wuod|nyar)\.?$/i;

/**
 * Notes people put in front of a saved name: "Client Caroline", "My Boss James",
 * and vehicle brands used to remember where they met someone: "Isuzu Anthony Kiplangat".
 * The client's name is the word after these. Includes common misspellings
 * ("Iauzu", "Isuxu", "Clent"); real names that look similar, like Clement, are not listed.
 */
const LEADING_NOTE =
  /^(clients?|clent|cleint|clint|cliet|cliant|clinet|lient|customers?|my|the|boss|bro|sis|cuz|isuzu|isu|isuu|isuz|isuzi|isuzh|isuzj|isuzr|isuzy|isuxu|iauzu|izuzu|tata|fuso|hino|scania|mitsubishi|toyota|nissan|mercedes|benz|volvo|dongfeng|faw|sinotruk|howo|shacman|ud|canter|truck|lorry)$/i;

/** "Isuzujames" or "IsuzuVictor": a brand typed without a space before the name. */
const GLUED_BRAND = /^(isuzu|fuso|tata|client)(?=[a-z]{3,})/i;

/** A leading word that means the contact is an office, not a person. */
const OFFICE_LEAD = /^(accounts?|office|reception|admin|sales|info|procurement|finance|hr)$/i;

/** Company markers: with at most one word before them, the contact is a business. */
const COMPANY = /^(ltd|limited|co|company|enterprises?|industries|investments?|agency|agencies|sacco|international|trading|traders|millers|construction|foundation|school|academy|college|university|church|ministries|hotel|bank|group|services|solutions|online|acc|account)$/i;

function tidyWord(word: string): string {
  const w = word.replace(/^[^\p{L}\p{N}+]+|[^\p{L}\p{N}]+$/gu, "");
  if (!w) return "";
  if (w.length > 1 && w === w.toUpperCase()) return w[0] + w.slice(1).toLowerCase();
  return w[0].toUpperCase() + w.slice(1);
}

/**
 * Suggests what to call someone from the name saved in a phone, which often
 * carries notes: "Client Caroline Kamutu" -> "Caroline", "MR OTIENO" -> "Mr Otieno",
 * "Brenda Jacks Wife FUSO" -> "Brenda", "Carbacid Ltd FUSO" -> "" (a company),
 * "+254 712 ..." -> "". An empty result means "greet them as 'there'".
 */
export function suggestCallName(saved: string): string {
  const spaced = saved
    .replace(/[()"“”]/g, " ")
    // "Isuzu.Augustine", "Faw/Isuzu" -> separate words
    .replace(/(\p{L})[./]+(\p{L})/gu, "$1 $2")
    .replace(/\//g, " ");
  let words = spaced
    .split(/\s+/)
    .flatMap((w) => w.replace(GLUED_BRAND, "$1 ").split(" "))
    .map(tidyWord)
    // "Kambua1", "Obed3": a number added to tell two contacts apart.
    .map((w) => w.replace(/^(\p{L}{2,})\d{1,2}$/u, "$1"))
    .filter(Boolean);
  if (words.length === 0) return "";
  if (OFFICE_LEAD.test(words[0])) return "";
  // "Zuku Customer Care", "Safaricom Customer Care": a helpline, not a person.
  if (/\bcustomer\s+care\b/i.test(saved)) return "";
  while (words.length > 1 && LEADING_NOTE.test(words[0])) words = words.slice(1);

  const key = (w: string) => w.toLowerCase();
  const companyAt = words.findIndex((w) => COMPANY.test(w));
  if (companyAt !== -1 && companyAt <= 1) {
    // A business, unless a person's name is saved with it:
    // "Iceberg International Ltd Cyprian Omoro" -> "Cyprian".
    return words.slice(companyAt + 1).find((w) => isNameCandidate(w) && GIVEN_NAMES.has(key(w))) ?? "";
  }

  const first = words[0];
  // "Debra's Teacher" describes someone by their relation to another person.
  if (/['’]s$/i.test(first)) return "";
  if (TITLE.test(first)) {
    const next = words[1];
    if (!next || !isNameCandidate(next) || COMPANY.test(next)) return "";
    const title = first.replace(/\.$/, "");
    return `${/^(past|pst)$/i.test(title) ? "Pastor" : title} ${next}`;
  }

  // Pick a person's name, wherever it sits: "Isuzu Wamale Thomas" -> "Thomas",
  // "Maina Isuzu Dealer Oloitoktok" -> "Maina", "Isuzu Lari Kiambu" -> "" (places only).
  // A known given name wins; otherwise the first word that is not a place or a
  // general term ("Kagwima Macharia" -> "Kagwima", as saved names start with the call name).
  const candidates = words.filter(isNameCandidate);
  const given = candidates.find((w) => GIVEN_NAMES.has(key(w)));
  if (given) return given;
  const other = candidates.find((w) => SURNAMES.has(key(w)) || (!PLACES.has(key(w)) && !LEADING_NOTE.test(w)));
  if (!other) return "";
  // With a company word further on ("Agro Irrigation ... Limited"), an unknown word
  // is only trusted as a name when it comes first: "Wafula Millenial Agencies".
  if (companyAt !== -1 && other !== words[0] && !SURNAMES.has(key(other))) return "";
  return other;
}

/** A word that could be a name: letters only (hyphen or apostrophe allowed), 3+ long. */
function isNameCandidate(word: string): boolean {
  if (!/^\p{L}[\p{L}'’-]*$/u.test(word) || word.length < 3) return false;
  if (/['’]s$/i.test(word)) return false;
  const k = word.toLowerCase();
  return !COMPANY.test(word) && !OFFICE_LEAD.test(word) && !(TERMS.has(k) && !GIVEN_NAMES.has(k) && !SURNAMES.has(k));
}

export function displayName(client: Nameable): string {
  const chosen = client.preferred_name?.trim();
  return (chosen || suggestCallName(client.name ?? "")).replace(/\s+/g, " ");
}

function firstNameOf(full: string): string {
  const words = full.split(" ").filter(Boolean);
  if (words.length > 1 && TITLE.test(words[0])) return `${words[0]} ${words[1]}`;
  return words[0] ?? "";
}

export function renderMessage(template: string, client: Nameable): string {
  const full = displayName(client) || NAME_FALLBACK;
  const firstName = firstNameOf(full) || NAME_FALLBACK;
  return template
    .replace(/\{\s*first[_ ]?name\s*\}/gi, firstName)
    .replace(/\{\s*name\s*\}/gi, full);
}

/** Placeholders other than {name} / {first_name}: likely typos the owner should fix. */
export function unknownPlaceholders(template: string): string[] {
  const found = template.match(/\{[^{}]*\}/g) ?? [];
  return [...new Set(found.filter((p) => !/^\{\s*(first[_ ]?name|name)\s*\}$/i.test(p)))];
}

import { adminGuard, fail, ok, readJson } from "@/lib/admin-api";
import { readContactsCsv } from "@/lib/csv";
import { suggestCallName } from "@/lib/personalise";

const CHUNK = 400;

/**
 * Imports contacts from CSV text. Numbers already in the list are never
 * overwritten: their saved name, preferred name and opt-out status are kept.
 * A saved name is only filled in if it was blank, and new tags are added.
 */
export async function POST(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const body = await readJson(request, 2 * 1024 * 1024);
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) return fail("bad_request", "That file looks empty, or is too large (limit 2 MB).");

  const extraTags =
    typeof body?.tag === "string" && body.tag.trim() ? [body.tag.trim().slice(0, 40)] : [];
  const parsed = readContactsCsv(csv, 10000);
  if (parsed.contacts.length === 0) {
    return fail(
      "validation",
      "No usable contacts found. The file needs a column with phone numbers (for example 'Phone' or 'Phone 1 - Value') and ideally a 'Name' column.",
      422,
    );
  }

  // Which numbers do we already have?
  const existing = new Map<string, { id: string; name: string; tags: string[] }>();
  const phones = parsed.contacts.map((c) => c.phone);
  for (let i = 0; i < phones.length; i += CHUNK) {
    const { data, error } = await guard.db
      .from("clients")
      .select("id, phone, name, tags")
      .in("phone", phones.slice(i, i + CHUNK));
    if (error) {
      console.error("[admin/import] lookup failed:", error.message);
      return fail("db_error", "Couldn't read your client list. Has supabase/messaging.sql been run?", 500);
    }
    for (const row of data ?? []) existing.set(row.phone, { id: row.id, name: row.name, tags: row.tags ?? [] });
  }

  const fresh: Array<{ name: string; preferred_name: string | null; phone: string; tags: string[] }> = [];
  let updated = 0;
  for (const contact of parsed.contacts) {
    const tags = [...new Set([...contact.tags, ...extraTags])].slice(0, 20);
    const have = existing.get(contact.phone);
    if (!have) {
      // Suggest a clean "Call them" name when the saved name carries notes ("Client Caroline Kamutu" -> "Caroline").
      const callName = suggestCallName(contact.name);
      fresh.push({
        name: contact.name.slice(0, 120),
        preferred_name: callName && callName !== contact.name ? callName.slice(0, 120) : null,
        phone: contact.phone,
        tags,
      });
      continue;
    }
    const mergedTags = [...new Set([...have.tags, ...tags])].slice(0, 20);
    const patch: { name?: string; tags?: string[] } = {};
    if (!have.name && contact.name) patch.name = contact.name.slice(0, 120);
    if (mergedTags.length !== have.tags.length) patch.tags = mergedTags;
    if (Object.keys(patch).length > 0) {
      const { error } = await guard.db.from("clients").update(patch).eq("id", have.id);
      if (!error) updated++;
    }
  }

  let added = 0;
  for (let i = 0; i < fresh.length; i += CHUNK) {
    const slice = fresh.slice(i, i + CHUNK);
    const { error } = await guard.db.from("clients").insert(slice);
    if (error) {
      console.error("[admin/import] insert failed:", error.message);
      return fail("db_error", `Added ${added} clients, then something went wrong. Run the import again to finish; numbers already added are skipped.`, 500);
    }
    added += slice.length;
  }

  return ok({
    added,
    alreadyInList: parsed.contacts.length - fresh.length,
    updated,
    duplicatesInFile: parsed.duplicatesInFile,
    skipped: parsed.skipped.slice(0, 50),
    skippedCount: parsed.skipped.length,
  });
}

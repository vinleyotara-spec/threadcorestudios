import { adminGuard, fail, ok, readJson, str, tagList } from "@/lib/admin-api";
import { normalisePhone } from "@/lib/phone";

const PAGE = 1000;
const MAX_CLIENTS = 10000;

/** All clients (read in pages because the database caps each request at 1000 rows). */
export async function GET(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const clients: unknown[] = [];
  for (let from = 0; from < MAX_CLIENTS; from += PAGE) {
    const { data, error } = await guard.db
      .from("clients")
      .select("id, name, preferred_name, phone, tags, notes, opted_out, created_at")
      .order("name", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) {
      console.error("[admin/clients] list failed:", error.message);
      return fail("db_error", "Couldn't load your clients. Has supabase/messaging.sql been run?", 500);
    }
    clients.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return ok({ clients });
}

/** Add one client. */
export async function POST(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const body = await readJson(request, 8 * 1024);
  if (!body) return fail("bad_request", "That request couldn't be read.");

  const phone = normalisePhone(str(body.phone, 30));
  if (!phone) {
    return fail("validation", "That phone number doesn't look right. Use a format like 0712 345 678.", 422);
  }
  const name = str(body.name, 120);
  const preferred = str(body.preferred_name, 120);

  const { data, error } = await guard.db
    .from("clients")
    .insert({ name, preferred_name: preferred || null, phone, tags: tagList(body.tags) })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return fail("duplicate", "That number is already in your list.", 409);
    console.error("[admin/clients] insert failed:", error.message);
    return fail("db_error", "Couldn't save that client.", 500);
  }
  return ok({ id: data.id });
}

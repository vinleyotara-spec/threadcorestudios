import { adminGuard, fail, ok, readJson, str } from "@/lib/admin-api";
import { unknownPlaceholders } from "@/lib/personalise";

/** Saved offer texts. */
export async function GET(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const { data, error } = await guard.db
    .from("message_templates")
    .select("id, title, body, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("[admin/templates] list failed:", error.message);
    return fail("db_error", "Couldn't load saved messages. Has supabase/messaging.sql been run?", 500);
  }
  return ok({ templates: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const body = await readJson(request, 8 * 1024);
  const title = str(body?.title, 80);
  const text = str(body?.body, 1000);
  if (!title) return fail("validation", "Give the message a short title.", 422);
  if (text.length < 5) return fail("validation", "Write the message first.", 422);
  const bad = unknownPlaceholders(text);
  if (bad.length > 0) return fail("validation", `These look like typos: ${bad.join(" ")}.`, 422);

  const { data, error } = await guard.db
    .from("message_templates")
    .insert({ title, body: text })
    .select("id")
    .single();
  if (error) {
    console.error("[admin/templates] insert failed:", error.message);
    return fail("db_error", "Couldn't save the message.", 500);
  }
  return ok({ id: data.id });
}

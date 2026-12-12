import { adminGuard, fail, isUuid, ok, readJson } from "@/lib/admin-api";
import { ARTWORK_BUCKET } from "@/lib/supabase";

const QUOTE_STATUSES = ["new", "contacted", "quoted", "won", "lost", "closed"];
const MESSAGE_STATUSES = ["new", "replied", "closed"];

/** Change the status of a quote request ({ kind: "quote" }) or contact message ({ kind: "message" }). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/enquiries/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown enquiry.", 404);

  const body = await readJson(request, 1024);
  const kind = body?.kind === "message" ? "message" : body?.kind === "quote" ? "quote" : null;
  const status = typeof body?.status === "string" ? body.status : "";
  if (!kind) return fail("bad_request", "That request couldn't be read.");
  if (!(kind === "quote" ? QUOTE_STATUSES : MESSAGE_STATUSES).includes(status)) {
    return fail("validation", "That status isn't allowed.", 422);
  }

  const { error } = await guard.db
    .from(kind === "quote" ? "enquiries" : "contact_messages")
    .update({ status })
    .eq("id", id);
  if (error) {
    console.error("[admin/enquiries] update failed:", error.message);
    return fail("db_error", "Couldn't save the status.", 500);
  }
  return ok();
}

/** A short-lived link to the artwork a client uploaded with a quote request. */
export async function GET(request: Request, ctx: RouteContext<"/api/admin/enquiries/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown enquiry.", 404);

  const { data: row } = await guard.db.from("enquiries").select("artwork_url").eq("id", id).maybeSingle();
  if (!row?.artwork_url) return fail("not_found", "No artwork was uploaded with this request.", 404);

  const { data, error } = await guard.db.storage.from(ARTWORK_BUCKET).createSignedUrl(row.artwork_url, 60 * 10);
  if (error || !data?.signedUrl) return fail("db_error", "Couldn't open the artwork.", 500);
  return ok({ url: data.signedUrl });
}

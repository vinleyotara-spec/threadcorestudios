import { adminGuard, fail, isUuid, ok, readJson, str, tagList } from "@/lib/admin-api";
import { normalisePhone } from "@/lib/phone";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/clients/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown client.", 404);
  const body = await readJson(request, 8 * 1024);
  if (!body) return fail("bad_request", "That request couldn't be read.");

  const patch: Record<string, unknown> = {};
  if ("name" in body) patch.name = str(body.name, 120);
  if ("preferred_name" in body) patch.preferred_name = str(body.preferred_name, 120) || null;
  if ("notes" in body) patch.notes = str(body.notes, 1000) || null;
  if ("tags" in body) patch.tags = tagList(body.tags);
  if ("phone" in body) {
    const phone = normalisePhone(str(body.phone, 30));
    if (!phone) return fail("validation", "That phone number doesn't look right.", 422);
    patch.phone = phone;
  }
  if ("opted_out" in body) {
    patch.opted_out = body.opted_out === true;
    patch.opted_out_at = body.opted_out === true ? new Date().toISOString() : null;
  }
  if (Object.keys(patch).length === 0) return fail("bad_request", "Nothing to change.");

  const { error } = await guard.db.from("clients").update(patch).eq("id", id);
  if (error) {
    if (error.code === "23505") return fail("duplicate", "Another client already has that number.", 409);
    console.error("[admin/clients] update failed:", error.message);
    return fail("db_error", "Couldn't save the change.", 500);
  }
  return ok();
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/clients/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown client.", 404);
  const { error } = await guard.db.from("clients").delete().eq("id", id);
  if (error) {
    console.error("[admin/clients] delete failed:", error.message);
    return fail("db_error", "Couldn't delete that client.", 500);
  }
  return ok();
}

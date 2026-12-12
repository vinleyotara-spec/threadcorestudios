import { adminGuard, fail, isUuid, ok, readJson, str } from "@/lib/admin-api";
import { unknownPlaceholders } from "@/lib/personalise";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/templates/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown message.", 404);

  const body = await readJson(request, 8 * 1024);
  const title = str(body?.title, 80);
  const text = str(body?.body, 1000);
  if (!title || text.length < 5) return fail("validation", "A title and a message are both needed.", 422);
  const bad = unknownPlaceholders(text);
  if (bad.length > 0) return fail("validation", `These look like typos: ${bad.join(" ")}.`, 422);

  const { error } = await guard.db.from("message_templates").update({ title, body: text }).eq("id", id);
  if (error) return fail("db_error", "Couldn't save the change.", 500);
  return ok();
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/templates/[id]">) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("bad_request", "Unknown message.", 404);
  const { error } = await guard.db.from("message_templates").delete().eq("id", id);
  if (error) return fail("db_error", "Couldn't delete that message.", 500);
  return ok();
}

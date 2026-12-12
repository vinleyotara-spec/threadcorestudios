import { isAdminRequest } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/admin-api";
import { isSmsConfigured } from "@/lib/sms";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isWhatsAppConfigured } from "@/lib/whatsapp-api";

/** Which parts of the messaging system are switched on. Never returns any keys. */
export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) return fail("unauthorized", "Please sign in again.", 401);
  return ok({
    database: isSupabaseConfigured(),
    sms: isSmsConfigured(),
    smsSandbox: process.env.AT_USERNAME === "sandbox",
    smsSenderId: process.env.AT_SENDER_ID || null,
    whatsapp: isWhatsAppConfigured(),
    // Optional text of your approved template, only used to show a preview, e.g. "Hi {{1}}, {{2}} Reply STOP to opt out."
    whatsappTemplatePreview: process.env.WHATSAPP_TEMPLATE_PREVIEW || null,
  });
}

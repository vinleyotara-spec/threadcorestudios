import { adminGuard, fail, ok } from "@/lib/admin-api";

/**
 * Everything that came in through the website: quote requests and contact
 * messages, newest first (the latest 300 of each).
 */
export async function GET(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const [quotes, messages] = await Promise.all([
    guard.db
      .from("enquiries")
      .select(
        "id, full_name, phone, email, customer_type, service_category, product, quantity, customisation_method, description, delivery_date, artwork_url, status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(300),
    guard.db
      .from("contact_messages")
      .select("id, full_name, email, phone, message, status, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  if (quotes.error || messages.error) {
    console.error("[admin/enquiries] list failed:", quotes.error?.message ?? messages.error?.message);
    return fail("db_error", "Couldn't load enquiries. Has supabase/schema.sql been run?", 500);
  }
  return ok({ quotes: quotes.data ?? [], messages: messages.data ?? [] });
}

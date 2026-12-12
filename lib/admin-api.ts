import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdminRequest } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export function fail(error: string, message: string, status = 400, headers?: HeadersInit) {
  return NextResponse.json({ ok: false, error, message }, { status, headers });
}

export function ok<T extends Record<string, unknown>>(body: T = {} as T) {
  return NextResponse.json({ ok: true, ...body });
}

type Guard = { db: SupabaseClient; response?: undefined } | { db?: undefined; response: NextResponse };

/** Every admin route starts here: checks the session and gets the database. */
export async function adminGuard(request: Request): Promise<Guard> {
  if (!(await isAdminRequest(request))) {
    return { response: fail("unauthorized", "Please sign in again.", 401) };
  }
  const db = getSupabaseAdmin();
  if (!db) {
    return {
      response: fail(
        "not_configured",
        "The database isn't connected yet (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).",
        503,
      ),
    };
  }
  return { db };
}

/** Reads a JSON body, refusing anything larger than maxBytes. */
export async function readJson(
  request: Request,
  maxBytes = 64 * 1024,
): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return null;
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    const body = JSON.parse(text);
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function tagList(value: unknown): string[] {
  const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return [
    ...new Set(
      items
        .map((t) => (typeof t === "string" ? t.trim().slice(0, 40) : ""))
        .filter(Boolean),
    ),
  ].slice(0, 20);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  adminConfigured,
  createSessionToken,
  passwordMatches,
} from "@/lib/admin-auth";
import { fail, readJson } from "@/lib/admin-api";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return fail(
      "not_configured",
      "The admin area isn't switched on yet. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (24+ characters) in Vercel.",
      503,
    );
  }

  const limit = rateLimit(`admin-login:${clientIp(request)}`, 8, 15 * 60 * 1000);
  if (!limit.ok) {
    return fail("rate_limited", "Too many attempts. Please wait a few minutes.", 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const body = await readJson(request, 2048);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!password || !(await passwordMatches(password))) {
    return fail("invalid", "That password isn't right.", 401);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

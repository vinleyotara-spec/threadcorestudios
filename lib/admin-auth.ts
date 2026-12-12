/**
 * Single-owner admin login.
 *
 * The owner signs in with ADMIN_PASSWORD. The server then sets a signed,
 * HttpOnly cookie that lasts 30 days on that device. The cookie holds only an expiry
 * time and an HMAC signature made with ADMIN_SESSION_SECRET, so it can't be
 * forged or extended without the secret. Uses Web Crypto so it runs in both the
 * proxy and route handlers.
 *
 * If either variable is missing, the admin area stays locked.
 */

export const SESSION_COOKIE = "tc_admin";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const encoder = new TextEncoder();

function secret(): string {
  return process.env.ADMIN_SESSION_SECRET ?? "";
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD) && secret().length >= 24;
}

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
}

/** Compares two strings in time that doesn't depend on where they differ. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function passwordMatches(input: string): Promise<boolean> {
  if (!adminConfigured()) return false;
  // Compare signatures of both values so lengths always match.
  const [given, expected] = await Promise.all([
    sign(`pw:${input}`),
    sign(`pw:${process.env.ADMIN_PASSWORD}`),
  ]);
  return safeEqual(given, expected);
}

export async function createSessionToken(): Promise<string> {
  const expires = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  return `${expires}.${await sign(`session:${expires}`)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token || !adminConfigured()) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const expires = Number(token.slice(0, dot));
  if (!Number.isFinite(expires) || expires < Date.now()) return false;
  return safeEqual(token.slice(dot + 1), await sign(`session:${expires}`));
}

function cookieFromHeader(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

/** True when the request carries a valid admin session cookie. */
export async function isAdminRequest(request: Request): Promise<boolean> {
  return verifySessionToken(cookieFromHeader(request.headers.get("cookie"), SESSION_COOKIE));
}

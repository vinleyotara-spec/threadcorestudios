/** Small fetch helper for the admin screens. Sends the user to the login page if the session has ended. */

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

export async function adminFetch<T extends object = Record<string, never>>(
  path: string,
  options: { method?: string; json?: unknown } = {},
): Promise<Result<T>> {
  try {
    const res = await fetch(path, {
      method: options.method ?? (options.json !== undefined ? "POST" : "GET"),
      headers: { "Content-Type": "application/json" },
      body: options.json !== undefined ? JSON.stringify(options.json) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
    if (res.status === 401 && !path.endsWith("/login")) {
      window.location.href = "/admin/login";
      return { ok: false, message: "Please sign in again." };
    }
    const data = (await res.json().catch(() => null)) as (T & { ok?: boolean; message?: string }) | null;
    if (!res.ok || !data || data.ok === false) {
      return { ok: false, message: data?.message ?? "Something went wrong. Please try again." };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, message: "Couldn't reach the server. Check your internet connection and try again." };
  }
}

export interface SendProgress {
  sent: number;
  failed: number;
  remaining: number;
}

/**
 * Sends a queued campaign a few messages at a time until none remain, the
 * owner presses stop, or something goes wrong. Safe to call again later to
 * continue: already-sent messages are never sent twice.
 */
export async function runCampaign(
  id: string,
  onProgress: (progress: SendProgress) => void,
  shouldStop: () => boolean,
): Promise<{ finished: boolean; error?: string; progress: SendProgress }> {
  const progress: SendProgress = { sent: 0, failed: 0, remaining: Number.POSITIVE_INFINITY };
  let hiccups = 0;
  while (!shouldStop()) {
    const res = await adminFetch<{ sent: number; failed: number; remaining: number }>(
      `/api/admin/campaigns/${id}/send`,
      { method: "POST", json: {} },
    );
    if (!res.ok) {
      // One retry for a network blip; the claim step prevents any double sending.
      if (++hiccups > 2) return { finished: false, error: res.message, progress };
      await new Promise((r) => setTimeout(r, 1500));
      continue;
    }
    hiccups = 0;
    progress.sent += res.data.sent;
    progress.failed += res.data.failed;
    progress.remaining = res.data.remaining;
    onProgress({ ...progress });
    if (res.data.remaining === 0) return { finished: true, progress };
  }
  return { finished: false, progress };
}

"use client";

import { useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Notice, inputCls, labelCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";

export function LoginForm() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await adminFetch("/api/admin/login", { json: { password } });
    if (res.ok) {
      window.location.href = "/admin";
      return;
    }
    setError(res.message);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="password" className={labelCls}>
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputCls}
        />
      </div>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <button type="submit" disabled={busy || !password} className={buttonStyles("dark", "md", "w-full")}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

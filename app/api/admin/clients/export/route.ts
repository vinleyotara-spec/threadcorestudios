import { adminGuard, fail } from "@/lib/admin-api";

const PAGE = 1000;

function cell(value: unknown): string {
  let text = Array.isArray(value) ? value.join(" ::: ") : String(value ?? "");
  // Stop spreadsheet apps from treating a cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Downloads the whole client list as a CSV file (a backup, or to open in Excel). */
export async function GET(request: Request) {
  const guard = await adminGuard(request);
  if (guard.response) return guard.response;

  const rows: Array<Record<string, unknown>> = [];
  for (let from = 0; from < 10000; from += PAGE) {
    const { data, error } = await guard.db
      .from("clients")
      .select("name, preferred_name, phone, tags, notes, opted_out, created_at")
      .order("name", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) return fail("db_error", "Couldn't read your clients.", 500);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }

  const header = ["Name", "Call them", "Phone", "Groups", "Notes", "Opted out", "Added"];
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [r.name, r.preferred_name, `+${r.phone}`, r.tags, r.notes, r.opted_out ? "yes" : "no", String(r.created_at).slice(0, 10)]
        .map(cell)
        .join(","),
    ),
  ];
  const date = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="threadcore-clients-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

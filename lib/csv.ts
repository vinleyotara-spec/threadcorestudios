/**
 * CSV reading for contact imports. Understands Google Contacts exports, Outlook
 * exports and plain "name,phone" files.
 */

import { normalisePhone } from "@/lib/phone";

/** Splits CSV text into rows, handling quotes, escaped quotes and a leading BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export interface ImportedContact {
  name: string;
  phone: string; // digits only, international format
  tags: string[];
}

export interface ImportResult {
  contacts: ImportedContact[];
  skipped: Array<{ row: number; reason: string; value: string }>;
  duplicatesInFile: number;
}

const NAME_HEADERS = ["name", "full name", "display name", "contact name"];
const PHONE_HEADER = /^(phone|mobile|cell|telephone|tel|whatsapp|number|phone number|phone \d+ - value|mobile phone|primary phone)$/i;

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

/** Google Contacts joins several values in one cell with " ::: ". */
function firstValue(value: string): string {
  return clean(value.split(":::")[0]);
}

function findColumn(headers: string[], wanted: string[]): number {
  return headers.findIndex((h) => wanted.includes(h));
}

/**
 * Reads exported contacts. Needs a header row naming a phone column; the
 * name comes from a "Name" column or from first/middle/last name columns.
 * Without recognisable headers, two columns are read as name then phone.
 */
export function readContactsCsv(text: string, maxRows = 5000): ImportResult {
  const rows = parseCsv(text);
  const result: ImportResult = { contacts: [], skipped: [], duplicatesInFile: 0 };
  if (rows.length === 0) return result;

  const headers = rows[0].map((h) => clean(h).toLowerCase());
  let phoneCols = headers.map((h, i) => (PHONE_HEADER.test(h) ? i : -1)).filter((i) => i >= 0);
  let dataRows = rows.slice(1);
  let nameCol = findColumn(headers, NAME_HEADERS);
  const first = findColumn(headers, ["first name", "given name"]);
  const middle = findColumn(headers, ["middle name", "additional name"]);
  const last = findColumn(headers, ["last name", "family name", "surname"]);
  const tagCol = findColumn(headers, ["labels", "tags", "group", "groups", "categories"]);

  if (phoneCols.length === 0) {
    // No recognisable header: treat as name,phone with no header row.
    if (rows[0].length >= 2 && normalisePhone(rows[0][1] ?? "") !== null) dataRows = rows;
    else if (rows[0].length >= 2 && normalisePhone(rows[1]?.[1] ?? "") !== null) dataRows = rows.slice(1);
    else return result;
    nameCol = 0;
    phoneCols = [1];
  }

  const seen = new Set<string>();
  dataRows.slice(0, maxRows).forEach((cells, index) => {
    const rowNumber = index + 2;
    const name =
      nameCol >= 0 && clean(cells[nameCol])
        ? clean(cells[nameCol])
        : [first, middle, last]
            .filter((c) => c >= 0)
            .map((c) => clean(cells[c]))
            .filter(Boolean)
            .join(" ");

    let phone: string | null = null;
    let rawPhone = "";
    for (const col of phoneCols) {
      rawPhone = firstValue(cells[col] ?? "");
      phone = normalisePhone(rawPhone);
      if (phone) break;
    }
    if (!phone) {
      result.skipped.push({
        row: rowNumber,
        reason: rawPhone ? "Not a valid phone number" : "No phone number",
        value: name || rawPhone,
      });
      return;
    }
    if (seen.has(phone)) {
      result.duplicatesInFile++;
      return;
    }
    seen.add(phone);

    const tags =
      tagCol >= 0
        ? clean(cells[tagCol])
            .split(":::")
            .map((t) => t.replace(/^\*\s*/, "").trim())
            .filter((t) => t && t.toLowerCase() !== "mycontacts")
        : [];
    result.contacts.push({ name, phone, tags });
  });
  return result;
}

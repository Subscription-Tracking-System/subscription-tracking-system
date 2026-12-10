import type { Subscription } from "../api/types";
import { buildXlsx, type XlsxCell } from "./xlsx";

/**
 * CSV export of the subscription list (UI refresh, item 8). Values are written as the API returned
 * them; the price is only formatted for the reader's spreadsheet (decimal separator), never converted
 * or summed. Excel in Turkish uses ";" between columns and "," for decimals, so both follow the locale.
 */
export function separatorFor(locale: string) {
  // Where the decimal separator is a comma (tr, de, fr…) Excel's list separator is ";".
  if (locale.toLowerCase().startsWith("tr")) return ";";
  try {
    const dec = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === "decimal")?.value;
    return dec === "," ? ";" : ",";
  } catch {
    return ",";
  }
}

/**
 * The locale of the computer that will open the file. Excel splits a CSV with the separators of the
 * computer's region, not of the app's language: an English app on a Turkish computer must still write
 * ";" and decimal commas (team report: "every comma-separated part should be its own column"). The
 * browser does not expose the region itself, so its languages and time zone are used: Turkish if any
 * browser language is Turkish or the clock is set to Istanbul, otherwise the first browser language.
 */
export function readerLocale(): string {
  const langs = [...(typeof navigator !== "undefined" ? navigator.languages ?? [] : []), typeof navigator !== "undefined" ? navigator.language : ""].filter(Boolean);
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { /* unknown */ }
  if (langs.some((l) => /^tr\b/i.test(l)) || tz === "Europe/Istanbul") return "tr-TR";
  return langs[0] ?? "en-US";
}

/** Quotes a cell and blocks spreadsheet formulas in user text (CSV injection, OWASP). */
export function cell(value: string, sep: string) {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /["\r\n]/.test(v) || v.includes(sep) || v !== value ? `"${v.replace(/"/g, '""')}"` : v;
}

export interface CsvLabels { header: string[]; category: (s: Subscription) => string; cycle: (s: Subscription) => string; status: (s: Subscription) => string }

export function subscriptionsCsv(subs: Subscription[], locale: string, labels: CsvLabels) {
  const sep = separatorFor(locale);
  const num = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  const rows = subs.map((s) => [
    s.name,
    labels.category(s),
    num.format(s.price),
    s.currency,
    labels.cycle(s),
    s.renewalDate.slice(0, 10),
    labels.status(s),
    s.trialEndsAt ? s.trialEndsAt.slice(0, 10) : "",
  ]);
  // BOM so Excel reads UTF-8 (Turkish letters, ₺ in names).
  return "﻿" + [labels.header, ...rows].map((r) => r.map((c) => cell(c, sep)).join(sep)).join("\r\n") + "\r\n";
}

/**
 * The same rows as an Excel file: real cells, so it opens the same way whatever the language of the app
 * or of the computer (a CSV depends on the reader's separators). Prices are numbers, dates are dates.
 */
export function subscriptionsXlsx(subs: Subscription[], labels: CsvLabels, sheetName: string): Uint8Array {
  const rows: XlsxCell[][] = subs.map((s) => [
    { text: s.name },
    { text: labels.category(s) },
    { number: s.price, format: "money" },
    { text: s.currency },
    { text: labels.cycle(s) },
    { date: s.renewalDate.slice(0, 10) },
    { text: labels.status(s) },
    s.trialEndsAt ? { date: s.trialEndsAt.slice(0, 10) } : null,
  ]);
  return buildXlsx(sheetName, labels.header, rows);
}

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function downloadText(text: string | Uint8Array, filename: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

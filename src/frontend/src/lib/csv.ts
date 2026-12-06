import type { Subscription } from "../api/types";

/**
 * CSV export of the subscription list (UI refresh, item 8). Values are written as the API returned
 * them; the price is only formatted for the reader's spreadsheet (decimal separator), never converted
 * or summed. Excel in Turkish uses ";" between columns and "," for decimals, so both follow the locale.
 */
export function separatorFor(locale: string) {
  return locale.toLowerCase().startsWith("tr") ? ";" : ",";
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

export function downloadText(text: string, filename: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

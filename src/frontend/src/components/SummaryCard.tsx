import { useRef } from "react";
import type { AppData } from "../hooks";
import { useI18n } from "../i18n";
import { formatMoney } from "../lib/money";
import { useDialog } from "./useDialog";

export interface SummaryFacts {
  year: number;
  yearly: number | undefined;
  monthly: number;
  active: number;
  topCategory: { category: string; share: number } | null;
  biggest: { name: string; amount: number } | null;
  payments: number;
}

/**
 * Facts for the yearly card, all taken from API values: the summary totals (GET /dashboard/summary),
 * the category totals and the forecast payments (GET /dashboard/forecast). The UI only picks the largest
 * value and counts items; it adds nothing up (Sprint 2 rule: totals come from the API).
 */
export function summaryFacts(data: AppData, year = new Date().getFullYear()): SummaryFacts {
  const cats = data.summary.byCategory ?? [];
  const catTotal = cats.reduce((s, c) => s + c.monthlyTotal, 0); // same share as the category donut
  const top = cats.reduce<(typeof cats)[number] | null>((m, c) => (m === null || c.monthlyTotal > m.monthlyTotal ? c : m), null);
  const pays = data.forecast.months.flatMap((m) => m.payments);
  const big = pays.reduce<(typeof pays)[number] | null>((m, p) => (m === null || p.amount > m.amount ? p : m), null);
  return {
    year,
    yearly: data.summary.totalYearlyExpense,
    monthly: data.summary.totalMonthlyExpense,
    active: data.summary.activeSubscriptionsCount,
    topCategory: top && catTotal > 0 ? { category: top.category, share: Math.round((top.monthlyTotal / catTotal) * 100) } : null,
    biggest: big ? { name: big.name, amount: big.amount } : null,
    payments: pays.length,
  };
}

/** Draws the card on a 1080×1350 canvas (portrait, fits social media) and downloads it as PNG. */
function downloadPng(lines: { title: string; big: string; bigLabel: string; rows: [string, string][]; foot: string; file: string }) {
  const W = 1080, H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#6D55F2"); g.addColorStop(0.55, "#4C32C9"); g.addColorStop(1, "#1B1A3B");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.beginPath(); ctx.arc(W - 120, 140, 260, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(80, H - 120, 200, 0, Math.PI * 2); ctx.fill();
  const font = (w: number, s: number) => `${w} ${s}px Inter, "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = "#fff";
  ctx.font = font(700, 40); ctx.fillText(lines.title, 80, 170);
  ctx.font = font(800, 128); ctx.fillText(lines.big, 80, 360);
  ctx.font = font(600, 36); ctx.globalAlpha = .9; ctx.fillText(lines.bigLabel, 80, 420); ctx.globalAlpha = 1;
  let y = 560;
  for (const [k, v] of lines.rows) {
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(80, y - 70, W - 160, 120);
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = font(600, 30); ctx.fillText(k, 112, y - 16);
    ctx.fillStyle = "#fff"; ctx.font = font(800, 44); ctx.fillText(v, 112, y + 32);
    y += 150;
  }
  ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = font(500, 26); ctx.fillText(lines.foot, 80, H - 70);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = lines.file;
  a.click();
  return true;
}

/** UI refresh, item 12: "your year in subscriptions" card with a PNG download made in the browser. */
export function SummaryCard({ data, onClose }: { data: AppData; onClose: () => void }) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const f = summaryFacts(data);
  const money = (n: number) => formatMoney(n, locale, data.summary.baseCurrency);
  const rows: [string, string][] = [
    [t("wrapped.monthly"), money(f.monthly)],
    [t("wrapped.active"), String(f.active)],
    ...(f.topCategory ? [[t("wrapped.topCategory"), `${t(`category.${f.topCategory.category}` as "category.OTHER")} · ${new Intl.NumberFormat(locale, { style: "percent" }).format(f.topCategory.share / 100)}`] as [string, string]] : []),
    ...(f.biggest ? [[t("wrapped.biggest"), `${f.biggest.name} · ${money(f.biggest.amount)}`] as [string, string]] : []),
    [t("wrapped.payments"), String(f.payments)],
  ];
  const big = f.yearly !== undefined ? money(f.yearly) : money(f.monthly);
  return (
    <div className="overlay">
      <div className="modal summary-modal" role="dialog" aria-modal="true" aria-labelledby="wr-title" ref={ref}>
        <div className="wrapped" data-testid="wrapped">
          <p className="wr-kicker">{t("wrapped.kicker", { year: f.year })}</p>
          <h2 id="wr-title" className="wr-big">{big}</h2>
          <p className="wr-label">{t(f.yearly !== undefined ? "wrapped.yearlyLabel" : "wrapped.monthlyLabel")}</p>
          <dl className="wr-rows">
            {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="wr-foot">{t("wrapped.foot")}</p>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{t("action.close")}</button>
          <button type="button" className="btn primary" onClick={() => downloadPng({
            title: t("wrapped.kicker", { year: f.year }), big, bigLabel: t(f.yearly !== undefined ? "wrapped.yearlyLabel" : "wrapped.monthlyLabel"),
            rows, foot: t("wrapped.foot"), file: `subscriptions-${f.year}.png`,
          })}>{t("wrapped.download")}</button>
        </div>
      </div>
    </div>
  );
}

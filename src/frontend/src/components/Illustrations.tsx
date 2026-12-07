/**
 * Our own decorative drawings for empty states (no external images, no brand artwork).
 * Always aria-hidden: the text next to them carries the meaning.
 */
const common = { "aria-hidden": true, focusable: false, xmlns: "http://www.w3.org/2000/svg" } as const;

/** Empty subscription list: stacked glass cards with a plus. */
export function EmptyListArt() {
  return (
    <svg {...common} className="ill" width="168" height="112" viewBox="0 0 168 112">
      <defs>
        <linearGradient id="ill-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--primary-500)" /><stop offset="1" stopColor="#38BDF8" /></linearGradient>
      </defs>
      <rect x="38" y="14" width="96" height="62" rx="14" className="ill-glass" transform="rotate(-8 86 45)" />
      <rect x="30" y="26" width="108" height="66" rx="16" className="ill-glass strong" />
      <rect x="44" y="42" width="28" height="28" rx="9" fill="url(#ill-a)" opacity=".9" />
      <rect x="80" y="46" width="44" height="7" rx="3.5" className="ill-line" />
      <rect x="80" y="59" width="30" height="7" rx="3.5" className="ill-line soft" />
      <circle cx="136" cy="88" r="16" fill="url(#ill-a)" />
      <path d="M136 81v14M129 88h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Nothing due this month: a calendar page with a soft check. */
export function EmptyCalendarArt() {
  return (
    <svg {...common} className="ill" width="132" height="96" viewBox="0 0 132 96">
      <rect x="28" y="12" width="76" height="72" rx="14" className="ill-glass strong" />
      <rect x="28" y="12" width="76" height="20" rx="14" className="ill-band" />
      <path d="M46 8v10M86 8v10" className="ill-stroke" strokeWidth="4" strokeLinecap="round" />
      <circle cx="66" cy="58" r="15" className="ill-ok" />
      <path d="m59 58 5 5 9-10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** No savings ideas: a small shield with a leaf. */
export function NoInsightsArt() {
  return (
    <svg {...common} className="ill" width="96" height="80" viewBox="0 0 96 80">
      <path d="M48 8 72 17v19c0 16-10 27-24 33C34 63 24 52 24 36V17Z" className="ill-glass strong" />
      <path d="M38 44c0-10 8-17 20-18-1 12-8 20-18 20" className="ill-ok" />
      <path d="M38 50c4-6 9-10 15-13" className="ill-stroke" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

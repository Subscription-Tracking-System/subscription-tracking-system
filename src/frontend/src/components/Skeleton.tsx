/** Grey outline of the dashboard while the first data loads (UI refresh, item 6). Decorative only:
 *  the "Loading…" status line next to it stays the accessible message. */
export function Skeleton() {
  const block = (cls: string) => <div className={`sk ${cls}`} />;
  return (
    <div className="skeleton" aria-hidden="true" data-testid="skeleton">
      <div className="sk-row sk-3">{block("sk-hero")}{block("sk-card")}{block("sk-card")}</div>
      <div className="sk-row sk-3">{block("sk-stat")}{block("sk-stat")}{block("sk-stat")}</div>
      <div className="sk-row">{block("sk-strip")}</div>
      <div className="sk-row sk-2">{block("sk-chart")}{block("sk-chart")}</div>
    </div>
  );
}

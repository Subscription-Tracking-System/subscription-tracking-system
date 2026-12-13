/**
 * Product mark: a calendar card with a renewal arrow (recurring payments). Original artwork, also
 * used as the favicon (index.html).
 */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
      <path d="M15.5 15.5a3.5 3.5 0 1 1-1-2.45" />
      <path d="M15 11.8v1.6h-1.6" />
    </svg>
  );
}

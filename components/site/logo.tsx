/** A small 茄芷袋. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <path d="M10 13V8.5a6 6 0 0 1 12 0V13" fill="none" stroke="var(--bag-red)" strokeWidth="2.6" strokeLinecap="round" />
      <clipPath id="logo-bag">
        <path d="M3 11.5h26l-2 17a1.5 1.5 0 0 1-1.5 1.3h-19A1.5 1.5 0 0 1 5 28.500z" />
      </clipPath>
      <g clipPath="url(#logo-bag)">
        <path fill="var(--bag-light)" d="M0 10h32v22H0z" />
        <path fill="var(--bag-blue)" d="M0 10h9.300v22H0z" />
        <path fill="var(--bag-green)" d="M11.300 10h9.400v22h-9.400z" />
        <path fill="var(--bag-red)" d="M22.700 10H32v22h-9.300z" />
      </g>
    </svg>
  );
}

// The Offbell mark: Friday's close and Monday's open as two bells, with the Sunday reading in amber in the
// gap between them, on the instrument's screen. The same drawing as src/app/icon.svg, coloured from tokens.
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="var(--color-screen)" />
      <rect x="6" y="8" width="3" height="16" rx="1.5" fill="var(--color-glow)" />
      <rect x="23" y="8" width="3" height="16" rx="1.5" fill="var(--color-glow)" />
      <circle cx="16" cy="13.5" r="4" fill="var(--color-reading)" />
    </svg>
  );
}

/** The mark and the wordmark, as the site's home link reads them. */
export function Logo() {
  return (
    <>
      <Mark className="mark" />
      <span>offbell</span>
    </>
  );
}

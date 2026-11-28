import { BRAND_LETTER } from "@/lib/brand";

/**
 * The product mark: an indigo rounded square with the brand's first letter in white. Inline SVG, drawn with the theme's
 * accent colours. "S" is a drawn curve, matching the app icons; any other letter is set in the app's font.
 */
export function FinnMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="8" fill="var(--accent-bg)" />
      {BRAND_LETTER === "S" ? (
        <path d="M21 11C20 9.2 18.2 8.4 16 8.4C13.2 8.4 11.2 9.9 11.2 12.1C11.2 14.4 13.4 15.2 16 15.9C18.8 16.7 21 17.6 21 20C21 22.2 18.9 23.6 16 23.6C13.6 23.6 11.7 22.6 10.8 20.8" fill="none" stroke="var(--on-accent)" strokeWidth="3.2" strokeLinecap="round" />
      ) : (
        <text x="16" y="23" textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--on-accent)">
          {BRAND_LETTER}
        </text>
      )}
    </svg>
  );
}

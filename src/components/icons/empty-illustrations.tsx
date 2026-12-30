export type EmptyIllustrationKind =
  | "new-household"
  | "no-transactions"
  | "no-loans"
  | "no-gold-pledges"
  | "no-obligations"
  | "no-goals"
  | "no-forecast"
  | "offline"
  | "backup-complete"
  | "loan-closed";

/**
 * Lightweight original geometric botanical SVG illustrations for empty/milestone states.
 * Uses crisp vector geometry — zero grain filters, zero clip-art, zero external requests.
 */
export function EmptyIllustration({
  kind,
  size = 76,
}: {
  kind: EmptyIllustrationKind;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="empty-ill"
    >
      <circle
        cx="44"
        cy="44"
        r="34"
        fill={kind === "no-gold-pledges" ? "var(--gold-soft)" : "var(--green-soft)"}
        fillOpacity="0.55"
      />
      {kind === "new-household" ? (
        <>
          <path d="M24 44L44 26L64 44V62A3 3 0 0 1 61 65H27A3 3 0 0 1 24 62V44Z" fill="var(--surface)" stroke="var(--green)" strokeWidth="2.2" />
          <path d="M38 65V49H50V65" stroke="var(--green)" strokeWidth="2" />
          <circle cx="44" cy="39" r="3" fill="var(--p-illumination)" />
        </>
      ) : kind === "no-transactions" ? (
        <>
          <rect x="25" y="22" width="38" height="44" rx="8" fill="var(--surface)" stroke="var(--green)" strokeWidth="2" />
          <path d="M34 36H54M34 44H50M34 52H44" stroke="var(--green)" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : kind === "no-loans" || kind === "loan-closed" ? (
        <>
          <circle cx="44" cy="44" r="21" fill="var(--surface)" stroke="var(--green)" strokeWidth="2.2" strokeDasharray={kind === "loan-closed" ? undefined : "6 4"} />
          <path d="M34 44.5L41 51.5L56 35.5" stroke="var(--green)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : kind === "no-gold-pledges" ? (
        <>
          <path d="M30 30H58L66 40L44 64L22 40L30 30Z" fill="var(--surface)" stroke="var(--gold-ink)" strokeWidth="2.1" />
          <path d="M22 40H66M37 30L33 40L44 64L55 40L51 30" stroke="var(--gold)" strokeWidth="1.8" />
        </>
      ) : kind === "no-obligations" ? (
        <>
          <rect x="23" y="28" width="42" height="36" rx="8" fill="var(--surface)" stroke="var(--green)" strokeWidth="2.1" />
          <path d="M23 39H65M34 23V31M54 23V31" stroke="var(--green)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M37 51L42 56L52 46" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : kind === "no-goals" ? (
        <>
          <circle cx="44" cy="44" r="20" fill="var(--surface)" stroke="var(--green)" strokeWidth="2" />
          <circle cx="44" cy="44" r="11" stroke="var(--green)" strokeOpacity="0.55" strokeWidth="2" />
          <circle cx="44" cy="44" r="4" fill="var(--green)" />
        </>
      ) : kind === "no-forecast" ? (
        <>
          <rect x="22" y="26" width="44" height="36" rx="8" fill="var(--surface)" stroke="var(--green)" strokeWidth="2" />
          <path d="M29 52L39 43L46 47L59 34" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M51 34H59V42" stroke="var(--green)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : kind === "offline" ? (
        <>
          <path d="M24 44C30 37 37 34 44 34C51 34 58 37 64 44" stroke="var(--warn)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M31 51C35 47 39.5 45 44 45C48.5 45 53 47 57 51" stroke="var(--warn)" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="44" cy="58" r="3" fill="var(--warn)" />
          <path d="M26 26L62 62" stroke="var(--ink)" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M44 21L63 29V44C63 55 54.5 63.5 44 67C33.5 63.5 25 55 25 44V29L44 21Z" fill="var(--surface)" stroke="var(--green)" strokeWidth="2.2" />
          <path d="M35 44.5L41 50.5L54 37.5" stroke="var(--green)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

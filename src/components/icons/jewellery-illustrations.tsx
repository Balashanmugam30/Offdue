import type { JewelleryType } from "@/lib/finance/types";

/**
 * Original dimensional champagne-gold SVG jewellery illustrations for Gold Vault.
 * Restrained metallic gradients and crisp silhouettes — zero clip-art, zero external assets.
 */
export function JewelleryIllustration({
  type,
  size = 56,
}: {
  type: JewelleryType;
  size?: number;
}) {
  const id = `jg-${type}`;
  const defs = (
    <defs>
      <linearGradient id={`${id}-metal`} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F5E8C0" />
        <stop offset="45%" stopColor="#D8C28A" />
        <stop offset="100%" stopColor="#8F6E24" />
      </linearGradient>
      <radialGradient id={`${id}-aura`} cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#E9D6A1" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#D8C28A" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {defs}
      <circle cx="32" cy="32" r="28" fill={`url(#${id}-aura)`} />
      {type === "chain" ? (
        <>
          <path
            d="M17 16C17 31 23 43 32 43C41 43 47 31 47 16"
            stroke={`url(#${id}-metal)`}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeDasharray="6 3"
          />
          <path
            d="M32 43L37.5 49.5L32 55L26.5 49.5L32 43Z"
            fill={`url(#${id}-metal)`}
            stroke="#6E5618"
            strokeWidth="1.2"
          />
          <circle cx="32" cy="49.2" r="1.8" fill="#FDF8E7" />
        </>
      ) : type === "ring" ? (
        <>
          <ellipse
            cx="32"
            cy="37"
            rx="16"
            ry="15"
            stroke={`url(#${id}-metal)`}
            strokeWidth="6"
          />
          <ellipse
            cx="32"
            cy="37"
            rx="13.2"
            ry="12.2"
            stroke="#6E5618"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <path
            d="M27 19L32 12.5L37 19L32 23.5L27 19Z"
            fill="#F9F2DA"
            stroke="#8F6E24"
            strokeWidth="1.5"
          />
          <path d="M29.2 18.2L32 15.2L34.8 18.2" stroke="#D8C28A" strokeWidth="1.2" />
        </>
      ) : type === "earrings" ? (
        <>
          <path d="M22 14V21M42 14V21" stroke={`url(#${id}-metal)`} strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M22 22L28 33C28 38.5 25.3 42.5 22 44C18.7 42.5 16 38.5 16 33L22 22Z"
            fill={`url(#${id}-metal)`}
            stroke="#6E5618"
            strokeWidth="1.1"
          />
          <path
            d="M42 22L48 33C48 38.5 45.3 42.5 42 44C38.7 42.5 36 38.5 36 33L42 22Z"
            fill={`url(#${id}-metal)`}
            stroke="#6E5618"
            strokeWidth="1.1"
          />
          <circle cx="22" cy="34" r="2.2" fill="#FDF8E7" />
          <circle cx="42" cy="34" r="2.2" fill="#FDF8E7" />
        </>
      ) : type === "bracelet" ? (
        <>
          <ellipse
            cx="32"
            cy="33"
            rx="19"
            ry="13"
            stroke={`url(#${id}-metal)`}
            strokeWidth="5.4"
          />
          <path d="M20 23.2A19 13 0 0 1 44 23.2" stroke="#FDF8E7" strokeOpacity="0.65" strokeWidth="1.4" />
          <circle cx="32" cy="46" r="3" fill="#F5E8C0" stroke="#6E5618" strokeWidth="1.1" />
        </>
      ) : (
        <>
          <path
            d="M19 20H45L51 28L32 50L13 28L19 20Z"
            fill={`url(#${id}-metal)`}
            stroke="#6E5618"
            strokeWidth="1.2"
          />
          <path d="M13 28H51M25 20L22 28L32 50L42 28L39 20" stroke="#FDF8E7" strokeOpacity="0.65" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}

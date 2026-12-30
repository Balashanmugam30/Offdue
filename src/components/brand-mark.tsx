"use client";

import { useEffect, useState } from "react";

let hasPlayedOpening = false;

/**
 * Final original Offdue brand mark (incomplete botanical progress circle + ascending
 * completion stroke + illumination node).
 * M03: Plays a non-blocking 620ms draw-to-completion sequence on initial launch only,
 * respecting prefers-reduced-motion.
 */
export function BrandMark({
  size = 34,
  animateOnMount = false,
}: {
  size?: number;
  animateOnMount?: boolean;
}) {
  const [draw] = useState(() => {
    if (!animateOnMount || hasPlayedOpening || typeof window === "undefined") return false;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
    return true;
  });

  useEffect(() => {
    if (draw) {
      hasPlayedOpening = true;
    }
  }, [draw]);

  const id = `bm-${size}`;
  return (
    <span
      className={`brand-mark ${draw ? "brand-mark-intro" : ""}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.27) }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`${id}-bg`} x1="8" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#228552" />
            <stop offset="100%" stopColor="#133D2B" />
          </linearGradient>
          <radialGradient
            id={`${id}-glow`}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(50 12) rotate(135) scale(44)"
          >
            <stop offset="0%" stopColor="#A8D99A" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#A8D99A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${id}-bg)`} />
        <rect width="64" height="64" rx="16" fill={`url(#${id}-glow)`} />
        <path
          className="brand-arc"
          d="M47.8 25.4A17 17 0 1 1 39.2 16.6"
          stroke="#CDEEDB"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path
          className="brand-check"
          d="M23.5 32.8L29.6 38.9L47.8 20.6"
          stroke="#FDFDFC"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle className="brand-node" cx="47.8" cy="20.6" r="2.2" fill="#A8D99A" />
      </svg>
    </span>
  );
}

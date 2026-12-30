"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

let playedBrandFormation = false;

/**
 * S01 — Original Offdue sculpted "od" botanical monogram (open obligation loop
 * rising into a release stem + progress crescent + leaf-seed apex).
 * Plays a non-blocking ~640ms SVG pathLength formation animation ONCE per launch.
 * Never delays readiness, never replays on every route change, respects reduced motion.
 */
export function OffdueLogoMark({
  size = 36,
  animateOnce = false,
  variant = "filled",
  className = "",
}: {
  size?: number;
  animateOnce?: boolean;
  variant?: "filled" | "monochrome" | "light";
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [shouldAnimate] = useState(() => {
    if (!animateOnce || playedBrandFormation || typeof window === "undefined") return false;
    return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (shouldAnimate) {
      playedBrandFormation = true;
    }
  }, [shouldAnimate]);

  const animate = shouldAnimate && !prefersReduced;
  const uid = `odl-${variant}-${size}`;
  const isMono = variant === "monochrome";
  const isLight = variant === "light";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {!isMono ? (
          <defs>
            <linearGradient id={`${uid}-bg`} x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isLight ? "#CDEEDB" : "#1E7B4C"} />
              <stop offset="56%" stopColor={isLight ? "#E4F4E7" : "#134530"} />
              <stop offset="100%" stopColor={isLight ? "#F8FAF4" : "#0C261B"} />
            </linearGradient>
            <radialGradient
              id={`${uid}-glow`}
              cx="0"
              cy="0"
              r="1"
              gradientUnits="userSpaceOnUse"
              gradientTransform="translate(48 14) rotate(135) scale(46)"
            >
              <stop offset="0%" stopColor="#C9E8B0" stopOpacity={isLight ? "0.4" : "0.34"} />
              <stop offset="100%" stopColor="#C9E8B0" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-stroke`} x1="12" y1="48" x2="50" y2="14" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isLight ? "#102E23" : "#CDEEDB"} />
              <stop offset="68%" stopColor={isLight ? "#1D7347" : "#F8FAF4"} />
              <stop offset="100%" stopColor={isLight ? "#134530" : "#C9E8B0"} />
            </linearGradient>
          </defs>
        ) : null}

        {!isMono ? (
          <>
            <rect width="64" height="64" rx="17" fill={`url(#${uid}-bg)`} />
            <rect width="64" height="64" rx="17" fill={`url(#${uid}-glow)`} />
            <rect
              x="0.75"
              y="0.75"
              width="62.5"
              height="62.5"
              rx="16.25"
              stroke={isLight ? "#1D7347" : "#C9E8B0"}
              strokeOpacity="0.24"
              strokeWidth="1.5"
            />
          </>
        ) : null}

        <motion.path
          d="M40.5 34.5C40.5 42.2 34.2 48.2 26.5 48.2C18.8 48.2 12.8 42.1 12.8 34.5C12.8 26.8 18.8 20.8 26.5 20.8C34.2 20.8 40.5 26.8 40.5 34.5ZM40.5 34.5V19.2"
          stroke={isMono ? "currentColor" : `url(#${uid}-stroke)`}
          strokeWidth="5.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={animate ? { pathLength: 0, opacity: 0.4 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
        />

        <motion.path
          d="M47 18.2C49.4 23.4 49.4 30.2 46.2 35.8"
          stroke={isMono ? "currentColor" : isLight ? "#1D7347" : "#C9E8B0"}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeOpacity={isMono ? 0.72 : 0.9}
          initial={animate ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.38, delay: animate ? 0.24 : 0, ease: [0.22, 1, 0.36, 1] }}
        />

        <motion.circle
          cx="40.5"
          cy="11.2"
          r="2.9"
          fill={isMono ? "currentColor" : isLight ? "#1D7347" : "#C9E8B0"}
          initial={animate ? { scale: 0, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.26, delay: animate ? 0.46 : 0, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "40.5px 11.2px" }}
        />
      </svg>
    </span>
  );
}

/**
 * Horizontal brand lockup combining the sculpted "od" mark and clean lowercase wordmark.
 */
export function OffdueWordmark({
  size = 34,
  animateOnce = false,
  className = "",
}: {
  size?: number;
  animateOnce?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <OffdueLogoMark size={size} animateOnce={animateOnce} />
      <span
        style={{
          fontSize: Math.round(size * 0.62),
          fontWeight: 700,
          letterSpacing: "-0.04em",
          lineHeight: 1,
        }}
      >
        offdue
      </span>
    </span>
  );
}

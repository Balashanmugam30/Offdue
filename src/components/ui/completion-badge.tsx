"use client";

import { useEffect } from "react";
import { triggerHaptic } from "@/lib/preferences";

/**
 * M18 — Restrained completion celebration mark (verified loan closure,
 * completed savings goal, successful encrypted backup).
 * Never displayed for pending or rejected writes. No repeated confetti.
 */
export function CompletionMoment({
  label,
  detail,
  onDone,
}: {
  label: string;
  detail?: string;
  onDone?: () => void;
}) {
  useEffect(() => {
    triggerHaptic("success");
    if (!onDone) return;
    const t = window.setTimeout(onDone, 3600);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <div className="completion-banner" role="status" aria-live="polite">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="completion-svg"
        aria-hidden="true"
      >
        <circle className="completion-ring" cx="18" cy="18" r="14" stroke="var(--green)" strokeWidth="2.5" />
        <path
          className="completion-check"
          d="M11.5 18.4L15.8 22.7L24.8 13.7"
          stroke="var(--green)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div>
        <strong>{label}</strong>
        {detail ? <small>{detail}</small> : null}
      </div>
    </div>
  );
}

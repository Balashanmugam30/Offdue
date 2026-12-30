"use client";

import type { PointerEvent, ReactNode } from "react";

/**
 * M16 — Controlled Botanical Luminescence pointer-light response for signature cards.
 * Uses local CSS custom properties (--mx, --my) with zero global listeners and zero
 * continuous loops. Disabled automatically on touch devices and prefers-reduced-motion.
 */
export function SpotlightCard({
  className = "",
  variant = "botanical",
  children,
}: {
  className?: string;
  variant?: "botanical" | "forest" | "gold";
  children: ReactNode;
}) {
  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
    const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100);
    e.currentTarget.style.setProperty("--mx", `${x}%`);
    e.currentTarget.style.setProperty("--my", `${y}%`);
  };

  const handlePointerLeave = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty("--mx");
    e.currentTarget.style.removeProperty("--my");
  };

  return (
    <article
      className={`card spotlight-card spotlight-${variant} ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </article>
  );
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { formatPaiseINR, formatSignedPaiseINR } from "@/lib/finance/primitives";
import {
  getPrivacyMaskSnapshot,
  getServerPrivacyMaskSnapshot,
  subscribePreferences,
} from "@/lib/preferences";

type MoneyValueProps = {
  paise: number | null | undefined;
  signed?: boolean;
  unknownLabel?: string;
  className?: string;
  prefix?: string;
  animate?: boolean;
  isPending?: boolean;
};

/**
 * M04 — Authoritative financial numeral display:
 * - Tabular numerals with Indian digit grouping.
 * - Never renders unknown/null values as ₹0.
 * - Honors the visual privacy mask toggle (display-only, NOT security).
 * - Animates value updates cleanly via vertical flip/settle WITHOUT displaying
 *   misleading intermediate monetary amounts and WITHOUT confusing screen readers.
 * - Disabled when privacy masking is active or prefers-reduced-motion is enabled.
 */
export function MoneyValue({
  paise,
  signed = false,
  unknownLabel = "Unknown",
  className = "",
  prefix = "",
  animate = true,
  isPending = false,
}: MoneyValueProps) {
  const masked = useSyncExternalStore(
    subscribePreferences,
    getPrivacyMaskSnapshot,
    getServerPrivacyMaskSnapshot
  );

  const prevPaiseRef = useRef<number | null | undefined>(paise);
  const [pulseKey, setPulseKey] = useState(0);
  const [direction, setDirection] = useState<"up" | "down" | "none">("none");

  useEffect(() => {
    if (!animate || masked || isPending) {
      prevPaiseRef.current = paise;
      return;
    }
    const prev = prevPaiseRef.current;
    if (
      typeof prev === "number" &&
      typeof paise === "number" &&
      prev !== paise &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      queueMicrotask(() => {
        setDirection(paise > prev ? "up" : "down");
        setPulseKey((k) => k + 1);
      });
    }
    prevPaiseRef.current = paise;
  }, [paise, animate, masked, isPending]);

  if (paise === null || paise === undefined || !Number.isSafeInteger(paise)) {
    return <span className={`unknown ${className}`}>{unknownLabel}</span>;
  }

  if (masked) {
    return (
      <span
        className={`tabular-nums masked-amount ${className}`}
        aria-label="Amount hidden by display privacy toggle"
      >
        ₹ ••••••
      </span>
    );
  }

  const formatted =
    signed || paise < 0 ? formatSignedPaiseINR(paise) : formatPaiseINR(paise);

  const animClass =
    pulseKey > 0 && !isPending
      ? direction === "up"
        ? "money-roll-up"
        : direction === "down"
          ? "money-roll-down"
          : ""
      : "";

  return (
    <span className={`tabular-nums money-inline ${isPending ? "money-pending" : ""} ${className}`}>
      <span className="sr-only">
        {prefix}
        {formatted}
        {isPending ? " (pending sync)" : ""}
      </span>
      <span
        key={pulseKey}
        aria-hidden="true"
        className={animClass}
      >
        {prefix}
        {formatted}
      </span>
    </span>
  );
}

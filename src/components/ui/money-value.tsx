"use client";

import { useSyncExternalStore } from "react";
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
};

/**
 * Authoritative financial numeral display:
 * - Tabular numerals with Indian grouping.
 * - Never renders unknown/null values as ₹0.
 * - Honors the visual privacy display mask toggle (which is a display toggle, NOT security).
 */
export function MoneyValue({
  paise,
  signed = false,
  unknownLabel = "Unknown",
  className = "",
  prefix = "",
}: MoneyValueProps) {
  const masked = useSyncExternalStore(
    subscribePreferences,
    getPrivacyMaskSnapshot,
    getServerPrivacyMaskSnapshot
  );

  if (paise === null || paise === undefined || !Number.isSafeInteger(paise)) {
    return <span className={`unknown ${className}`}>{unknownLabel}</span>;
  }

  if (masked) {
    return (
      <span
        className={`tabular-nums ${className}`}
        aria-label="Amount hidden by display privacy toggle"
      >
        ₹ ••••••
      </span>
    );
  }

  const formatted =
    signed || paise < 0 ? formatSignedPaiseINR(paise) : formatPaiseINR(paise);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
    </span>
  );
}

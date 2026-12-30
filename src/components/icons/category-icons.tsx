"use client";

import type { AccountType, LoanType } from "@/lib/finance/types";
import {
  accountTypeOffdueIcon,
  categoryToOffdueIcon,
  loanTypeOffdueIcon,
  OffdueIcon,
  type OffdueIconName,
} from "./offdue-icons";

export type CategoryIconId = OffdueIconName;

/**
 * Unified adapter mapping existing domain icon calls to the 44-icon original
 * OffdueIcon registry (zero Lucide paths copied, uniform 1.6 stroke + duotone active).
 */
export function DomainIcon({
  name,
  size = 20,
  active = false,
  animated = false,
  className = "",
}: {
  name: OffdueIconName;
  size?: number;
  active?: boolean;
  animated?: boolean;
  className?: string;
}) {
  // Map legacy alias names cleanly if passed anywhere
  const normalized: OffdueIconName =
    (name as string) === "savings"
      ? "savings-allocation"
      : (name as string) === "family-contribution"
        ? "family"
        : (name as string) === "secure-backup"
          ? "backup"
          : name;
  return (
    <OffdueIcon
      name={normalized}
      size={size}
      active={active}
      animated={animated}
      className={className}
    />
  );
}

export function accountTypeIconName(type: AccountType): OffdueIconName {
  return accountTypeOffdueIcon(type);
}

export function loanTypeIconName(type: LoanType): OffdueIconName {
  return loanTypeOffdueIcon(type);
}

export function categoryIconName(category?: string): OffdueIconName {
  return categoryToOffdueIcon(category);
}

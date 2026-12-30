"use client";

import { motion, useReducedMotion } from "motion/react";
import type { SVGProps } from "react";
import type { AccountType, LoanType } from "@/lib/finance/types";

/**
 * Centralized typed registry of 44 original custom Offdue SVG icons.
 * Every path is hand-authored geometry (24x24 optical box, uniform 1.65 stroke,
 * inactive outline + active duotone fill, and meaningful stateful Motion animations).
 */
export type OffdueIconName =
  // Navigation (12)
  | "today"
  | "money"
  | "loans"
  | "gold-vault"
  | "family"
  | "goals"
  | "calendar"
  | "forecast"
  | "reports"
  | "settings"
  | "quick-add"
  | "more"
  // Financial actions (10)
  | "income"
  | "expense"
  | "transfer"
  | "repayment"
  | "opening-balance"
  | "correction"
  | "reversal"
  | "savings-allocation"
  | "withdrawal"
  | "new-account"
  // Financial categories (13)
  | "cash"
  | "bank"
  | "upi"
  | "home-loan"
  | "personal-loan"
  | "gold-loan"
  | "education"
  | "groceries"
  | "electricity"
  | "fuel"
  | "medical"
  | "household"
  | "emergency"
  // System states (9)
  | "sync"
  | "offline"
  | "pending"
  | "confirmed"
  | "rejected"
  | "reconciliation"
  | "backup"
  | "restore"
  | "privacy";

export const OFFDUE_ICON_REGISTRY: ReadonlyArray<{
  name: OffdueIconName;
  group: "Navigation" | "Financial actions" | "Financial categories" | "System states";
  label: string;
}> = [
  { name: "today", group: "Navigation", label: "Today" },
  { name: "money", group: "Navigation", label: "Money" },
  { name: "loans", group: "Navigation", label: "Loans" },
  { name: "gold-vault", group: "Navigation", label: "Gold Vault" },
  { name: "family", group: "Navigation", label: "Family" },
  { name: "goals", group: "Navigation", label: "Goals" },
  { name: "calendar", group: "Navigation", label: "Calendar" },
  { name: "forecast", group: "Navigation", label: "Forecast" },
  { name: "reports", group: "Navigation", label: "Reports" },
  { name: "settings", group: "Navigation", label: "Settings" },
  { name: "quick-add", group: "Navigation", label: "Quick Add" },
  { name: "more", group: "Navigation", label: "More" },
  { name: "income", group: "Financial actions", label: "Income" },
  { name: "expense", group: "Financial actions", label: "Expense" },
  { name: "transfer", group: "Financial actions", label: "Transfer" },
  { name: "repayment", group: "Financial actions", label: "Repayment" },
  { name: "opening-balance", group: "Financial actions", label: "Opening balance" },
  { name: "correction", group: "Financial actions", label: "Correction" },
  { name: "reversal", group: "Financial actions", label: "Reversal" },
  { name: "savings-allocation", group: "Financial actions", label: "Savings allocation" },
  { name: "withdrawal", group: "Financial actions", label: "Withdrawal" },
  { name: "new-account", group: "Financial actions", label: "New account" },
  { name: "cash", group: "Financial categories", label: "Cash" },
  { name: "bank", group: "Financial categories", label: "Bank" },
  { name: "upi", group: "Financial categories", label: "UPI" },
  { name: "home-loan", group: "Financial categories", label: "Home loan" },
  { name: "personal-loan", group: "Financial categories", label: "Personal loan" },
  { name: "gold-loan", group: "Financial categories", label: "Gold loan" },
  { name: "education", group: "Financial categories", label: "Education" },
  { name: "groceries", group: "Financial categories", label: "Groceries" },
  { name: "electricity", group: "Financial categories", label: "Electricity" },
  { name: "fuel", group: "Financial categories", label: "Fuel" },
  { name: "medical", group: "Financial categories", label: "Medical" },
  { name: "household", group: "Financial categories", label: "Household" },
  { name: "emergency", group: "Financial categories", label: "Emergency" },
  { name: "sync", group: "System states", label: "Sync" },
  { name: "offline", group: "System states", label: "Offline" },
  { name: "pending", group: "System states", label: "Pending" },
  { name: "confirmed", group: "System states", label: "Confirmed" },
  { name: "rejected", group: "System states", label: "Rejected" },
  { name: "reconciliation", group: "System states", label: "Reconciliation" },
  { name: "backup", group: "System states", label: "Backup" },
  { name: "restore", group: "System states", label: "Restore" },
  { name: "privacy", group: "System states", label: "Privacy" },
];

export type OffdueIconProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: OffdueIconName;
  size?: number;
  active?: boolean;
  /** Increment or toggle to replay state animation (e.g., on sync or selection). */
  animated?: boolean;
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function OffdueIcon({
  name,
  size = 20,
  active = false,
  animated = false,
  className = "",
  ...rest
}: OffdueIconProps) {
  const prefersReduced = useReducedMotion();
  const runAnim = Boolean(animated && !prefersReduced);
  const fillTone = active ? "currentColor" : "none";
  const fillOpacity = active ? 0.16 : 0;
  const strokeW = active ? 1.85 : 1.6;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      stroke="currentColor"
      strokeWidth={strokeW}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {renderIconGeometry(name, active, runAnim, fillTone, fillOpacity)}
    </svg>
  );
}

function renderIconGeometry(
  name: OffdueIconName,
  active: boolean,
  runAnim: boolean,
  fillTone: string,
  fillOpacity: number
) {
  switch (name) {
    /* ── Navigation (12) ── */
    case "today":
      return (
        <>
          <motion.path
            d="M4.2 10.6L12 4.3L19.8 10.6V18.4C19.8 19.3 19.1 20 18.2 20H5.8C4.9 20 4.2 19.3 4.2 18.4V10.6Z"
            fill={fillTone}
            fillOpacity={fillOpacity}
            initial={runAnim ? { pathLength: 0.4, opacity: 0.7 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.34, ease: EASE }}
          />
          <motion.path
            d="M9.6 20V14.8C9.6 14 10.2 13.4 11 13.4H13C13.8 13.4 14.4 14 14.4 14.8V20"
            initial={runAnim ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.28, delay: runAnim ? 0.1 : 0, ease: EASE }}
          />
          <circle cx="12" cy="9.6" r={active ? "1.15" : "0.9"} fill="currentColor" stroke="none" />
        </>
      );
    case "money":
      return (
        <>
          <rect x="3.5" y="6.8" width="17" height="12.2" rx="3.4" fill={fillTone} fillOpacity={fillOpacity} />
          <motion.path
            d="M3.8 9.2L15.6 5.2C16.7 4.8 17.8 5.6 17.8 6.8"
            animate={runAnim ? { y: [0, -1.2, 0] } : { y: 0 }}
            transition={{ duration: 0.36, ease: EASE }}
          />
          <path d="M14.6 12.9C14.6 11.9 15.4 11.2 16.4 11.2H20.5V14.6H16.4C15.4 14.6 14.6 13.9 14.6 12.9Z" />
          <circle cx="16.5" cy="12.9" r="0.85" fill="currentColor" stroke="none" />
        </>
      );
    case "loans":
      return (
        <>
          <motion.path
            d="M4.2 8.8L12 4.5L19.8 8.8L12 13.1L4.2 8.8Z"
            fill={fillTone}
            fillOpacity={fillOpacity}
            animate={runAnim ? { y: [0, -1.4, 0] } : { y: 0 }}
            transition={{ duration: 0.32, ease: EASE }}
          />
          <motion.path
            d="M4.8 12.9L12 16.8L19.2 12.9"
            animate={runAnim ? { y: [0, -0.7, 0] } : { y: 0 }}
            transition={{ duration: 0.32, delay: runAnim ? 0.06 : 0, ease: EASE }}
          />
          <path d="M5.4 16.7L12 20.2L18.6 16.7" strokeOpacity={active ? 1 : 0.72} />
        </>
      );
    case "gold-vault":
      return (
        <>
          <motion.path
            d="M7.6 5.4H16.4L20.2 10.2L12 19.6L3.8 10.2L7.6 5.4Z"
            fill={fillTone}
            fillOpacity={active ? 0.24 : 0}
            animate={runAnim ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={{ duration: 0.36, ease: EASE }}
            style={{ transformOrigin: "12px 12px" }}
          />
          <path d="M3.8 10.2H20.2" strokeOpacity={0.85} />
          <path d="M12 19.6L8.8 10.2L10.4 5.4" strokeOpacity={0.75} />
          <path d="M12 19.6L15.2 10.2L13.6 5.4" strokeOpacity={0.75} />
        </>
      );
    case "family":
      return (
        <>
          <motion.g animate={runAnim ? { x: [0, 0.8, 0] } : { x: 0 }} transition={{ duration: 0.34, ease: EASE }}>
            <circle cx="9.2" cy="8.7" r="2.7" fill={fillTone} fillOpacity={fillOpacity} />
            <path d="M4.2 18.7C4.7 15.6 6.7 13.8 9.2 13.8C11.7 13.8 13.7 15.6 14.2 18.7" />
          </motion.g>
          <motion.g animate={runAnim ? { x: [0, -0.8, 0] } : { x: 0 }} transition={{ duration: 0.34, ease: EASE }}>
            <circle cx="15.8" cy="9.6" r="2.2" />
            <path d="M14.7 14.4C16.9 14.5 18.8 15.9 19.6 18.4" strokeOpacity={0.82} />
          </motion.g>
        </>
      );
    case "goals":
      return (
        <>
          <motion.circle
            cx="12"
            cy="12"
            r="8.2"
            fill={fillTone}
            fillOpacity={fillOpacity}
            initial={runAnim ? { pathLength: 0.3 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, ease: EASE }}
          />
          <circle cx="12" cy="12" r="4.6" strokeOpacity={0.78} />
          <motion.circle
            cx="12"
            cy="12"
            r={active ? "2" : "1.5"}
            fill="currentColor"
            stroke="none"
            animate={runAnim ? { scale: [0.6, 1.2, 1] } : { scale: 1 }}
            transition={{ duration: 0.3, ease: EASE }}
          />
        </>
      );
    case "calendar":
      return (
        <>
          <rect x="4" y="5.8" width="16" height="14.2" rx="3" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M8.2 3.8V7.2M15.8 3.8V7.2" />
          <motion.path
            d="M4 10.2H20"
            animate={runAnim ? { scaleX: [0.82, 1] } : { scaleX: 1 }}
            transition={{ duration: 0.28, ease: EASE }}
            style={{ transformOrigin: "12px 10.2px" }}
          />
          <circle cx="8.8" cy="14.2" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="14.2" r="1" fill="currentColor" stroke="none" fillOpacity={0.6} />
          <circle cx="15.2" cy="16.8" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "forecast":
      return (
        <>
          <path d="M4.2 19.2H19.8" strokeOpacity={0.55} />
          <motion.path
            d="M4.8 15.8L9.6 11.4L13.6 13.6L19.4 6.6"
            initial={runAnim ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.44, ease: EASE }}
          />
          <path d="M15.8 6.6H19.4V10.2" />
          {active ? (
            <path d="M4.8 15.8L9.6 11.4L13.6 13.6L19.4 6.6V19.2H4.8Z" fill="currentColor" fillOpacity={0.14} stroke="none" />
          ) : null}
        </>
      );
    case "reports":
      return (
        <>
          <path d="M4 19.4H20" strokeOpacity={0.6} />
          <motion.rect
            x="5.6"
            y="12.6"
            width="3"
            height="6.8"
            rx="1"
            fill={fillTone}
            fillOpacity={active ? 0.3 : 0}
            animate={runAnim ? { scaleY: [0.3, 1] } : { scaleY: 1 }}
            style={{ transformOrigin: "7.1px 19.4px" }}
            transition={{ duration: 0.28, ease: EASE }}
          />
          <motion.rect
            x="10.5"
            y="8.4"
            width="3"
            height="11"
            rx="1"
            fill={fillTone}
            fillOpacity={active ? 0.4 : 0}
            animate={runAnim ? { scaleY: [0.3, 1] } : { scaleY: 1 }}
            style={{ transformOrigin: "12px 19.4px" }}
            transition={{ duration: 0.32, delay: runAnim ? 0.06 : 0, ease: EASE }}
          />
          <motion.rect
            x="15.4"
            y="5.2"
            width="3"
            height="14.2"
            rx="1"
            fill={fillTone}
            fillOpacity={active ? 0.55 : 0}
            animate={runAnim ? { scaleY: [0.3, 1] } : { scaleY: 1 }}
            style={{ transformOrigin: "16.9px 19.4px" }}
            transition={{ duration: 0.36, delay: runAnim ? 0.12 : 0, ease: EASE }}
          />
        </>
      );
    case "settings":
      return (
        <motion.g
          animate={runAnim ? { rotate: 45 } : { rotate: 0 }}
          transition={{ duration: 0.38, ease: EASE }}
          style={{ transformOrigin: "12px 12px" }}
        >
          <circle cx="12" cy="12" r="3.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 4.2V6.3M12 17.7V19.8M4.2 12H6.3M17.7 12H19.8M6.5 6.5L8 8M16 16L17.5 17.5M17.5 6.5L16 8M8 16L6.5 17.5" />
          <circle cx="12" cy="12" r="6.4" strokeOpacity={0.62} />
        </motion.g>
      );
    case "quick-add":
      return (
        <motion.g
          animate={runAnim ? { rotate: 90 } : { rotate: 0 }}
          transition={{ duration: 0.28, ease: EASE }}
          style={{ transformOrigin: "12px 12px" }}
        >
          <path d="M12 5.4V18.6M5.4 12H18.6" strokeWidth="2.2" />
        </motion.g>
      );
    case "more":
      return (
        <>
          <rect x="4.5" y="4.5" width="6" height="6" rx="1.8" fill={fillTone} fillOpacity={fillOpacity} />
          <rect x="13.5" y="4.5" width="6" height="6" rx="1.8" />
          <rect x="4.5" y="13.5" width="6" height="6" rx="1.8" />
          <rect x="13.5" y="13.5" width="6" height="6" rx="1.8" fill={fillTone} fillOpacity={fillOpacity} />
        </>
      );

    /* ── Financial actions (10) ── */
    case "income":
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 16.4V7.8" />
          <path d="M8.6 11.2L12 7.8L15.4 11.2" />
        </>
      );
    case "expense":
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 7.8V16.4" />
          <path d="M8.6 13L12 16.4L15.4 13" />
        </>
      );
    case "transfer":
      return (
        <>
          <motion.g animate={runAnim ? { x: [0, 1.4, 0] } : { x: 0 }} transition={{ duration: 0.34, ease: EASE }}>
            <path d="M5.5 8.8H18.5" />
            <path d="M15.1 5.6L18.5 8.8L15.1 12" />
          </motion.g>
          <motion.g animate={runAnim ? { x: [0, -1.4, 0] } : { x: 0 }} transition={{ duration: 0.34, ease: EASE }}>
            <path d="M18.5 15.2H5.5" />
            <path d="M8.9 12L5.5 15.2L8.9 18.4" />
          </motion.g>
        </>
      );
    case "repayment":
      return (
        <>
          <path d="M5.8 11.2A6.6 6.6 0 1 1 8.2 17.6" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M9.6 12.2L11.5 14.1L15.6 9.8" />
          <path d="M4.2 10.6L5.9 12L7.3 10.1" />
        </>
      );
    case "opening-balance":
      return (
        <>
          <rect x="4" y="6" width="16" height="12" rx="3" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M8.4 12H15.6M12 8.4V15.6" />
          <circle cx="12" cy="12" r="2.2" strokeOpacity={0.35} />
        </>
      );
    case "correction":
      return (
        <>
          <path d="M4.8 19.2H9.2L18.6 9.8L14.2 5.4L4.8 14.8V19.2Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12.4 7.2L16.8 11.6" />
          <path d="M13 19.2H19.4" strokeOpacity={0.65} />
        </>
      );
    case "reversal":
      return (
        <>
          <path d="M5.2 9.4H14.4C17.2 9.4 19.2 11.2 19.2 13.8C19.2 16.4 17.2 18.2 14.4 18.2H8.4" />
          <path d="M8.8 5.8L5.2 9.4L8.8 13" />
        </>
      );
    case "savings-allocation":
      return (
        <>
          <path d="M5.8 12.4C5.8 9.2 8.5 6.8 12 6.8C15.5 6.8 18.2 9.2 18.2 12.4C18.2 15.8 15.8 18.4 12 18.4C8.2 18.4 5.8 15.8 5.8 12.4Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M10.2 4.4H13.8" />
          <path d="M12 10.6V14.8M9.9 12.7H14.1" />
        </>
      );
    case "withdrawal":
      return (
        <>
          <rect x="4.5" y="7" width="15" height="12.5" rx="3" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 4.2V12.4" />
          <path d="M9 9.4L12 12.4L15 9.4" />
        </>
      );
    case "new-account":
      return (
        <>
          <rect x="3.8" y="6.2" width="16.4" height="11.6" rx="3" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M4 10H20" strokeOpacity={0.7} />
          <path d="M12 12.4V15.8M10.3 14.1H13.7" />
        </>
      );

    /* ── Financial categories (13) ── */
    case "cash":
      return (
        <>
          <rect x="3.2" y="6.6" width="17.6" height="10.8" rx="2.8" fill={fillTone} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="2.6" />
          <path d="M6.4 9.6H6.42M17.6 14.4H17.62" strokeWidth="2.2" />
        </>
      );
    case "bank":
      return (
        <>
          <path d="M3.8 9.6L12 4.2L20.2 9.6H3.8Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M6.6 10.2V16.8M10.2 10.2V16.8M13.8 10.2V16.8M17.4 10.2V16.8" />
          <path d="M4 19.6H20" />
        </>
      );
    case "upi":
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="4.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M7.6 15.6L11.4 7L13.2 12L16.6 8.4L12.8 17L11 12L7.6 15.6Z" />
        </>
      );
    case "home-loan":
      return (
        <>
          <path d="M4.2 11.2L12 4.4L19.8 11.2" />
          <path d="M6.2 9.8V19.2H17.8V9.8" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M10.2 15.2H13.8M12 13.4V17" />
        </>
      );
    case "personal-loan":
      return (
        <>
          <rect x="5" y="4.5" width="14" height="15" rx="3" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M8.8 9.2H15.2M8.8 12.6H15.2M8.8 16H12.4" />
        </>
      );
    case "gold-loan":
      return (
        <>
          <path d="M8 6.2H16L19.4 10.6L12 18.8L4.6 10.6L8 6.2Z" fill={fillTone} fillOpacity={active ? 0.28 : 0} />
          <path d="M4.6 10.6H19.4" />
          <path d="M12 18.8L9.6 10.6M12 18.8L14.4 10.6" strokeOpacity={0.78} />
        </>
      );
    case "education":
      return (
        <>
          <path d="M3.6 9.8L12 5.4L20.4 9.8L12 14.2L3.6 9.8Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M6.8 11.6V16C6.8 17.6 9.2 18.8 12 18.8C14.8 18.8 17.2 17.6 17.2 16V11.6" />
          <path d="M19.8 10.4V15.4" />
        </>
      );
    case "groceries":
      return (
        <>
          <path d="M5.6 9.4H18.4L17 18.6H7L5.6 9.4Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M9 9.4V7.8C9 6.1 10.3 4.8 12 4.8C13.7 4.8 15 6.1 15 7.8V9.4" />
          <path d="M9.6 13.6H14.4" strokeOpacity={0.7} />
        </>
      );
    case "electricity":
      return (
        <>
          <path d="M13.2 3.8L5.8 13.2H11.6L10.6 20.2L18.2 10.8H12.4L13.2 3.8Z" fill={fillTone} fillOpacity={fillOpacity} />
        </>
      );
    case "fuel":
      return (
        <>
          <rect x="4.6" y="5" width="9.8" height="14.4" rx="2.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M7.2 9.2H11.8" />
          <path d="M14.4 8.2L17.4 10.8V16.6C17.4 17.6 18.2 18.2 19 18.2" />
          <path d="M19 9.8V13.8" />
        </>
      );
    case "medical":
      return (
        <>
          <rect x="4.2" y="4.2" width="15.6" height="15.6" rx="4.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 8.2V15.8M8.2 12H15.8" strokeWidth="2" />
        </>
      );
    case "household":
      return (
        <>
          <path d="M4.6 11.2L12 4.8L19.4 11.2V18.8H4.6V11.2Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M9.4 18.8V13.8H14.6V18.8" />
        </>
      );
    case "emergency":
      return (
        <>
          <path d="M12 4L19.4 7.4V12.6C19.4 16.5 16.2 19.3 12 20.5C7.8 19.3 4.6 16.5 4.6 12.6V7.4L12 4Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 8.8V13.2M12 16V16.05" strokeWidth="2" />
        </>
      );

    /* ── System states (9) ── */
    case "sync":
      return (
        <motion.g
          animate={runAnim ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.72, ease: EASE }}
          style={{ transformOrigin: "12px 12px" }}
        >
          <path d="M6.2 9.4A6.4 6.4 0 0 1 17.8 8.4" />
          <path d="M18 5.2V8.8H14.4" />
          <path d="M17.8 14.6A6.4 6.4 0 0 1 6.2 15.6" />
          <path d="M6 18.8V15.2H9.6" />
        </motion.g>
      );
    case "offline":
      return (
        <>
          <path d="M5.4 15.4C4.2 14.3 4 12.4 5.2 11C6 10.1 7.2 9.7 8.4 9.8C9.2 7.3 11.4 5.8 14 6.1C16.8 6.4 18.9 8.7 19 11.5C20 12.2 20.4 13.7 19.6 14.9" />
          <path d="M4.2 4.2L19.8 19.8" />
        </>
      );
    case "pending":
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 7.8V12.2L15 14" />
        </>
      );
    case "confirmed":
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={fillTone} fillOpacity={fillOpacity} />
          <motion.path
            d="M8.6 12.2L11 14.6L15.6 9.6"
            initial={runAnim ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.34, ease: EASE }}
          />
        </>
      );
    case "rejected":
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M9.2 9.2L14.8 14.8M14.8 9.2L9.2 14.8" />
        </>
      );
    case "reconciliation":
      return (
        <>
          <path d="M5 10.2H15.8L13.2 7.6" />
          <path d="M19 13.8H8.2L10.8 16.4" />
          <circle cx="17.8" cy="7.2" r="1.4" fill="currentColor" stroke="none" />
        </>
      );
    case "backup":
      return (
        <>
          <motion.path
            d="M12 3.8L19.2 7V12.4C19.2 16.4 16 19.3 12 20.5C8 19.3 4.8 16.4 4.8 12.4V7L12 3.8Z"
            fill={fillTone}
            fillOpacity={fillOpacity}
            initial={runAnim ? { pathLength: 0.3 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.44, ease: EASE }}
          />
          <path d="M9.2 12.2L11.2 14.2L15 10.2" />
        </>
      );
    case "restore":
      return (
        <>
          <path d="M12 3.8L19.2 7V12.4C19.2 16.4 16 19.3 12 20.5C8 19.3 4.8 16.4 4.8 12.4V7L12 3.8Z" fill={fillTone} fillOpacity={fillOpacity} />
          <path d="M12 15.2V9.4M9.4 11.8L12 9.2L14.6 11.8" />
        </>
      );
    case "privacy":
      return (
        <>
          <path d="M3.6 12C5.8 7.8 8.7 5.8 12 5.8C15.3 5.8 18.2 7.8 20.4 12C18.2 16.2 15.3 18.2 12 18.2C8.7 18.2 5.8 16.2 3.6 12Z" fill={fillTone} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="2.6" />
          <path d="M5 5L19 19" strokeOpacity={active ? 1 : 0.72} />
        </>
      );
  }
}

export function accountTypeOffdueIcon(type: AccountType): OffdueIconName {
  switch (type) {
    case "cash":
      return "cash";
    case "bank":
      return "bank";
    case "upi":
      return "upi";
    case "savings":
      return "savings-allocation";
    default:
      return "household";
  }
}

export function loanTypeOffdueIcon(type: LoanType): OffdueIconName {
  switch (type) {
    case "home":
      return "home-loan";
    case "gold":
      return "gold-loan";
    case "personal":
      return "personal-loan";
    default:
      return "repayment";
  }
}

export function categoryToOffdueIcon(category?: string): OffdueIconName {
  const c = (category ?? "").toLowerCase();
  if (c.includes("grocer") || c.includes("food")) return "groceries";
  if (c.includes("electric")) return "electricity";
  if (c.includes("gas") || c.includes("fuel") || c.includes("transport")) return "fuel";
  if (c.includes("educat") || c.includes("college") || c.includes("tuition")) return "education";
  if (c.includes("medic") || c.includes("health")) return "medical";
  if (c.includes("emergen")) return "emergency";
  if (c.includes("gold")) return "gold-loan";
  if (c.includes("salary") || c.includes("pension") || c.includes("income") || c.includes("contribution")) return "income";
  if (c.includes("transfer")) return "transfer";
  if (c.includes("saving") || c.includes("goal")) return "savings-allocation";
  if (c.includes("loan") || c.includes("repay")) return "repayment";
  return "household";
}

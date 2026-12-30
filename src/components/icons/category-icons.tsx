import type { SVGProps } from "react";
import type { AccountType, LoanType } from "@/lib/finance/types";

export type CategoryIconId =
  | "income"
  | "cash"
  | "bank"
  | "upi"
  | "household"
  | "groceries"
  | "electricity"
  | "fuel"
  | "education"
  | "medical"
  | "savings"
  | "personal-loan"
  | "home-loan"
  | "gold-loan"
  | "repayment"
  | "transfer"
  | "family-contribution"
  | "calendar"
  | "forecast"
  | "reports"
  | "reconciliation"
  | "secure-backup";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function baseProps(size = 20, props?: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  };
}

/**
 * Cohesive original Offdue 24x24 category & financial domain SVG icon system.
 * Uses restrained botanical mint / champagne-gold accent fills with uniform 1.75 stroke.
 */
export function DomainIcon({
  name,
  size = 20,
  ...rest
}: { name: CategoryIconId; size?: number } & IconProps) {
  const p = baseProps(size, rest);
  switch (name) {
    case "income":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" fill="var(--green-soft)" fillOpacity="0.65" stroke="none" />
          <path d="M12 16.5V7.5" />
          <path d="M8.5 11L12 7.5L15.5 11" />
          <path d="M7.5 17.5H16.5" strokeOpacity="0.55" />
        </svg>
      );
    case "cash":
      return (
        <svg {...p}>
          <rect x="3" y="6" width="18" height="12" rx="3" fill="var(--green-soft)" fillOpacity="0.55" />
          <circle cx="12" cy="12" r="2.7" />
          <path d="M6.5 9.5V9.51M17.5 14.5V14.51" strokeWidth="2.2" />
        </svg>
      );
    case "bank":
      return (
        <svg {...p}>
          <path d="M3.5 9.5L12 4L20.5 9.5H3.5Z" fill="var(--green-soft)" fillOpacity="0.6" />
          <path d="M6.5 10V17M10.2 10V17M13.8 10V17M17.5 10V17" />
          <path d="M4 19.5H20" />
        </svg>
      );
    case "upi":
      return (
        <svg {...p}>
          <rect x="4" y="4" width="16" height="16" rx="4" fill="var(--green-soft)" fillOpacity="0.5" stroke="none" />
          <path d="M7 15.5L11.5 6.5L13.5 12L17 8.5L12.5 17.5L10.5 12L7 15.5Z" />
        </svg>
      );
    case "household":
      return (
        <svg {...p}>
          <path d="M4 11L12 4.5L20 11V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19V11Z" fill="var(--green-soft)" fillOpacity="0.45" />
          <path d="M9.5 20.5V14H14.5V20.5" />
        </svg>
      );
    case "groceries":
      return (
        <svg {...p}>
          <path d="M5.5 9.5H18.5L17.2 18.5A2 2 0 0 1 15.2 20H8.8A2 2 0 0 1 6.8 18.5L5.5 9.5Z" fill="var(--green-soft)" fillOpacity="0.55" />
          <path d="M9 9.5C9 6.8 10.3 5 12 5C13.7 5 15 6.8 15 9.5" />
          <path d="M9.5 14H14.5" strokeOpacity="0.65" />
        </svg>
      );
    case "electricity":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" fill="var(--warn-soft)" stroke="none" />
          <path d="M13 4L6.8 13H12L11 20L17.2 11H12L13 4Z" />
        </svg>
      );
    case "fuel":
      return (
        <svg {...p}>
          <path d="M5 19.5V6.5A2 2 0 0 1 7 4.5H12.5A2 2 0 0 1 14.5 6.5V19.5" fill="var(--muted)" />
          <path d="M3.5 19.5H16" />
          <path d="M7.5 8H12V11.5H7.5V8Z" />
          <path d="M14.5 9H17A2 2 0 0 1 19 11V16A1.5 1.5 0 0 0 20.5 17.5" />
          <path d="M17.5 5.5L20 8" />
        </svg>
      );
    case "education":
      return (
        <svg {...p}>
          <path d="M3.5 9.5L12 5L20.5 9.5L12 14L3.5 9.5Z" fill="var(--green-soft)" fillOpacity="0.6" />
          <path d="M6.8 11.4V16C6.8 17.5 9.2 19 12 19C14.8 19 17.2 17.5 17.2 16V11.4" />
          <path d="M20.5 9.5V14.8" />
        </svg>
      );
    case "medical":
      return (
        <svg {...p}>
          <rect x="4" y="5" width="16" height="14" rx="3.5" fill="var(--danger-soft)" fillOpacity="0.7" />
          <path d="M12 8.5V15.5M8.5 12H15.5" />
        </svg>
      );
    case "savings":
      return (
        <svg {...p}>
          <path d="M12 20V11" />
          <path d="M12 12C12 8.4 14.8 5.5 18.5 5.5C18.5 9.2 15.6 12 12 12Z" fill="var(--green-soft)" />
          <path d="M12 14C12 11 9.8 8.5 6.5 8.5C6.5 11.5 8.8 14 12 14Z" fill="var(--green-soft)" />
          <path d="M7.5 20H16.5" />
        </svg>
      );
    case "personal-loan":
      return (
        <svg {...p}>
          <rect x="4.5" y="3.5" width="15" height="17" rx="3" fill="var(--muted)" />
          <path d="M8.5 8.5H15.5M8.5 12H15.5M8.5 15.5H12.5" />
          <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case "home-loan":
      return (
        <svg {...p}>
          <path d="M3.5 11L12 4.5L20.5 11V19.5H3.5V11Z" fill="var(--green-soft)" fillOpacity="0.45" />
          <circle cx="12" cy="13.5" r="2.6" />
          <path d="M12 16.1V19.5" />
        </svg>
      );
    case "gold-loan":
      return (
        <svg {...p}>
          <path d="M6.5 6.5H17.5L20.5 10.5L12 19.5L3.5 10.5L6.5 6.5Z" fill="var(--gold-soft)" stroke="var(--gold-ink)" />
          <path d="M3.5 10.5H20.5M9.5 6.5L8.2 10.5L12 19.5L15.8 10.5L14.5 6.5" stroke="var(--gold-ink)" strokeOpacity="0.65" />
        </svg>
      );
    case "repayment":
      return (
        <svg {...p}>
          <path d="M19.5 12A7.5 7.5 0 1 1 16.8 6.3" stroke="currentColor" />
          <path d="M9 12.2L11.2 14.4L19.2 6.4" />
        </svg>
      );
    case "transfer":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" fill="var(--muted)" stroke="none" />
          <path d="M7.5 9.5H16.5M14 7L16.5 9.5L14 12" />
          <path d="M16.5 14.5H7.5M10 12L7.5 14.5L10 17" />
        </svg>
      );
    case "family-contribution":
      return (
        <svg {...p}>
          <circle cx="9" cy="9" r="3" fill="var(--green-soft)" />
          <circle cx="15.8" cy="10" r="2.3" />
          <path d="M3.8 18.5C4.5 15.2 6.5 13.8 9 13.8C11.5 13.8 13.5 15.2 14.2 18.5" />
          <path d="M14.5 14.5C16.8 14.5 19.2 15.5 20.2 18.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...p}>
          <rect x="3.5" y="5.5" width="17" height="15" rx="3" fill="var(--muted)" />
          <path d="M3.5 10H20.5M8 3.5V7M16 3.5V7" />
          <circle cx="12" cy="14.8" r="1.6" fill="var(--green)" stroke="none" />
        </svg>
      );
    case "forecast":
      return (
        <svg {...p}>
          <path d="M4 18.5H20" strokeOpacity="0.4" />
          <path d="M4.5 15.5L9.5 11L13.5 13.2L19.5 6.8" />
          <path d="M15.8 6.8H19.5V10.5" />
          <circle cx="9.5" cy="11" r="1.4" fill="var(--green-soft)" />
        </svg>
      );
    case "reports":
      return (
        <svg {...p}>
          <rect x="4" y="12.5" width="3.8" height="7" rx="1.2" fill="var(--muted)" />
          <rect x="10.1" y="8" width="3.8" height="11.5" rx="1.2" fill="var(--green-soft)" />
          <rect x="16.2" y="4.5" width="3.8" height="15" rx="1.2" fill="var(--muted)" />
        </svg>
      );
    case "reconciliation":
      return (
        <svg {...p}>
          <path d="M4.5 12A7.5 7.5 0 0 1 17.5 6.8L19.5 9" />
          <path d="M19.5 12A7.5 7.5 0 0 1 6.5 17.2L4.5 15" />
          <path d="M19.5 5.2V9H15.7M4.5 18.8V15H8.3" />
          <circle cx="12" cy="12" r="1.6" fill="var(--warn)" stroke="none" />
        </svg>
      );
    case "secure-backup":
      return (
        <svg {...p}>
          <path d="M12 3.5L19 6.5V11.8C19 16.2 15.9 19.3 12 20.5C8.1 19.3 5 16.2 5 11.8V6.5L12 3.5Z" fill="var(--green-soft)" fillOpacity="0.65" />
          <rect x="9.5" y="11" width="5" height="4.2" rx="1" />
          <path d="M10.5 11V9.6A1.5 1.5 0 0 1 13.5 9.6V11" />
        </svg>
      );
  }
}

export function accountTypeIconName(type: AccountType): CategoryIconId {
  switch (type) {
    case "cash":
      return "cash";
    case "bank":
      return "bank";
    case "upi":
      return "upi";
    case "savings":
      return "savings";
    default:
      return "household";
  }
}

export function loanTypeIconName(type: LoanType): CategoryIconId {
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

export function categoryIconName(category?: string): CategoryIconId {
  const c = (category ?? "").toLowerCase();
  if (c.includes("grocer") || c.includes("food")) return "groceries";
  if (c.includes("electric")) return "electricity";
  if (c.includes("gas") || c.includes("fuel") || c.includes("transport")) return "fuel";
  if (c.includes("educat") || c.includes("college") || c.includes("tuition")) return "education";
  if (c.includes("medic") || c.includes("health")) return "medical";
  if (c.includes("gold")) return "gold-loan";
  if (c.includes("contribution")) return "family-contribution";
  if (c.includes("salary") || c.includes("pension") || c.includes("income")) return "income";
  if (c.includes("transfer")) return "transfer";
  if (c.includes("saving") || c.includes("goal")) return "savings";
  if (c.includes("loan") || c.includes("repay")) return "repayment";
  return "household";
}

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  RefreshCw,
  XCircle,
} from "lucide-react";

export type BadgeTone = "positive" | "pending" | "danger" | "neutral" | "gold" | "info";

const ICONS = {
  confirmed: CheckCircle2,
  paid: CheckCircle2,
  completed: CheckCircle2,
  closed: Lock,
  pending: Clock,
  overdue: AlertTriangle,
  rejected: XCircle,
  reconciliation: RefreshCw,
  unknown: HelpCircle,
  neutral: Clock,
} as const;

export function StatusBadge({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof ICONS;
}) {
  const Icon = icon ? ICONS[icon] : null;
  return (
    <span className={`badge badge-${tone}`}>
      {Icon ? <Icon size={13} strokeWidth={2} aria-hidden="true" /> : null}
      <span>{label}</span>
    </span>
  );
}

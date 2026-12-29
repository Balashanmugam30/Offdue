import { AppShell } from "@/components/app-shell";
import { LoansView } from "@/components/pages/loans-view";

export default function LoansPage() {
  return (
    <AppShell title="Loans" eyebrow="Principal, interest & repayment history">
      <LoansView />
    </AppShell>
  );
}

import { AppShell } from "@/components/app-shell";
import { MoneyView } from "@/components/pages/money-view";

export default function MoneyPage() {
  return (
    <AppShell title="Money" eyebrow="Accounts, ledger & transfers">
      <MoneyView />
    </AppShell>
  );
}

import { AppShell } from "@/components/app-shell";
import { GoldVaultView } from "@/components/pages/gold-vault-view";

export default function GoldVaultPage() {
  return (
    <AppShell title="Gold Vault" eyebrow="Pledged jewellery & verified quotes">
      <GoldVaultView />
    </AppShell>
  );
}

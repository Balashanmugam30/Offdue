import { AppShell } from "@/components/app-shell";
import { FamilyView } from "@/components/pages/family-view";

export default function FamilyPage() {
  return (
    <AppShell title="Family" eyebrow="Household profiles, contributions & budget">
      <FamilyView />
    </AppShell>
  );
}

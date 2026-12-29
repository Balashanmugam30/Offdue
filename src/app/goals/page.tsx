import { AppShell } from "@/components/app-shell";
import { GoalsView } from "@/components/pages/goals-view";

export default function GoalsPage() {
  return (
    <AppShell title="Goals" eyebrow="Savings earmarks & education milestones">
      <GoalsView />
    </AppShell>
  );
}

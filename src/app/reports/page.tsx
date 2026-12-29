import { AppShell } from "@/components/app-shell";
import { ReportsView } from "@/components/pages/reports-view";

export default function ReportsPage() {
  return (
    <AppShell title="Reports" eyebrow="Analytics, drill-downs & CSV exports">
      <ReportsView />
    </AppShell>
  );
}

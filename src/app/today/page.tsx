import { AppShell } from "@/components/app-shell";
import { TodayView } from "@/components/pages/today-view";

export default function TodayPage() {
  return (
    <AppShell title="Today">
      <TodayView />
    </AppShell>
  );
}

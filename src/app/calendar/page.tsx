import { AppShell } from "@/components/app-shell";
import { CalendarView } from "@/components/pages/calendar-view";

export default function CalendarPage() {
  return (
    <AppShell title="Calendar" eyebrow="Scheduled dues & payment reminders">
      <CalendarView />
    </AppShell>
  );
}

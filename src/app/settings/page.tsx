import { AppShell } from "@/components/app-shell";
import { SettingsView } from "@/components/pages/settings-view";

export default function SettingsPage() {
  return (
    <AppShell title="Settings" eyebrow="Profile, appearance, sync & exports">
      <SettingsView />
    </AppShell>
  );
}

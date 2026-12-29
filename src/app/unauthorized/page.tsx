import { AppShell } from "@/components/app-shell";
import { UnauthorizedView } from "@/components/pages/unauthorized-view";

export default function UnauthorizedPage() {
  return (
    <AppShell title="Access unavailable" eyebrow="Workspace authorization" requireAuth={false}>
      <UnauthorizedView />
    </AppShell>
  );
}

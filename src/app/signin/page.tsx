import { AppShell } from "@/components/app-shell";
import { SignInView } from "@/components/pages/signin-view";

export default function SignInPage() {
  return (
    <AppShell title="Sign in" eyebrow="Private family workspace" requireAuth={false}>
      <SignInView />
    </AppShell>
  );
}

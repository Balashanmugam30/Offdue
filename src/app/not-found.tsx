import Link from "next/link";
import { AppShell } from "@/components/app-shell";

export default function NotFound() {
  return (
    <AppShell title="Page not found" eyebrow="Offdue" requireAuth={false}>
      <section className="card page-card">
        <h2 className="section-title">We could not find that page</h2>
        <p className="muted">
          Check the link or return to your workspace overview.
        </p>
        <div className="form-actions-left mt-16">
          <Link href="/today" className="btn-primary">
            Return to Today
          </Link>
        </div>
      </section>
    </AppShell>
  );
}

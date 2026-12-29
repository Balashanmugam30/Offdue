"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { AccountDetailView } from "@/components/pages/account-detail-view";

function AccountDetailClient() {
  const params = useParams<{ accountId: string }>();
  const accountId = decodeURIComponent(params.accountId ?? "");
  return <AccountDetailView accountId={accountId} />;
}

export default function AccountDetailPage() {
  return (
    <AppShell title="Account detail" eyebrow="Derived balance & ledger">
      <Suspense fallback={<div className="card page-card">Loading account...</div>}>
        <AccountDetailClient />
      </Suspense>
    </AppShell>
  );
}

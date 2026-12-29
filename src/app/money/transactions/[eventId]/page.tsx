"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { TransactionDetailView } from "@/components/pages/transaction-detail-view";

function TransactionDetailClient() {
  const params = useParams<{ eventId: string }>();
  const eventId = decodeURIComponent(params.eventId ?? "");
  return <TransactionDetailView eventId={eventId} />;
}

export default function TransactionDetailPage() {
  return (
    <AppShell title="Transaction detail" eyebrow="Immutable ledger event">
      <Suspense fallback={<div className="card page-card">Loading event...</div>}>
        <TransactionDetailClient />
      </Suspense>
    </AppShell>
  );
}

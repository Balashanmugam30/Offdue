"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { GoldLoanDetailView } from "@/components/pages/gold-loan-detail-view";

function GoldLoanDetailClient() {
  const params = useParams<{ loanId: string }>();
  const loanId = decodeURIComponent(params.loanId ?? "");
  return <GoldLoanDetailView loanId={loanId} />;
}

export default function GoldLoanDetailPage() {
  return (
    <AppShell title="Gold pledge detail" eyebrow="Gold Vault">
      <Suspense fallback={<div className="card page-card">Loading gold pledge...</div>}>
        <GoldLoanDetailClient />
      </Suspense>
    </AppShell>
  );
}

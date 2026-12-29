"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { LoanDetailView } from "@/components/pages/loan-detail-view";

function LoanDetailClient() {
  const params = useParams<{ loanId: string }>();
  const loanId = decodeURIComponent(params.loanId ?? "");
  return <LoanDetailView loanId={loanId} />;
}

export default function LoanDetailPage() {
  return (
    <AppShell title="Loan detail" eyebrow="Principal, interest & payments">
      <Suspense fallback={<div className="card page-card">Loading loan...</div>}>
        <LoanDetailClient />
      </Suspense>
    </AppShell>
  );
}

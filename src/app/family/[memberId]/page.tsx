"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { FamilyMemberDetailView } from "@/components/pages/family-member-detail-view";

function FamilyMemberDetailClient() {
  const params = useParams<{ memberId: string }>();
  const memberId = decodeURIComponent(params.memberId ?? "");
  return <FamilyMemberDetailView memberId={memberId} />;
}

export default function FamilyMemberDetailPage() {
  return (
    <AppShell title="Member detail" eyebrow="Household profile">
      <Suspense fallback={<div className="card page-card">Loading profile...</div>}>
        <FamilyMemberDetailClient />
      </Suspense>
    </AppShell>
  );
}

"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { GoalDetailView } from "@/components/pages/goal-detail-view";

function GoalDetailClient() {
  const params = useParams<{ goalId: string }>();
  const goalId = decodeURIComponent(params.goalId ?? "");
  return <GoalDetailView goalId={goalId} />;
}

export default function GoalDetailPage() {
  return (
    <AppShell title="Goal detail" eyebrow="Earmarked savings & milestones">
      <Suspense fallback={<div className="card page-card">Loading goal...</div>}>
        <GoalDetailClient />
      </Suspense>
    </AppShell>
  );
}

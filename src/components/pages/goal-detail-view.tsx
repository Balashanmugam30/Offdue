"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Plus } from "lucide-react";
import {
  decimalRupeesToPaise,
  formatShortDate,
  newEventId,
} from "@/lib/finance/primitives";
import {
  createGoalMilestone,
  removeGoalMilestone,
  updateGoalMetadata,
} from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { CompletionMoment } from "@/components/ui/completion-badge";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function GoalDetailView({ goalId }: { goalId: string }) {
  const { client, user, isAdmin, workspaceId, goalSummaries, goalMilestones, openQuickAdd, pushToast } = useOffdue();

  const summary = useMemo(
    () => goalSummaries.find((g) => g.goal.goalId === goalId),
    [goalSummaries, goalId]
  );

  const [msOpen, setMsOpen] = useState(false);
  const [msLabel, setMsLabel] = useState("");
  const [msAmount, setMsAmount] = useState("");
  const [msDate, setMsDate] = useState("");
  const [msError, setMsError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!summary) {
    return (
      <section className="card page-card">
        <Link href="/goals" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Goals
        </Link>
        <div className="empty mt-16"><strong>Goal not found</strong></div>
      </section>
    );
  }

  const { goal } = summary;

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || busy) return;
    setMsError(null);
    if (!msLabel.trim() || !msAmount.trim()) {
      setMsError("Milestone label and amount are required.");
      return;
    }
    setBusy(true);
    try {
      const amountPaise = decimalRupeesToPaise(msAmount.trim());
      if (amountPaise <= 0) {
        setMsError("Amount must be greater than zero.");
        setBusy(false);
        return;
      }
      // Write to normalized milestones subcollection so EVERY milestone is rules-validated.
      const res = await createGoalMilestone(client.db, workspaceId, goalId, user.uid, {
        milestoneId: newEventId(),
        label: msLabel.trim(),
        amountPaise,
        dueDate: msDate,
        paidEventId: "",
      });
      setBusy(false);
      if (!res.ok) {
        setMsError(res.message);
        return;
      }
      setMsOpen(false);
      setMsLabel("");
      setMsAmount("");
      setMsDate("");
      pushToast("positive", "Milestone added (validated subcollection record).");
    } catch (err) {
      setMsError(err instanceof Error ? err.message : "Invalid amount.");
      setBusy(false);
    }
  };

  const handleDeleteSubMilestone = async (milestoneId: string) => {
    if (!client || !isAdmin || busy) return;
    setBusy(true);
    const res = await removeGoalMilestone(client.db, workspaceId, goalId, milestoneId);
    setBusy(false);
    if (!res.ok) pushToast("danger", res.message);
    else pushToast("neutral", "Milestone removed.");
  };

  const subMilestoneIds = new Set(
    goalMilestones.filter((m) => m.goalId === goalId).map((m) => m.milestoneId)
  );

  const toggleGoalComplete = async () => {
    if (!client || busy) return;
    setBusy(true);
    const nextStatus = goal.status === "completed" ? "active" : "completed";
    const res = await updateGoalMetadata(client.db, workspaceId, goalId, {
      status: nextStatus,
    });
    setBusy(false);
    if (!res.ok) pushToast("danger", res.message);
    else pushToast("positive", nextStatus === "completed" ? "Goal marked complete." : "Goal reopened.");
  };

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <Link href="/goals" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Goals
        </Link>
        <div className="action-row">
          <button
            type="button"
            className="btn-primary"
            onClick={() => openQuickAdd({ action: "goal-allocation", goalId })}
          >
            Allocate savings
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => openQuickAdd({ action: "goal-withdrawal", goalId })}
          >
            Withdraw earmark
          </button>
          <button type="button" className="pill" disabled={busy} onClick={() => void toggleGoalComplete()}>
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{goal.status === "completed" ? "Reopen" : "Mark complete"}</span>
          </button>
        </div>
      </div>

      {goal.status === "completed" ? (
        <CompletionMoment
          label="Savings goal marked complete"
          detail={goal.name}
        />
      ) : null}

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">{goal.name}</h2>
            <p className="section-sub">
              {goal.goalType}
              {goal.targetDate ? ` · Target date ${formatShortDate(goal.targetDate)}` : ""}
            </p>
          </div>
          <StatusBadge label={goal.status} tone={goal.status === "completed" ? "positive" : "info"} />
        </div>

        <div className="grid-3 mt-16">
          <div className="subcard">
            <div className="metric-label">Earmarked balance</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.netEarmarkedPaise} signed={summary.netEarmarkedPaise < 0} />
            </div>
          </div>
          <div className="subcard">
            <div className="metric-label">Remaining to target</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.remainingPaise} unknownLabel="Open-ended" />
            </div>
          </div>
          <div className="subcard">
            <div className="metric-label">Required monthly pace</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.requiredMonthlyPaise} unknownLabel="Not calculable" />
            </div>
          </div>
        </div>

        {summary.progressPercent !== null ? (
          <div className="progress-wrap mt-16">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${summary.progressPercent}%` }} />
            </div>
            <span className="small-text muted tabular-nums">{summary.progressPercent}% of target earmarked</span>
          </div>
        ) : null}
      </section>

      <section className="section-grid">
        <article className="card">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">Payment milestones ({goal.milestones.length})</h2>
              <p className="section-sub">New milestones are stored individually in a rules-validated subcollection.</p>
            </div>
            <button type="button" className="pill" onClick={() => setMsOpen(true)}>
              <Plus size={15} aria-hidden="true" />
              <span>Add milestone</span>
            </button>
          </div>
          {goal.milestones.length === 0 ? (
            <div className="empty">No milestones added yet.</div>
          ) : (
            <div className="dues">
              {goal.milestones.map((ms) => (
                <div key={ms.id} className="due">
                  <div>
                    <b>{ms.label}</b>
                    <small>{ms.dueDate ? formatShortDate(ms.dueDate) : "Date unknown"}</small>
                  </div>
                  <div className="row-end">
                    <MoneyValue paise={ms.amountPaise} />
                    <StatusBadge
                      label={ms.paidEventId ? "Paid" : "Planned"}
                      tone={ms.paidEventId ? "positive" : "pending"}
                    />
                    {isAdmin && subMilestoneIds.has(ms.id) ? (
                      <button
                        type="button"
                        className="pill"
                        disabled={busy}
                        onClick={() => void handleDeleteSubMilestone(ms.id)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="card">
          <h2 className="section-title">Earmark history ({summary.relatedEvents.length})</h2>
          {summary.relatedEvents.length === 0 ? (
            <div className="empty">No allocations or withdrawals recorded yet.</div>
          ) : (
            <div className="dues">
              {summary.relatedEvents.map((ev) => (
                <Link
                  key={ev.eventId}
                  href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                  className="due due-link"
                >
                  <div>
                    <b>{ev.effectiveType === "goal-withdrawal" ? "Withdrawal" : "Allocation"}</b>
                    <small>{formatShortDate(ev.occurredDate)}</small>
                  </div>
                  <MoneyValue paise={ev.amountPaise} />
                </Link>
              ))}
            </div>
          )}
        </article>
      </section>

      <Modal
        open={msOpen}
        onClose={() => setMsOpen(false)}
        title="Add goal milestone"
        description="Track separate tuition semesters or staged payment deadlines."
        variant="dialog"
      >
        <form onSubmit={handleAddMilestone} className="form-stack">
          {msError ? <div className="alert alert-danger" role="alert">{msError}</div> : null}
          <label className="field">
            <span>Label</span>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="e.g. Semester 2 Fees"
              value={msLabel}
              onChange={(e) => setMsLabel(e.target.value)}
            />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Amount (₹)</span>
              <input
                type="text"
                inputMode="decimal"
                required
                value={msAmount}
                onChange={(e) => setMsAmount(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Due date (optional)</span>
              <input type="date" value={msDate} onChange={(e) => setMsDate(e.target.value)} />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setMsOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Adding..." : "Add milestone"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

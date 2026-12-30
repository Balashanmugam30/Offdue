"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import {
  decimalRupeesToPaise,
  formatShortDate,
  newEventId,
} from "@/lib/finance/primitives";
import type { GoalType } from "@/lib/finance/types";
import { createGoal } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { DomainIcon } from "@/components/icons/category-icons";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  savings: "Savings goal",
  education: "College / education",
  "emergency-optional": "Optional buffer",
  "gold-redemption": "Gold redemption",
  other: "Other goal",
};

export function GoalsView() {
  const {
    client,
    user,
    workspaceId,
    accounts,
    goalSummaries,
    cashPosition,
    householdMembers,
    openQuickAdd,
    pushToast,
  } = useOffdue();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [goalType, setGoalType] = useState<GoalType>("savings");
  const [targetStr, setTargetStr] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [linkedAccountId, setLinkedAccountId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || busy) return;
    setError(null);
    if (!name.trim()) {
      setError("Goal name is required.");
      return;
    }
    setBusy(true);
    try {
      const targetAmountPaise = targetStr.trim() ? decimalRupeesToPaise(targetStr.trim()) : null;
      if (targetAmountPaise !== null && targetAmountPaise <= 0) {
        setError("Target amount must be greater than zero.");
        setBusy(false);
        return;
      }
      const res = await createGoal(client.db, workspaceId, user.uid, {
        goalId: newEventId(),
        name: name.trim(),
        goalType,
        targetAmountPaise,
        targetDate,
        responsibleMemberId: memberId,
        linkedAccountId,
        status: "active",
        milestones: [],
        notes: notes.trim(),
      });
      setBusy(false);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setOpen(false);
      setName("");
      setTargetStr("");
      setTargetDate("");
      setNotes("");
      pushToast("positive", `Created goal "${name.trim()}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid target amount.");
      setBusy(false);
    }
  };

  return (
    <div className="stack-lg">
      <div className="alert alert-info">
        Savings allocations earmark part of your recorded cash without subtracting it twice. Emergency funds are completely optional and never auto-created.
      </div>

      <section className="grid-3">
        <article className="card">
          <div className="metric-label"><span>Total recorded cash</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={accounts.length > 0 ? cashPosition.totalRecordedCashPaise : null} unknownLabel="No accounts" />
          </div>
          <div className="metric-note">Sum of account balances</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Earmarked savings</span></div>
          <div className="metric metric-sm"><MoneyValue paise={cashPosition.totalEarmarkedSavingsPaise} /></div>
          <div className="metric-note">Allocated across active goals</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Unallocated available cash</span></div>
          <div className="metric metric-sm">
            <MoneyValue
              paise={accounts.length > 0 ? cashPosition.unallocatedAvailableCashPaise : null}
              signed={cashPosition.overEarmarked}
              unknownLabel="No accounts"
            />
          </div>
          <div className="metric-note">
            {cashPosition.overEarmarked
              ? "Earmarks exceed recorded cash — review goals"
              : "Recorded cash minus earmarked savings"}
          </div>
        </article>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Goals &amp; education milestones</h2>
            <p className="section-sub">Track college tuition milestones, savings targets, or gold redemption funds.</p>
          </div>
          <div className="action-row">
            <button type="button" className="pill" onClick={() => openQuickAdd({ action: "goal-allocation" })}>
              Allocate savings
            </button>
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Add goal</span>
            </button>
          </div>
        </div>

        {goalSummaries.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind="no-goals" size={64} />
            <div>
              <strong>No goals created yet</strong>
              Add a savings or college fee goal to plan milestones and earmark funds cleanly.
            </div>
          </div>
        ) : (
          <div className="grid-cards mt-16">
            {goalSummaries.map((gs) => (
              <Link
                key={gs.goal.goalId}
                href={`/goals/${encodeURIComponent(gs.goal.goalId)}`}
                className="subcard subcard-link row-enter"
              >
                <div className="card-head-row">
                  <div className="row-start">
                    <span className="domain-tile">
                      <DomainIcon name={gs.goal.goalType === "education" ? "education" : "savings-allocation"} size={18} />
                    </span>
                    <div>
                      <strong>{gs.goal.name}</strong>
                      <div className="muted small-text">
                        {GOAL_TYPE_LABELS[gs.goal.goalType]}
                        {gs.goal.milestones.length > 0 ? ` · ${gs.goal.milestones.length} milestones` : ""}
                      </div>
                    </div>
                  </div>
                  <StatusBadge
                    label={gs.goal.status}
                    tone={gs.goal.status === "completed" ? "positive" : "info"}
                  />
                </div>
                <div className="metric metric-sm mt-12">
                  <MoneyValue paise={gs.netEarmarkedPaise} signed={gs.netEarmarkedPaise < 0} />
                </div>
                <div className="metric-note tabular-nums">
                  Target: <MoneyValue paise={gs.goal.targetAmountPaise} unknownLabel="Open-ended" />
                  {gs.goal.targetDate ? ` · Due ${formatShortDate(gs.goal.targetDate)}` : ""}
                </div>
                {gs.progressPercent !== null ? (
                  <div className="progress-wrap mt-12">
                    <div className="progress-track" aria-label={`Goal progress ${gs.progressPercent}%`}>
                      <div className="progress-fill" style={{ width: `${gs.progressPercent}%` }} />
                    </div>
                    <span className="small-text muted tabular-nums">
                      {gs.progressPercent}% earmarked
                      {gs.requiredMonthlyPaise !== null
                        ? ` · Need ₹${(gs.requiredMonthlyPaise / 100).toFixed(0)}/mo`
                        : ""}
                    </span>
                  </div>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add savings or education goal"
        description="Targets are planning figures; allocations are recorded as immutable ledger earmarks."
        variant="dialog"
      >
        <form onSubmit={handleCreateGoal} className="form-stack">
          {error ? <div className="alert alert-danger" role="alert">{error}</div> : null}
          <div className="form-grid">
            <label className="field">
              <span>Goal name</span>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g. College Term Fees"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Goal type</span>
              <select value={goalType} onChange={(e) => setGoalType(e.target.value as GoalType)}>
                {Object.entries(GOAL_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Target amount (₹, optional)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="Blank if flexible"
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Target date (optional)</span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Linked account (optional)</span>
              <select value={linkedAccountId} onChange={(e) => setLinkedAccountId(e.target.value)}>
                <option value="">Any / unlinked</option>
                {accounts.filter((a) => a.active).map((a) => (
                  <option key={a.accountId} value={a.accountId}>{a.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Responsible member (optional)</span>
              <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                <option value="">Shared</option>
                {householdMembers.filter((m) => m.active).map((m) => (
                  <option key={m.memberId} value={m.memberId}>{m.displayName}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="field">
            <span>Notes (optional)</span>
            <textarea rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Creating..." : "Create goal"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

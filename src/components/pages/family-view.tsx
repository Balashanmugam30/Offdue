"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, UserPlus } from "lucide-react";
import {
  decimalRupeesToPaise,
  formatMonthLabel,
  newEventId,
} from "@/lib/finance/primitives";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type ObligationDirection,
  type ObligationFrequency,
} from "@/lib/finance/types";
import {
  createObligation,
  updateObligation,
  upsertHouseholdMember,
} from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { categoryIconName, DomainIcon } from "@/components/icons/category-icons";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function FamilyView() {
  const {
    client,
    user,
    isAdmin,
    workspaceId,
    householdMembers,
    obligations,
    memberContributions,
    monthlySummary,
    currentMonthKey,
    memberNameMap,
    pushToast,
  } = useOffdue();

  // Add household member modal
  const [memOpen, setMemOpen] = useState(false);
  const [memName, setMemName] = useState("");
  const [memRelation, setMemRelation] = useState("Parent");
  const [memContributionKnown, setMemContributionKnown] = useState(false);
  const [memExpected, setMemExpected] = useState("");
  const [memNotes, setMemNotes] = useState("");
  const [memError, setMemError] = useState<string | null>(null);
  const [memBusy, setMemBusy] = useState(false);

  // Add obligation modal
  const [obOpen, setObOpen] = useState(false);
  const [obName, setObName] = useState("");
  const [obDirection, setObDirection] = useState<ObligationDirection>("expense");
  const [obCategory, setObCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [obAmount, setObAmount] = useState("");
  const [obFreq, setObFreq] = useState<ObligationFrequency>("monthly");
  const [obDueDay, setObDueDay] = useState("");
  const [obNextDate, setObNextDate] = useState("");
  const [obMemberId, setObMemberId] = useState("");
  const [obError, setObError] = useState<string | null>(null);
  const [obBusy, setObBusy] = useState(false);

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || !isAdmin || memBusy) return;
    setMemError(null);
    if (!memName.trim()) {
      setMemError("Member display name is required.");
      return;
    }
    setMemBusy(true);
    try {
      const expectedPaise =
        memContributionKnown && memExpected.trim()
          ? decimalRupeesToPaise(memExpected.trim())
          : 0;
      const res = await upsertHouseholdMember(
        client.db,
        workspaceId,
        user.uid,
        {
          memberId: newEventId(),
          displayName: memName.trim(),
          relation: memRelation.trim() || "Family",
          expectedMonthlyContributionPaise: expectedPaise,
          contributionKnown: memContributionKnown,
          active: true,
          notes: memNotes.trim(),
        },
        true
      );
      setMemBusy(false);
      if (!res.ok) {
        setMemError(res.message);
        return;
      }
      setMemOpen(false);
      setMemName("");
      setMemExpected("");
      setMemNotes("");
      pushToast("positive", `Added household profile "${memName.trim()}".`);
    } catch (err) {
      setMemError(err instanceof Error ? err.message : "Invalid contribution amount.");
      setMemBusy(false);
    }
  };

  const handleSaveObligation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || obBusy) return;
    setObError(null);
    if (!obName.trim() || !obAmount.trim()) {
      setObError("Enter both obligation name and planned amount.");
      return;
    }
    setObBusy(true);
    try {
      const plannedAmountPaise = decimalRupeesToPaise(obAmount.trim());
      const dueDay = obDueDay.trim() ? Number(obDueDay.trim()) : null;
      if (dueDay !== null && (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31)) {
        setObError("Due day must be between 1 and 31.");
        setObBusy(false);
        return;
      }
      const res = await createObligation(client.db, workspaceId, user.uid, {
        obligationId: newEventId(),
        name: obName.trim(),
        category: obCategory,
        direction: obDirection,
        plannedAmountPaise,
        frequency: obFreq,
        dueDay,
        nextDueDate: obNextDate,
        responsibleMemberId: obMemberId,
        linkedLoanId: "",
        linkedGoalId: "",
        active: true,
        notes: "",
      });
      setObBusy(false);
      if (!res.ok) {
        setObError(res.message);
        return;
      }
      setObOpen(false);
      setObName("");
      setObAmount("");
      setObDueDay("");
      setObNextDate("");
      pushToast("positive", `Added planned ${obDirection === "expected-income" ? "income" : "obligation"} "${obName.trim()}".`);
    } catch (err) {
      setObError(err instanceof Error ? err.message : "Invalid amount.");
      setObBusy(false);
    }
  };

  const toggleObligationActive = async (obligationId: string, active: boolean) => {
    if (!client) return;
    const res = await updateObligation(client.db, workspaceId, obligationId, { active: !active });
    if (!res.ok) pushToast("danger", res.message);
    else pushToast("neutral", active ? "Paused planned item." : "Reactivated planned item.");
  };

  return (
    <div className="stack-lg">
      <section className="grid">
        <article className="card">
          <div className="metric-label"><span>Planned monthly obligations</span></div>
          <div className="metric metric-sm"><MoneyValue paise={monthlySummary.plannedExpensesPaise} /></div>
          <div className="metric-note">{formatMonthLabel(currentMonthKey)}</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Expected contributions</span></div>
          <div className="metric metric-sm">
            <MoneyValue
              paise={
                memberContributions.hasUnknownExpectedContribution &&
                memberContributions.totalExpectedContributionPaise === 0
                  ? null
                  : memberContributions.totalExpectedContributionPaise
              }
              unknownLabel="Variable / unknown"
            />
          </div>
          <div className="metric-note">
            {memberContributions.hasUnknownExpectedContribution ? "Includes variable members" : "Fixed monthly targets"}
          </div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Actual contributions received</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={memberContributions.totalActualContributionPaise} />
          </div>
          <div className="metric-note">Recorded as Family contribution income</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Household funding gap</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={memberContributions.householdFundingGapPaise} />
          </div>
          <div className="metric-note">Planned obligations minus actual income</div>
        </article>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Household members</h2>
            <p className="section-sub">
              Financial profiles are separate from app sign-in access. Not every household member needs a login.
            </p>
          </div>
          {isAdmin ? (
            <button type="button" className="btn-primary" onClick={() => setMemOpen(true)}>
              <UserPlus size={16} aria-hidden="true" />
              <span>Add member</span>
            </button>
          ) : null}
        </div>

        {memberContributions.members.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind="new-household" size={64} />
            <div>
              <strong>No household profiles added yet</strong>
              {isAdmin
                ? "Add profiles for family members to organize expected contributions and assigned bills."
                : "Ask the workspace administrator to add household profiles."}
            </div>
          </div>
        ) : (
          <div className="grid-cards mt-16">
            {memberContributions.members.map((mc) => (
              <Link
                key={mc.member.memberId}
                href={`/family/${encodeURIComponent(mc.member.memberId)}`}
                className="subcard subcard-link row-enter"
              >
                <div className="card-head-row">
                  <div className="row-start">
                    <span className="avatar" style={{ width: 34, height: 34, fontSize: 14 }}>
                      {mc.member.displayName.trim().charAt(0).toUpperCase() || "F"}
                    </span>
                    <div>
                      <strong>{mc.member.displayName}</strong>
                      <div className="muted small-text">{mc.member.relation}</div>
                    </div>
                  </div>
                  <StatusBadge
                    label={mc.member.active ? "Active" : "Inactive"}
                    tone={mc.member.active ? "positive" : "neutral"}
                  />
                </div>
                <dl className="compact-stats mt-12">
                  <div>
                    <dt>Expected</dt>
                    <dd>
                      <MoneyValue
                        paise={mc.member.contributionKnown ? mc.member.expectedMonthlyContributionPaise : null}
                        unknownLabel="Variable"
                      />
                    </dd>
                  </div>
                  <div>
                    <dt>Contributed</dt>
                    <dd><MoneyValue paise={mc.actualContributionPaise} /></dd>
                  </div>
                  <div>
                    <dt>Assigned bills</dt>
                    <dd>{mc.assignedObligations.length}</dd>
                  </div>
                </dl>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Monthly budget &amp; planned obligations</h2>
            <p className="section-sub">
              Planned items are never automatically recorded as paid transactions when due dates arrive.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setObOpen(true)}>
            <Plus size={16} aria-hidden="true" />
            <span>Add planned item</span>
          </button>
        </div>

        {obligations.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind="no-obligations" size={64} />
            <div>
              <strong>No recurring budget plans yet</strong>
              Add monthly groceries, utilities, education items, or expected income targets.
            </div>
          </div>
        ) : (
          <div className="dues">
            {obligations.map((ob) => (
              <div key={ob.obligationId} className="due row-enter">
                <div className="row-start">
                  <span className="domain-tile">
                    <DomainIcon name={categoryIconName(ob.category)} size={18} />
                  </span>
                  <div>
                    <b>{ob.name}</b>
                    <small>
                      {ob.direction === "expected-income" ? "Expected income" : "Planned expense"} ·{" "}
                      {ob.category} · {ob.frequency}
                      {ob.dueDay ? ` · Day ${ob.dueDay}` : ""}
                      {ob.responsibleMemberId ? ` · ${memberNameMap.get(ob.responsibleMemberId) ?? ""}` : ""}
                    </small>
                  </div>
                </div>
                <div className="row-end">
                  <MoneyValue paise={ob.plannedAmountPaise} />
                  <button
                    type="button"
                    className="pill"
                    onClick={() => void toggleObligationActive(ob.obligationId, ob.active)}
                  >
                    {ob.active ? "Active" : "Paused"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={memOpen}
        onClose={() => setMemOpen(false)}
        title="Add household member profile"
        description="This creates a financial profile only — it does not grant app login access."
        variant="dialog"
      >
        <form onSubmit={handleSaveMember} className="form-stack">
          {memError ? <div className="alert alert-danger" role="alert">{memError}</div> : null}
          <div className="form-grid">
            <label className="field">
              <span>Display name</span>
              <input
                type="text"
                required
                maxLength={80}
                value={memName}
                onChange={(e) => setMemName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Relation</span>
              <input
                type="text"
                required
                maxLength={40}
                value={memRelation}
                onChange={(e) => setMemRelation(e.target.value)}
              />
            </label>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={memContributionKnown}
              onChange={(e) => setMemContributionKnown(e.target.checked)}
            />
            <span>Fixed monthly expected contribution is known</span>
          </label>
          {memContributionKnown ? (
            <label className="field">
              <span>Expected monthly contribution (₹)</span>
              <input
                type="text"
                inputMode="decimal"
                value={memExpected}
                onChange={(e) => setMemExpected(e.target.value)}
              />
            </label>
          ) : null}
          <label className="field">
            <span>Notes (optional)</span>
            <textarea
              rows={2}
              maxLength={300}
              value={memNotes}
              onChange={(e) => setMemNotes(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setMemOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={memBusy}>
              {memBusy ? "Saving..." : "Save member"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={obOpen}
        onClose={() => setObOpen(false)}
        title="Add planned obligation or expected income"
        description="Separate planning expectations from actual paid ledger records."
        variant="dialog"
      >
        <form onSubmit={handleSaveObligation} className="form-stack">
          {obError ? <div className="alert alert-danger" role="alert">{obError}</div> : null}
          <div className="form-grid">
            <label className="field">
              <span>Name</span>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Groceries or Electricity"
                value={obName}
                onChange={(e) => setObName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Direction</span>
              <select
                value={obDirection}
                onChange={(e) => {
                  const dir = e.target.value as ObligationDirection;
                  setObDirection(dir);
                  setObCategory(dir === "expected-income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
                }}
              >
                <option value="expense">Planned expense</option>
                <option value="expected-income">Expected income</option>
              </select>
            </label>
            <label className="field">
              <span>Category</span>
              <select value={obCategory} onChange={(e) => setObCategory(e.target.value)}>
                {(obDirection === "expected-income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Planned amount (₹)</span>
              <input
                type="text"
                inputMode="decimal"
                required
                value={obAmount}
                onChange={(e) => setObAmount(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Frequency</span>
              <select value={obFreq} onChange={(e) => setObFreq(e.target.value as ObligationFrequency)}>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="one-time">One-time</option>
              </select>
            </label>
            <label className="field">
              <span>Due day (1–31, optional)</span>
              <input
                type="number"
                min={1}
                max={31}
                value={obDueDay}
                onChange={(e) => setObDueDay(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Next due date (optional)</span>
              <input
                type="date"
                value={obNextDate}
                onChange={(e) => setObNextDate(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Responsible member</span>
              <select value={obMemberId} onChange={(e) => setObMemberId(e.target.value)}>
                <option value="">Shared</option>
                {householdMembers.filter((m) => m.active).map((m) => (
                  <option key={m.memberId} value={m.memberId}>{m.displayName}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setObOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={obBusy}>
              {obBusy ? "Saving..." : "Save planned item"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

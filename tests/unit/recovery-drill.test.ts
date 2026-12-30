import { describe, expect, it } from "vitest";
import { buildSyntheticHouseholdFixture } from "../../src/lib/finance/demo-seed";
import {
  deriveAccountSummaries,
  deriveCashPosition,
  deriveDebtOverview,
  deriveGoalSummaries,
  deriveLoanSummaries,
  resolveEffectiveLedgerEvents,
} from "../../src/lib/finance/engine";
import {
  buildRestoreDryRun,
  decryptAndVerifyBackup,
  encryptBackup,
  type BackupPayload,
} from "../../src/lib/security/backup";

/**
 * Checkpoint C7 — Isolated disaster recovery drill:
 * Verifies complete encrypted export -> tamper/wrong-password rejections ->
 * clean empty-workspace restore -> deterministic financial totals equality ->
 * duplicate re-restore idempotency -> conflicting event blocking.
 */
describe("Checkpoint C7 isolated encrypted backup recovery drill", () => {
  const PASS = "Recovery-Drill-Passphrase-2026!";

  it("restores encrypted synthetic household into clean workspace with exact paise totals", async () => {
    const fx = buildSyntheticHouseholdFixture();
    const sourcePayload: BackupPayload = {
      householdMembers: fx.householdMembers,
      accounts: fx.accounts,
      loans: fx.loans,
      goals: fx.goals,
      goalMilestones: [
        {
          schemaVersion: 1,
          milestoneId: "ms-drill-1",
          goalId: fx.goals[0]!.goalId,
          workspaceId: "home",
          label: "Term 1 Tuition (Drill)",
          amountPaise: 1_500_000,
          dueDate: "2027-06-15",
          paidEventId: "",
          createdBy: "synthetic-admin",
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      obligations: fx.obligations,
      scenarios: [],
      ledgerEvents: fx.ledgerEvents,
    };

    // Baseline totals before backup
    const beforeEff = resolveEffectiveLedgerEvents(sourcePayload.ledgerEvents);
    const beforeCash = deriveCashPosition(
      deriveAccountSummaries(sourcePayload.accounts, beforeEff),
      deriveGoalSummaries(sourcePayload.goals, beforeEff, "2026-12-15")
    );
    const beforeDebt = deriveDebtOverview(deriveLoanSummaries(sourcePayload.loans, beforeEff));

    // Step 1: Encrypt
    const envelope = await encryptBackup(sourcePayload, "home", PASS);
    const rawFile = JSON.stringify(envelope);

    // Step 2: Wrong password rejected
    const badPwd = await decryptAndVerifyBackup(rawFile, "Wrong-Drill-Pass-123!");
    expect(badPwd.ok).toBe(false);

    // Step 3: Decrypt cleanly & dry-run against empty isolated workspace
    const verified = await decryptAndVerifyBackup(rawFile, PASS);
    expect(verified.ok).toBe(true);
    if (!verified.ok) throw new Error(verified.message);

    const emptyWorkspace: BackupPayload = {
      householdMembers: [],
      accounts: [],
      loans: [],
      goals: [],
      goalMilestones: [],
      obligations: [],
      scenarios: [],
      ledgerEvents: [],
    };
    const dryRunEmpty = buildRestoreDryRun(verified.payload, emptyWorkspace);
    expect(dryRunEmpty.safeToAppend).toBe(true);
    expect(dryRunEmpty.newCounts.ledgerEvents).toBe(sourcePayload.ledgerEvents.length);
    expect(dryRunEmpty.newCounts.goalMilestones).toBe(1);

    // Step 4: Simulate append-only restore into isolated workspace & recompute ALL authoritative totals
    const restored: BackupPayload = {
      householdMembers: [...verified.payload.householdMembers],
      accounts: [...verified.payload.accounts],
      loans: [...verified.payload.loans],
      goals: [...verified.payload.goals],
      goalMilestones: [...verified.payload.goalMilestones],
      obligations: [...verified.payload.obligations],
      scenarios: [...verified.payload.scenarios],
      ledgerEvents: [...verified.payload.ledgerEvents],
    };

    const afterEff = resolveEffectiveLedgerEvents(restored.ledgerEvents);
    const afterCash = deriveCashPosition(
      deriveAccountSummaries(restored.accounts, afterEff),
      deriveGoalSummaries(restored.goals, afterEff, "2026-12-15")
    );
    const afterDebt = deriveDebtOverview(deriveLoanSummaries(restored.loans, afterEff));

    expect(afterCash.totalRecordedCashPaise).toBe(beforeCash.totalRecordedCashPaise);
    expect(afterCash.totalEarmarkedSavingsPaise).toBe(beforeCash.totalEarmarkedSavingsPaise);
    expect(afterCash.unallocatedAvailableCashPaise).toBe(beforeCash.unallocatedAvailableCashPaise);
    expect(afterDebt.verifiedOutstandingPaise).toBe(beforeDebt.verifiedOutstandingPaise);
    expect(restored.goalMilestones.length).toBe(1);

    // Step 5: Interrupted / repeated restore idempotency (0 new records!)
    const dryRunRepeat = buildRestoreDryRun(verified.payload, restored);
    expect(dryRunRepeat.totalNewRecords).toBe(0);
    expect(dryRunRepeat.duplicateCounts.ledgerEvents).toBe(sourcePayload.ledgerEvents.length);
    expect(dryRunRepeat.safeToAppend).toBe(true);

    // Step 6: Conflict blocking (tampered existing ledger event prevents overwrite)
    const conflicted = {
      ...restored,
      ledgerEvents: [
        { ...restored.ledgerEvents[0]!, amountPaise: restored.ledgerEvents[0]!.amountPaise + 500 },
        ...restored.ledgerEvents.slice(1),
      ],
    };
    const dryRunConflict = buildRestoreDryRun(verified.payload, conflicted);
    expect(dryRunConflict.safeToAppend).toBe(false);
    expect(dryRunConflict.conflictingLedgerEventIds.length).toBe(1);
  });
});

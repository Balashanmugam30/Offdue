import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { readFile } from "node:fs/promises";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  collection,
  getDocs,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { beforeAll, afterAll, beforeEach, describe, it, expect } from "vitest";

const PROJECT_ID = "demo-offdue";
const WORKSPACE = "home";
const OTHER_WS = "other-ws";

let env: RulesTestEnvironment;

function baseEvent(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    eventId: "e1",
    workspaceId: WORKSPACE,
    type: "expense",
    amountPaise: 12500,
    actorUid: "member-a",
    occurredAt: Timestamp.fromDate(new Date("2026-12-10T06:30:00Z")),
    occurredDate: "2026-12-10",
    acceptedAt: serverTimestamp(),
    accountId: "acc-1",
    category: "Groceries",
    notes: "Synthetic test entry",
    ...overrides,
  };
}

function baseAccount(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    accountId: "acc-new",
    workspaceId: WORKSPACE,
    name: "Sample Bank",
    type: "bank",
    currency: "INR",
    responsibleMemberId: "",
    active: true,
    notes: "",
    createdBy: "admin-a",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function seedBaseWorkspace() {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const now = Timestamp.fromDate(new Date("2026-12-01T00:00:00Z"));

    await setDoc(doc(db, `workspaces/${WORKSPACE}`), {
      schemaVersion: 1,
      name: "Sample Household",
      currency: "INR",
      timezone: "Asia/Kolkata",
      createdBy: "admin-a",
      createdAt: now,
    });
    await setDoc(doc(db, `workspaces/${WORKSPACE}/members/admin-a`), {
      uid: "admin-a",
      displayName: "Admin Sample",
      role: "admin",
      active: true,
      updatedAt: now,
    });
    await setDoc(doc(db, `workspaces/${WORKSPACE}/members/member-a`), {
      uid: "member-a",
      displayName: "Member A Sample",
      role: "member",
      active: true,
      updatedAt: now,
    });
    await setDoc(doc(db, `workspaces/${WORKSPACE}/members/member-b`), {
      uid: "member-b",
      displayName: "Member B Sample",
      role: "member",
      active: true,
      updatedAt: now,
    });
    await setDoc(doc(db, `workspaces/${WORKSPACE}/members/inactive-u`), {
      uid: "inactive-u",
      displayName: "Inactive Sample",
      role: "member",
      active: false,
      updatedAt: now,
    });

    await setDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`), {
      schemaVersion: 1,
      accountId: "acc-1",
      workspaceId: WORKSPACE,
      name: "Sample Bank",
      type: "bank",
      currency: "INR",
      responsibleMemberId: "",
      active: true,
      notes: "",
      createdBy: "admin-a",
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-2`), {
      schemaVersion: 1,
      accountId: "acc-2",
      workspaceId: WORKSPACE,
      name: "Sample Cash",
      type: "cash",
      currency: "INR",
      responsibleMemberId: "",
      active: true,
      notes: "",
      createdBy: "admin-a",
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, `workspaces/${WORKSPACE}/loans/loan-1`), {
      schemaVersion: 1,
      loanId: "loan-1",
      workspaceId: WORKSPACE,
      name: "Sample Loan",
      lender: "Example Lender",
      loanType: "personal",
      responsibleMemberId: "",
      originalPrincipalPaise: 500000,
      verifiedOpeningPrincipalPaise: 400000,
      interestRateBps: 1200,
      interestMethod: "reducing",
      emiAmountPaise: 25000,
      paymentFrequency: "monthly",
      startDate: "2026-01-01",
      dueDay: 10,
      nextDueDate: "2026-12-10",
      maturityDate: "",
      remainingInstallments: null,
      status: "active",
      verificationStatus: "verified",
      closureDate: "",
      closureNote: "",
      notes: "",
      createdBy: "admin-a",
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, `workspaces/${WORKSPACE}/goals/goal-1`), {
      schemaVersion: 1,
      goalId: "goal-1",
      workspaceId: WORKSPACE,
      name: "Sample Education Goal",
      goalType: "education",
      targetAmountPaise: 1000000,
      targetDate: "2027-06-01",
      responsibleMemberId: "",
      linkedAccountId: "acc-1",
      status: "active",
      milestones: [],
      notes: "",
      createdBy: "admin-a",
      createdAt: now,
      updatedAt: now,
    });

    // Separate workspace for cross-workspace isolation tests
    await setDoc(doc(db, `workspaces/${OTHER_WS}/members/other-admin`), {
      uid: "other-admin",
      displayName: "Other Admin",
      role: "admin",
      active: true,
      updatedAt: now,
    });
    await setDoc(doc(db, `workspaces/${OTHER_WS}/accounts/other-acc`), {
      schemaVersion: 1,
      accountId: "other-acc",
      workspaceId: OTHER_WS,
      name: "Other Bank",
      type: "bank",
      currency: "INR",
      responsibleMemberId: "",
      active: true,
      notes: "",
      createdBy: "other-admin",
      createdAt: now,
      updatedAt: now,
    });
  });
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: await readFile("firestore.rules", "utf8"),
    },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await seedBaseWorkspace();
});

describe("Offdue Firestore Security Rules & Sync Matrix (35+ scenarios)", () => {
  it("01. authorized active member can read permitted workspace data", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(getDoc(doc(db, `workspaces/${WORKSPACE}`)));
    await assertSucceeds(getDoc(doc(db, `workspaces/${WORKSPACE}/members/member-a`)));
    await assertSucceeds(getDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`)));
    await assertSucceeds(getDoc(doc(db, `workspaces/${WORKSPACE}/loans/loan-1`)));
    await assertSucceeds(getDoc(doc(db, `workspaces/${WORKSPACE}/goals/goal-1`)));
  });

  it("02. authorized member can create a valid financial event", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e1`), baseEvent())
    );
  });

  it("03. unauthenticated access is denied", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}`)));
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`)));
    await assertFails(setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-unauth`), baseEvent({ eventId: "e-unauth" })));
  });

  it("04. authenticated unapproved account is denied", async () => {
    const db = env.authenticatedContext("stranger").firestore();
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}/members/stranger`)));
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`)));
    await assertFails(setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-str`), baseEvent({ eventId: "e-str", actorUid: "stranger" })));
  });

  it("05. inactive member is denied", async () => {
    const db = env.authenticatedContext("inactive-u").firestore();
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}/members/inactive-u`)));
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`)));
    await assertFails(setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-inact`), baseEvent({ eventId: "e-inact", actorUid: "inactive-u" })));
  });

  it("06. revoked member is denied immediately on online evaluation", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(getDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`)));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), `workspaces/${WORKSPACE}/members/member-a`), {
        active: false,
      });
    });
    await assertFails(getDoc(doc(db, `workspaces/${WORKSPACE}/accounts/acc-1`)));
    await assertFails(setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-rev`), baseEvent({ eventId: "e-rev" })));
  });

  it("07. cross-workspace access is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(getDoc(doc(db, `workspaces/${OTHER_WS}/accounts/other-acc`)));
    await assertFails(setDoc(doc(db, `workspaces/${OTHER_WS}/ledgerEvents/e-xw`), baseEvent({ eventId: "e-xw", workspaceId: OTHER_WS })));
  });

  it("08. actor UID spoofing is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-spoof`), baseEvent({ eventId: "e-spoof", actorUid: "member-b" }))
    );
  });

  it("09. workspace ID spoofing is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-ws`), baseEvent({ eventId: "e-ws", workspaceId: OTHER_WS }))
    );
  });

  it("10. invalid event type is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-type`), baseEvent({ eventId: "e-type", type: "wire-fraud" }))
    );
  });

  it("11. invalid amount type (string/float) is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-str-amt`), baseEvent({ eventId: "e-str-amt", amountPaise: "100" }))
    );
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-flt-amt`), baseEvent({ eventId: "e-flt-amt", amountPaise: 12.5 }))
    );
  });

  it("12. unsafe or negative integer amount is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-neg`), baseEvent({ eventId: "e-neg", amountPaise: -1 }))
    );
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-big`), baseEvent({ eventId: "e-big", amountPaise: Number.MAX_SAFE_INTEGER + 1 }))
    );
  });

  it("13. unsupported schema version is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-v2`), baseEvent({ eventId: "e-v2", schemaVersion: 2 }))
    );
  });

  it("14. unknown fields are denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-unk`), baseEvent({ eventId: "e-unk", balanceOverride: 99999 }))
    );
  });

  it("15. existing event update is denied", async () => {
    const db = env.authenticatedContext("admin-a").firestore();
    const ref = doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-upd`);
    await assertSucceeds(setDoc(ref, baseEvent({ eventId: "e-upd", actorUid: "admin-a" })));
    await assertFails(updateDoc(ref, { amountPaise: 1 }));
  });

  it("16. existing event deletion is denied", async () => {
    const db = env.authenticatedContext("admin-a").firestore();
    const ref = doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-del`);
    await assertSucceeds(setDoc(ref, baseEvent({ eventId: "e-del", actorUid: "admin-a" })));
    await assertFails(deleteDoc(ref));
  });

  it("17. duplicate event identity overwrite is rejected", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    const ref = doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-dup`);
    await assertSucceeds(setDoc(ref, baseEvent({ eventId: "e-dup" })));
    await assertFails(setDoc(ref, baseEvent({ eventId: "e-dup", amountPaise: 999 })));
  });

  it("18. membership self-enrollment is denied", async () => {
    const db = env.authenticatedContext("stranger").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/members/stranger`), {
        uid: "stranger",
        displayName: "Attacker",
        role: "member",
        active: true,
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("19. unauthorized role escalation is denied (even by admin on client)", async () => {
    const memberDb = env.authenticatedContext("member-a").firestore();
    await assertFails(
      updateDoc(doc(memberDb, `workspaces/${WORKSPACE}/members/member-a`), { role: "admin" })
    );
    const adminDb = env.authenticatedContext("admin-a").firestore();
    await assertFails(
      updateDoc(doc(adminDb, `workspaces/${WORKSPACE}/members/member-a`), { role: "admin" })
    );
  });

  it("20. unauthorized account metadata changes by non-admin are denied", async () => {
    const memberDb = env.authenticatedContext("member-a").firestore();
    await assertFails(
      updateDoc(doc(memberDb, `workspaces/${WORKSPACE}/accounts/acc-1`), {
        name: "Tampered",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(memberDb, `workspaces/${WORKSPACE}/accounts/acc-new`), baseAccount({ createdBy: "member-a" }))
    );
    // Admin CAN update allowed metadata, CANNOT inject balance field or delete.
    const adminDb = env.authenticatedContext("admin-a").firestore();
    await assertSucceeds(
      updateDoc(doc(adminDb, `workspaces/${WORKSPACE}/accounts/acc-1`), {
        name: "Sample Bank Updated",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(adminDb, `workspaces/${WORKSPACE}/accounts/acc-1`), {
        balancePaise: 500000,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(adminDb, `workspaces/${WORKSPACE}/accounts/acc-1`)));
  });

  it("21. malformed posting structures are denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-badpost`),
        baseEvent({
          eventId: "e-badpost",
          postings: [{ side: "sideways", ledgerAccount: "acc:1", amountPaise: 100 }],
        })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-toomany`),
        baseEvent({
          eventId: "e-toomany",
          postings: [
            { side: "debit", ledgerAccount: "a", amountPaise: 1 },
            { side: "debit", ledgerAccount: "b", amountPaise: 1 },
            { side: "debit", ledgerAccount: "c", amountPaise: 1 },
            { side: "debit", ledgerAccount: "d", amountPaise: 1 },
            { side: "credit", ledgerAccount: "e", amountPaise: 4 },
          ],
        })
      )
    );
  });

  it("22. invalid timestamp semantics (client-forged acceptedAt) are denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/e-ts`),
        baseEvent({
          eventId: "e-ts",
          acceptedAt: Timestamp.fromDate(new Date("2020-01-01T00:00:00Z")),
        })
      )
    );
  });

  it("23. simultaneous distinct events from independent members are preserved", async () => {
    const dbA = env.authenticatedContext("member-a").firestore();
    const dbB = env.authenticatedContext("member-b").firestore();
    await Promise.all([
      assertSucceeds(setDoc(doc(dbA, `workspaces/${WORKSPACE}/ledgerEvents/sim-a`), baseEvent({ eventId: "sim-a", actorUid: "member-a" }))),
      assertSucceeds(setDoc(doc(dbB, `workspaces/${WORKSPACE}/ledgerEvents/sim-b`), baseEvent({ eventId: "sim-b", actorUid: "member-b" }))),
    ]);
    const snap = await getDocs(collection(dbA, `workspaces/${WORKSPACE}/ledgerEvents`));
    expect(snap.size).toBe(2);
  });

  it("24. loan payment allocation validation enforced at rules boundary", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    // Valid split summing to amountPaise
    await assertSucceeds(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/lp-ok`),
        baseEvent({
          eventId: "lp-ok",
          type: "loan-payment",
          amountPaise: 50000,
          loanId: "loan-1",
          allocation: {
            principalPaise: 30000,
            interestPaise: 18000,
            feePaise: 2000,
            otherPaise: 0,
            unallocatedPaise: 0,
            status: "allocated",
          },
        })
      )
    );
    // Invalid split NOT summing to amountPaise
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/lp-bad`),
        baseEvent({
          eventId: "lp-bad",
          type: "loan-payment",
          amountPaise: 50000,
          loanId: "loan-1",
          allocation: {
            principalPaise: 30000,
            interestPaise: 10000,
            feePaise: 0,
            otherPaise: 0,
            unallocatedPaise: 0,
            status: "allocated",
          },
        })
      )
    );
  });

  it("25. atomic account + opening balance writeBatch succeeds for admin", async () => {
    const adminDb = env.authenticatedContext("admin-a").firestore();
    const batch = writeBatch(adminDb);
    batch.set(doc(adminDb, `workspaces/${WORKSPACE}/accounts/acc-batch`), baseAccount({ accountId: "acc-batch" }));
    batch.set(
      doc(adminDb, `workspaces/${WORKSPACE}/ledgerEvents/ev-batch-open`),
      baseEvent({
        eventId: "ev-batch-open",
        type: "opening-balance",
        actorUid: "admin-a",
        accountId: "acc-batch",
        amountPaise: 250000,
      })
    );
    await assertSucceeds(batch.commit());
  });

  it("26. invalid accountId / loanId / goalId references are denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ref-bad-acc`), baseEvent({ eventId: "ref-bad-acc", accountId: "no-such-account" }))
    );
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ref-bad-loan`), baseEvent({ eventId: "ref-bad-loan", type: "loan-payment", loanId: "no-such-loan" }))
    );
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ref-bad-goal`), baseEvent({ eventId: "ref-bad-goal", type: "goal-allocation", goalId: "no-such-goal" }))
    );
  });

  it("27. transfer requires distinct existing accountId and toAccountId", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/tr-ok`),
        baseEvent({ eventId: "tr-ok", type: "transfer", accountId: "acc-1", toAccountId: "acc-2" })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/tr-same`),
        baseEvent({ eventId: "tr-same", type: "transfer", accountId: "acc-1", toAccountId: "acc-1" })
      )
    );
  });

  it("28. correction and reversal require existing referenceEventId", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/orig-1`), baseEvent({ eventId: "orig-1" })));
    await assertSucceeds(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/corr-1`),
        baseEvent({ eventId: "corr-1", type: "correction", replacementType: "expense", referenceEventId: "orig-1", amountPaise: 9000 })
      )
    );
    await assertSucceeds(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/rev-1`),
        baseEvent({ eventId: "rev-1", type: "reversal", referenceEventId: "orig-1" })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/rev-missing`),
        baseEvent({ eventId: "rev-missing", type: "reversal", referenceEventId: "does-not-exist" })
      )
    );
  });

  it("29. member cannot list other members; admin can list all members", async () => {
    const memberDb = env.authenticatedContext("member-a").firestore();
    await assertFails(getDoc(doc(memberDb, `workspaces/${WORKSPACE}/members/member-b`)));
    await assertFails(getDocs(collection(memberDb, `workspaces/${WORKSPACE}/members`)));

    const adminDb = env.authenticatedContext("admin-a").firestore();
    await assertSucceeds(getDocs(collection(adminDb, `workspaces/${WORKSPACE}/members`)));
  });

  it("30. non-admin cannot mutate loan metadata, householdMembers, or workspace root", async () => {
    const memberDb = env.authenticatedContext("member-a").firestore();
    await assertFails(
      updateDoc(doc(memberDb, `workspaces/${WORKSPACE}/loans/loan-1`), {
        status: "closed",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(memberDb, `workspaces/${WORKSPACE}/householdMembers/hm-1`), {
        schemaVersion: 1,
        memberId: "hm-1",
        workspaceId: WORKSPACE,
        displayName: "Unauthorized Profile",
        relation: "Other",
        expectedMonthlyContributionPaise: 0,
        contributionKnown: false,
        active: true,
        notes: "",
        createdBy: "member-a",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(updateDoc(doc(memberDb, `workspaces/${WORKSPACE}`), { name: "Hijacked" }));
  });

  it("31. unknown collections are denied by default catch-all rule", async () => {
    const adminDb = env.authenticatedContext("admin-a").firestore();
    await assertFails(getDoc(doc(adminDb, "secrets/master")));
    await assertFails(setDoc(doc(adminDb, `workspaces/${WORKSPACE}/notes/n1`), { text: "nope" }));
  });

  it("32. eventId mismatch between path and body is denied", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/path-id`), baseEvent({ eventId: "body-id" }))
    );
  });

  it("33. goldDetails rejected on non-gold loan type", async () => {
    const db = env.authenticatedContext("admin-a").firestore();
    await assertFails(
      setDoc(doc(db, `workspaces/${WORKSPACE}/loans/bad-gold`), {
        schemaVersion: 1,
        loanId: "bad-gold",
        workspaceId: WORKSPACE,
        name: "Not Gold",
        lender: "Lender",
        loanType: "personal",
        responsibleMemberId: "",
        originalPrincipalPaise: 100000,
        verifiedOpeningPrincipalPaise: 100000,
        interestRateBps: 1000,
        interestMethod: "reducing",
        emiAmountPaise: 10000,
        paymentFrequency: "monthly",
        startDate: "",
        dueDay: null,
        nextDueDate: "",
        maturityDate: "",
        remainingInstallments: null,
        status: "active",
        verificationStatus: "verified",
        closureDate: "",
        closureNote: "",
        notes: "",
        goldDetails: {
          itemName: "Chain",
          jewelleryType: "chain",
          weightMilligrams: 8000,
          weightUnit: "g",
          purity: "22K",
          pledgeDate: "",
          interestSchedule: "",
          estimatedInterestReservePaise: null,
          verifiedRedemptionQuotePaise: null,
          redemptionQuoteDate: "",
          redemptionStatus: "pledged",
        },
        createdBy: "admin-a",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("34. goals reject mutable allocatedPaise field and disallow delete", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      updateDoc(doc(db, `workspaces/${WORKSPACE}/goals/goal-1`), {
        allocatedPaise: 999999,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(db, `workspaces/${WORKSPACE}/goals/goal-1`)));
  });

  it("35. scenario objects allow owner delete and block non-owner non-admin delete", async () => {
    const dbA = env.authenticatedContext("member-a").firestore();
    const dbB = env.authenticatedContext("member-b").firestore();
    await assertSucceeds(
      setDoc(doc(dbA, `workspaces/${WORKSPACE}/scenarios/sc-1`), {
        schemaVersion: 1,
        scenarioId: "sc-1",
        workspaceId: WORKSPACE,
        name: "Base",
        kind: "base",
        horizonMonths: 12,
        expectedMonthlyIncomePaise: 3000000,
        variableIncomeDeltaPaise: 0,
        monthlyExpenseOverridePaise: null,
        extraLoanRepaymentPaise: 0,
        goldInterestReserveMonthlyPaise: 0,
        monthlyGoalContributionPaise: 0,
        notes: "",
        createdBy: "member-a",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(dbB, `workspaces/${WORKSPACE}/scenarios/sc-1`)));
    await assertSucceeds(deleteDoc(doc(dbA, `workspaces/${WORKSPACE}/scenarios/sc-1`)));
  });

  it("36. normalized goal milestones subcollection validates every milestone strictly", async () => {
    const dbMember = env.authenticatedContext("member-a").firestore();
    const dbAdmin = env.authenticatedContext("admin-a").firestore();
    const dbOut = env.authenticatedContext("outsider").firestore();

    // Valid milestone creation (empty paidEventId)
    await assertSucceeds(
      setDoc(doc(dbMember, `workspaces/${WORKSPACE}/goals/goal-1/milestones/ms-1`), {
        schemaVersion: 1,
        milestoneId: "ms-1",
        goalId: "goal-1",
        workspaceId: WORKSPACE,
        label: "Semester 1 Fees",
        amountPaise: 1500000,
        dueDate: "2027-06-15",
        paidEventId: "",
        createdBy: "member-a",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    // Reject nonexistent paidEventId
    await assertFails(
      setDoc(doc(dbMember, `workspaces/${WORKSPACE}/goals/goal-1/milestones/ms-bad-paid`), {
        schemaVersion: 1,
        milestoneId: "ms-bad-paid",
        goalId: "goal-1",
        workspaceId: WORKSPACE,
        label: "Bad paid ref",
        amountPaise: 100000,
        dueDate: "",
        paidEventId: "does-not-exist",
        createdBy: "member-a",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    // Reject invalid calendar date (Feb 30)
    await assertFails(
      setDoc(doc(dbMember, `workspaces/${WORKSPACE}/goals/goal-1/milestones/ms-bad-date`), {
        schemaVersion: 1,
        milestoneId: "ms-bad-date",
        goalId: "goal-1",
        workspaceId: WORKSPACE,
        label: "Bad date",
        amountPaise: 100000,
        dueDate: "2026-02-30",
        paidEventId: "",
        createdBy: "member-a",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    // Reject outsider read & non-admin delete; allow admin delete
    await assertFails(getDoc(doc(dbOut, `workspaces/${WORKSPACE}/goals/goal-1/milestones/ms-1`)));
    await assertFails(deleteDoc(doc(dbMember, `workspaces/${WORKSPACE}/goals/goal-1/milestones/ms-1`)));
    await assertSucceeds(deleteDoc(doc(dbAdmin, `workspaces/${WORKSPACE}/goals/goal-1/milestones/ms-1`)));
  });

  it("37. balanced double-entry postings enforced (rejects 1-entry, unbalanced, all-zero)", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-bal-ok`),
        baseEvent({
          eventId: "ev-bal-ok",
          postings: [
            { side: "debit", ledgerAccount: "expense:Groceries", amountPaise: 12500 },
            { side: "credit", ledgerAccount: "asset:acc-1", amountPaise: 12500 },
          ],
        })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-bal-one`),
        baseEvent({
          eventId: "ev-bal-one",
          postings: [{ side: "debit", ledgerAccount: "expense:Groceries", amountPaise: 12500 }],
        })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-bal-unbal`),
        baseEvent({
          eventId: "ev-bal-unbal",
          postings: [
            { side: "debit", ledgerAccount: "expense:Groceries", amountPaise: 12500 },
            { side: "credit", ledgerAccount: "asset:acc-1", amountPaise: 12000 },
          ],
        })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-bal-zero`),
        baseEvent({
          eventId: "ev-bal-zero",
          postings: [
            { side: "debit", ledgerAccount: "expense:Groceries", amountPaise: 0 },
            { side: "credit", ledgerAccount: "asset:acc-1", amountPaise: 0 },
          ],
        })
      )
    );
  });

  it("38. correction events require replacementType and target reference fields", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertSucceeds(
      setDoc(doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-orig-c`), baseEvent({ eventId: "ev-orig-c" }))
    );
    // Missing replacementType -> denied
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-corr-no-rep`),
        baseEvent({
          eventId: "ev-corr-no-rep",
          type: "correction",
          referenceEventId: "ev-orig-c",
        })
      )
    );
    // replacementType transfer missing toAccountId -> denied
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-corr-no-to`),
        baseEvent({
          eventId: "ev-corr-no-to",
          type: "correction",
          replacementType: "transfer",
          referenceEventId: "ev-orig-c",
        })
      )
    );
    // replacementType loan-payment missing loanId -> denied
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-corr-no-loan`),
        baseEvent({
          eventId: "ev-corr-no-loan",
          type: "correction",
          replacementType: "loan-payment",
          referenceEventId: "ev-orig-c",
        })
      )
    );
  });

  it("39. loan closure requires verified status, closureDate, and non-empty closureNote", async () => {
    const db = env.authenticatedContext("admin-a").firestore();
    await assertFails(
      updateDoc(doc(db, `workspaces/${WORKSPACE}/loans/loan-1`), {
        status: "closed",
        verificationStatus: "verified",
        closureDate: "",
        closureNote: "No dues",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(db, `workspaces/${WORKSPACE}/loans/loan-1`), {
        status: "closed",
        verificationStatus: "provisional",
        closureDate: "2026-12-20",
        closureNote: "No dues",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(db, `workspaces/${WORKSPACE}/loans/loan-1`), {
        status: "closed",
        verificationStatus: "verified",
        closureDate: "2026-12-20",
        closureNote: "   ",
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(db, `workspaces/${WORKSPACE}/loans/loan-1`), {
        status: "closed",
        verificationStatus: "verified",
        closureDate: "2026-12-20",
        closureNote: "No-dues letter verified by lender",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("40. invalid calendar dates (Feb 30, Apr 31) rejected on ledgerEvents", async () => {
    const db = env.authenticatedContext("member-a").firestore();
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-feb30`),
        baseEvent({ eventId: "ev-feb30", occurredDate: "2026-02-30" })
      )
    );
    await assertFails(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-apr31`),
        baseEvent({ eventId: "ev-apr31", occurredDate: "2026-04-31" })
      )
    );
    await assertSucceeds(
      setDoc(
        doc(db, `workspaces/${WORKSPACE}/ledgerEvents/ev-leap`),
        baseEvent({ eventId: "ev-leap", occurredDate: "2024-02-29" })
      )
    );
  });
});

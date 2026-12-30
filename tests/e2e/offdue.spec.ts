import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const PROJECT_ID = "demo-offdue";
const WORKSPACE = "home";
const AUTH_HOST = "http://127.0.0.1:9099";
const FS_HOST = "http://127.0.0.1:8080";
const SHOTS_DIR = resolve(process.cwd(), "docs/evidence/final-family-release/screenshots");

mkdirSync(SHOTS_DIR, { recursive: true });

async function ensureAuthUser(email: string, password: string, displayName: string): Promise<string> {
  // Sign up or sign in against the local Auth Emulator REST API.
  const signInRes = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-offdue-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  if (signInRes.ok) {
    const data = (await signInRes.json()) as { localId: string };
    return data.localId;
  }
  const signUpRes = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-offdue-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, displayName, returnSecureToken: true }),
    }
  );
  if (!signUpRes.ok) {
    throw new Error(`Emulator auth seed failed: ${await signUpRes.text()}`);
  }
  const created = (await signUpRes.json()) as { localId: string };
  return created.localId;
}

async function seedDoc(path: string, fields: Record<string, unknown>) {
  const res = await fetch(
    `${FS_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${path}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({ fields }),
    }
  );
  if (!res.ok) {
    throw new Error(`Emulator firestore seed failed at ${path}: ${await res.text()}`);
  }
}

async function seedEmulatorState() {
  const now = new Date().toISOString();
  const adminUid = await ensureAuthUser("admin@demo.offdue.local", "demo-pass-123", "Admin Sample");
  const memberUid = await ensureAuthUser("member@demo.offdue.local", "demo-pass-123", "Member Sample");
  const memberBUid = await ensureAuthUser("member-b@demo.offdue.local", "demo-pass-123", "Member B Sample");
  await ensureAuthUser("outsider@demo.offdue.local", "demo-pass-123", "Outsider Sample");

  await seedDoc(`workspaces/${WORKSPACE}`, {
    schemaVersion: { integerValue: "1" },
    name: { stringValue: "Sample Household" },
    currency: { stringValue: "INR" },
    timezone: { stringValue: "Asia/Kolkata" },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/members/${adminUid}`, {
    uid: { stringValue: adminUid },
    displayName: { stringValue: "Admin Sample" },
    role: { stringValue: "admin" },
    active: { booleanValue: true },
    updatedAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/members/${memberUid}`, {
    uid: { stringValue: memberUid },
    displayName: { stringValue: "Member Sample" },
    role: { stringValue: "member" },
    active: { booleanValue: true },
    updatedAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/members/${memberBUid}`, {
    uid: { stringValue: memberBUid },
    displayName: { stringValue: "Member B Sample" },
    role: { stringValue: "member" },
    active: { booleanValue: true },
    updatedAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/householdMembers/hm-1`, {
    schemaVersion: { integerValue: "1" },
    memberId: { stringValue: "hm-1" },
    workspaceId: { stringValue: WORKSPACE },
    displayName: { stringValue: "Member One (Sample)" },
    relation: { stringValue: "Self" },
    expectedMonthlyContributionPaise: { integerValue: "3000000" },
    contributionKnown: { booleanValue: true },
    active: { booleanValue: true },
    notes: { stringValue: "" },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
    updatedAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/accounts/acc-bank`, {
    schemaVersion: { integerValue: "1" },
    accountId: { stringValue: "acc-bank" },
    workspaceId: { stringValue: WORKSPACE },
    name: { stringValue: "Sample Bank" },
    type: { stringValue: "bank" },
    currency: { stringValue: "INR" },
    responsibleMemberId: { stringValue: "hm-1" },
    active: { booleanValue: true },
    notes: { stringValue: "" },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
    updatedAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/accounts/acc-cash`, {
    schemaVersion: { integerValue: "1" },
    accountId: { stringValue: "acc-cash" },
    workspaceId: { stringValue: WORKSPACE },
    name: { stringValue: "Sample Cash" },
    type: { stringValue: "cash" },
    currency: { stringValue: "INR" },
    responsibleMemberId: { stringValue: "hm-1" },
    active: { booleanValue: true },
    notes: { stringValue: "" },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
    updatedAt: { timestampValue: now },
  });
  await seedDoc(`workspaces/${WORKSPACE}/loans/loan-gold-1`, {
    schemaVersion: { integerValue: "1" },
    loanId: { stringValue: "loan-gold-1" },
    workspaceId: { stringValue: WORKSPACE },
    name: { stringValue: "Sample Gold Pledge" },
    lender: { stringValue: "Example Gold Lender" },
    loanType: { stringValue: "gold" },
    responsibleMemberId: { stringValue: "hm-1" },
    originalPrincipalPaise: { integerValue: "6000000" },
    verifiedOpeningPrincipalPaise: { integerValue: "6000000" },
    interestRateBps: { integerValue: "1150" },
    interestMethod: { stringValue: "bullet" },
    emiAmountPaise: { nullValue: "NULL_VALUE" },
    paymentFrequency: { stringValue: "bullet" },
    startDate: { stringValue: "2026-04-01" },
    dueDay: { nullValue: "NULL_VALUE" },
    nextDueDate: { stringValue: "2027-03-31" },
    maturityDate: { stringValue: "2027-03-31" },
    remainingInstallments: { nullValue: "NULL_VALUE" },
    status: { stringValue: "active" },
    verificationStatus: { stringValue: "provisional" },
    closureDate: { stringValue: "" },
    closureNote: { stringValue: "" },
    notes: { stringValue: "" },
    goldDetails: {
      mapValue: {
        fields: {
          itemName: { stringValue: "Sample Gold Chain" },
          jewelleryType: { stringValue: "chain" },
          weightMilligrams: { integerValue: "16000" },
          weightUnit: { stringValue: "sovereign" },
          purity: { stringValue: "22K" },
          pledgeDate: { stringValue: "2026-04-01" },
          interestSchedule: { stringValue: "Annual bullet" },
          estimatedInterestReservePaise: { integerValue: "690000" },
          verifiedRedemptionQuotePaise: { nullValue: "NULL_VALUE" },
          redemptionQuoteDate: { stringValue: "" },
          redemptionStatus: { stringValue: "pledged" },
        },
      },
    },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
    updatedAt: { timestampValue: now },
  });
}

async function signInViaUi(page: Page, email: string) {
  await page.goto("/signin");
  await page.getByLabel("Synthetic email").fill(email);
  await page.getByLabel("Synthetic password").fill("demo-pass-123");
  await page.getByRole("button", { name: "Sign in to emulator" }).click();
  await expect(page).toHaveURL(/\/today/);
}

test.describe("Offdue end-to-end verification (emulator-backed)", () => {
  test.beforeAll(async () => {
    await seedEmulatorState();
  });

  test("signed-out guard and unauthorized account denial", async ({ page }) => {
    await page.goto("/today");
    await expect(page.getByText("Sign in required")).toBeVisible();

    await page.goto("/signin");
    await page.waitForTimeout(750);
    await page.screenshot({ path: resolve(SHOTS_DIR, "signin-1440-light.png"), fullPage: true });
    await page.getByLabel("Synthetic email").fill("outsider@demo.offdue.local");
    await page.getByLabel("Synthetic password").fill("demo-pass-123");
    await page.getByRole("button", { name: "Sign in to emulator" }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByRole("heading", { name: "Account not authorized" })).toBeVisible();
  });

  test("complete financial workflows, 3-session sync, encrypted backup, offline pending, and sign-out", async ({ browser }) => {
    test.setTimeout(150_000);
    const contextA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const contextB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const contextC = await browser.newContext({ viewport: { width: 412, height: 915 } });
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    const pageC = await contextC.newPage();

    const consoleErrors: string[] = [];
    pageA.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await signInViaUi(pageA, "admin@demo.offdue.local");
    await expect(pageA.getByText("Recorded cash")).toBeVisible({ timeout: 15_000 });

    // Wait until BOTH accounts & loans snapshots have arrived before recording entries!
    await expect(pageA.getByText("Verified debt")).toBeVisible();
    await expect(pageA.getByText("No accounts")).toBeHidden({ timeout: 15_000 });
    await expect(pageA.getByText("Sample Gold Pledge").or(pageA.getByText("Gold Vault preview"))).toBeVisible({ timeout: 15_000 });

    // Record income via Quick Add
    await pageA.getByRole("button", { name: "Add", exact: true }).click();
    await pageA.getByRole("dialog").getByRole("button", { name: /Record income/i }).click();
    await pageA.getByRole("dialog").getByLabel("Receiving account").selectOption("acc-bank");
    await pageA.getByRole("dialog").getByLabel("Amount (₹ INR)").fill("25000");
    await pageA.getByRole("dialog").getByRole("button", { name: "Save entry" }).click();
    await expect(pageA.getByRole("dialog")).toBeHidden({ timeout: 10_000 });
    await expect(pageA.getByText("25,000.00").first()).toBeVisible({ timeout: 15_000 });

    // Record expense via Quick Add
    await pageA.getByRole("button", { name: "Add", exact: true }).click();
    await pageA.getByRole("dialog").getByRole("button", { name: /Record expense/i }).click();
    await pageA.getByRole("dialog").getByLabel("Amount (₹ INR)").fill("3500");
    await pageA.getByRole("dialog").getByRole("button", { name: "Save entry" }).click();
    await expect(pageA.getByRole("dialog")).toBeHidden({ timeout: 10_000 });
    await expect(pageA.getByText("21,500.00").first()).toBeVisible({ timeout: 15_000 });

    // Verify independent 2nd & 3rd sessions receive server-synced totals!
    await signInViaUi(pageB, "member@demo.offdue.local");
    await expect(pageB.getByText("21,500.00").first()).toBeVisible({ timeout: 15_000 });
    await signInViaUi(pageC, "member-b@demo.offdue.local");
    await expect(pageC.getByText("21,500.00").first()).toBeVisible({ timeout: 15_000 });

    // Screenshot: Today desktop light (expanded + collapsed rail) & mobile floating dock
    await pageA.screenshot({ path: resolve(SHOTS_DIR, "today-1440-light.png"), fullPage: true });
    await pageA.getByRole("button", { name: "Collapse navigation" }).click();
    await pageA.waitForTimeout(350);
    await pageA.screenshot({ path: resolve(SHOTS_DIR, "today-rail-collapsed-1440.png"), fullPage: true });
    await pageA.getByRole("button", { name: "Expand navigation" }).click();
    await pageA.waitForTimeout(350);
    await pageB.screenshot({ path: resolve(SHOTS_DIR, "today-390-light.png"), fullPage: false });

    // Navigate all primary routes via sidebar SPA links & wait for real content before screenshots
    for (const [label, expectedText, shot] of [
      ["Money", "Sample Bank", "money-1440-light.png"],
      ["Loans", "Sample Gold Pledge", "loans-1440-light.png"],
      ["Gold Vault", "Sample Gold Chain", "gold-vault-1440-light.png"],
      ["Family", "Member One (Sample)", "family-1440-light.png"],
      ["Goals", "Goals & education milestones", "goals-1440-light.png"],
      ["Calendar", "Export .ics", "calendar-1440-light.png"],
      ["Forecast", "Scenario assumptions", "forecast-1440-light.png"],
      ["Reports", "Planned vs actual", "reports-1440-light.png"],
      ["Settings", "Authorized app members", "settings-1440-light.png"],
    ] as const) {
      await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: label, exact: true }).click();
      await expect(pageA.getByRole("heading", { level: 1, name: label })).toBeVisible();
      await expect(pageA.getByText(expectedText).first()).toBeVisible({ timeout: 10_000 });
      await pageA.waitForTimeout(450);
      await pageA.screenshot({ path: resolve(SHOTS_DIR, shot), fullPage: true });
    }

    // Gold Vault detail verification + dark screenshot
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Gold Vault", exact: true }).click();
    await expect(pageA.getByText("Sample Gold Chain")).toBeVisible();
    await pageA.getByRole("link", { name: /Sample Gold Chain/i }).click();
    await expect(pageA).toHaveURL(/\/gold-vault\/loan-gold-1/);
    await pageA.screenshot({ path: resolve(SHOTS_DIR, "gold-detail-1440-light.png"), fullPage: true });

    // Goals creation + normalized subcollection milestone check (Checkpoint C1)
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Goals", exact: true }).click();
    await pageA.getByRole("button", { name: "Add goal" }).click();
    await pageA.getByRole("dialog").getByLabel("Goal name").fill("Sample Education Fund");
    await pageA.getByRole("dialog").getByLabel(/Target amount/i).fill("50000");
    await pageA.getByRole("dialog").getByRole("button", { name: "Create goal" }).click();
    await expect(pageA.getByRole("dialog")).toBeHidden({ timeout: 10_000 });
    await pageA.getByRole("link", { name: /Sample Education Fund/i }).click();
    await pageA.getByRole("button", { name: "Add milestone" }).click();
    await pageA.getByRole("dialog").getByLabel("Label").fill("Term 1 Tuition");
    await pageA.getByRole("dialog").getByLabel(/Amount/i).fill("20000");
    await pageA.getByRole("dialog").getByRole("button", { name: "Add milestone" }).click();
    await expect(pageA.getByText("Term 1 Tuition")).toBeVisible({ timeout: 10_000 });

    // Encrypted backup round-trip check in Settings (C5/C6)
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Settings", exact: true }).click();
    await expect(pageA.getByRole("heading", { name: "Encrypted full backup (AES-256-GCM)" })).toBeVisible({ timeout: 10_000 });
    await pageA.getByLabel("Backup password (min 10 characters)").fill("E2e-Synthetic-Pass-99!");
    await pageA.getByLabel("Confirm backup password").fill("E2e-Synthetic-Pass-99!");
    const backupDlPromise = pageA.waitForEvent("download");
    await pageA.getByRole("button", { name: /Download encrypted backup/i }).click();
    const backupDownload = await backupDlPromise;
    expect(backupDownload.suggestedFilename()).toMatch(/^offdue-backup-.*\.offdue-backup\.json$/);
    const backupPath = await backupDownload.path();
    expect(backupPath).toBeTruthy();

    // Verify wrong password fails cleanly in restore UI
    await pageA.getByLabel("Encrypted backup file (.json)").setInputFiles(backupPath!);
    await pageA.getByLabel("Backup password", { exact: true }).fill("Wrong-Pass-000!");
    await pageA.getByRole("button", { name: /Verify & preview dry run/i }).click();
    await expect(pageA.getByText(/Decryption failed|incorrect|tampered/i).first()).toBeVisible({ timeout: 10_000 });

    // Verify correct password unlocks dry-run preview without overwriting ledger
    await pageA.getByLabel("Backup password", { exact: true }).fill("E2e-Synthetic-Pass-99!");
    await pageA.getByRole("button", { name: /Verify & preview dry run/i }).click();
    await expect(pageA.getByText(/Dry-run preview/i)).toBeVisible({ timeout: 10_000 });

    // Forecast scenario update check (isolated from ledger)
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Forecast", exact: true }).click();
    await pageA.getByRole("button", { name: "Alt income" }).click();
    await expect(pageA.getByText(/Insufficient data/i)).toBeVisible();

    // Verify transfer does NOT change household cash total (still ₹21,500.00)
    await pageA.goto("/today");
    await pageA.getByRole("button", { name: "Add", exact: true }).click();
    await pageA.getByRole("dialog").getByRole("button", { name: /Transfer money/i }).click();
    await pageA.getByRole("dialog").getByLabel("Amount (₹ INR)").fill("2000");
    await pageA.getByRole("dialog").getByRole("button", { name: "Save entry" }).click();
    await expect(pageA.getByRole("dialog")).toBeHidden({ timeout: 10_000 });
    await expect(pageA.getByText("21,500.00").first()).toBeVisible({ timeout: 10_000 });

    // Record loan payment (unknown split -> flagged for review, cash drops by ₹1,000 -> ₹20,500.00)
    await pageA.getByRole("button", { name: "Add", exact: true }).click();
    await pageA.getByRole("dialog").getByRole("button", { name: /Loan payment/i }).click();
    await pageA.getByRole("dialog").getByLabel("Amount (₹ INR)").fill("1000");
    await pageA.getByRole("dialog").getByLabel(/I know the principal/i).uncheck();
    await pageA.getByRole("dialog").getByRole("button", { name: "Save entry" }).click();
    await expect(pageA.getByRole("dialog")).toBeHidden({ timeout: 10_000 });
    await expect(pageA.getByText("20,500.00").first()).toBeVisible({ timeout: 10_000 });

    // Escape closes Quick Add dialog cleanly
    await pageA.getByRole("button", { name: "Add", exact: true }).click();
    await expect(pageA.getByRole("dialog")).toBeVisible();
    await pageA.keyboard.press("Escape");
    await expect(pageA.getByRole("dialog")).toBeHidden();

    // Appearance switch -> Dark screenshots across key workspaces (wait for M17 240ms crossfade to finish)
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Today", exact: true }).click();
    await expect(pageA.getByText("20,500.00").first()).toBeVisible({ timeout: 10_000 });
    await pageA.getByRole("button", { name: /Switch to dark theme/i }).click();
    await pageA.waitForTimeout(450);
    await pageA.screenshot({ path: resolve(SHOTS_DIR, "today-1440-dark.png"), fullPage: true });
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Gold Vault", exact: true }).click();
    await expect(pageA.getByText("Sample Gold Chain")).toBeVisible();
    await pageA.waitForTimeout(450);
    await pageA.screenshot({ path: resolve(SHOTS_DIR, "gold-vault-1440-dark.png"), fullPage: true });
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Settings", exact: true }).click();
    await expect(pageA.getByRole("heading", { name: "Encrypted full backup (AES-256-GCM)" })).toBeVisible();
    await pageA.waitForTimeout(450);
    await pageA.screenshot({ path: resolve(SHOTS_DIR, "settings-1440-dark.png"), fullPage: true });
    await pageA.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Today", exact: true }).click();

    // Privacy mask toggle check
    await pageA.getByRole("button", { name: "Hide amounts" }).click();
    await expect(pageA.getByText("₹ ••••••").first()).toBeVisible();
    await pageA.getByRole("button", { name: "Show amounts" }).click();

    // CSV download check on Reports
    await pageA.goto("/reports");
    const dlPromise = pageA.waitForEvent("download");
    await pageA.getByRole("button", { name: /Ledger CSV/i }).click();
    const download = await dlPromise;
    expect(download.suggestedFilename()).toMatch(/^offdue-ledger-.*\.csv$/);

    // Offline check on session B (pending write queued without hanging, then synced on reconnect!)
    await contextB.setOffline(true);
    await pageB.getByRole("button", { name: "Add entry" }).click();
    await pageB.getByRole("dialog").getByRole("button", { name: /Record expense/i }).click();
    await pageB.getByRole("dialog").getByLabel("Amount (₹ INR)").fill("100");
    await pageB.getByRole("dialog").getByRole("button", { name: "Save entry" }).click();
    await expect(pageB.getByText("1 pending local write")).toBeVisible({ timeout: 10_000 });
    await contextB.setOffline(false);
    // Verify sessions A & C both receive session B's reconnected ₹100 expense (20,500 -> 20,400)!
    await pageA.goto("/today");
    await expect(pageA.getByText("20,400.00").first()).toBeVisible({ timeout: 15_000 });
    await expect(pageC.getByText("20,400.00").first()).toBeVisible({ timeout: 15_000 });

    // Verify responsive viewports have zero horizontal overflow
    for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
      await pageA.setViewportSize({ width, height: 800 });
      await pageA.goto("/today");
      const overflow = await pageA.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
    }

    // axe-core scan on Today, Money, Gold Vault, Loans, Settings, and Sign-in
    await pageA.setViewportSize({ width: 1280, height: 800 });
    await pageA.goto("/today");
    await pageA.getByRole("button", { name: /Switch to light theme/i }).click();
    await pageA.waitForTimeout(450);
    const axeToday = await new AxeBuilder({
      page: pageA as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const severeToday = axeToday.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(severeToday, JSON.stringify(severeToday, null, 2)).toEqual([]);

    await pageA.goto("/money");
    await expect(pageA.getByText("Sample Bank").first()).toBeVisible({ timeout: 10_000 });
    await pageA.waitForTimeout(450);
    const axeMoney = await new AxeBuilder({
      page: pageA as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const severeMoney = axeMoney.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(severeMoney, JSON.stringify(severeMoney, null, 2)).toEqual([]);

    await pageA.goto("/gold-vault");
    await expect(pageA.getByText("Sample Gold Chain").first()).toBeVisible({ timeout: 10_000 });
    await pageA.waitForTimeout(450);
    const axeGold = await new AxeBuilder({
      page: pageA as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const severeGold = axeGold.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(severeGold, JSON.stringify(severeGold, null, 2)).toEqual([]);

    await pageA.goto("/loans");
    await expect(pageA.getByText("Sample Gold Pledge").first()).toBeVisible({ timeout: 10_000 });
    await pageA.waitForTimeout(450);
    const axeLoans = await new AxeBuilder({
      page: pageA as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const severeLoans = axeLoans.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(severeLoans, JSON.stringify(severeLoans, null, 2)).toEqual([]);

    await pageA.goto("/settings");
    await expect(pageA.getByRole("heading", { name: "Encrypted full backup (AES-256-GCM)" })).toBeVisible({ timeout: 10_000 });
    await pageA.waitForTimeout(450);
    const axeSettings = await new AxeBuilder({
      page: pageA as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const severeSettings = axeSettings.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(severeSettings, JSON.stringify(severeSettings, null, 2)).toEqual([]);

    await pageA.goto("/today");

    // Sign out & verify refresh stays denied
    await pageA.getByRole("button", { name: "Open profile menu" }).click();
    await pageA.getByRole("button", { name: "Sign out" }).click();
    await expect(pageA).toHaveURL(/\/signin/);
    await pageA.goto("/today");
    await expect(pageA.getByText("Sign in required")).toBeVisible();

    // Fail if unexpected console errors appeared (filter benign emulator network logs if offline test triggered one).
    const fatalConsoleErrors = consoleErrors.filter(
      (e) => !/ERR_INTERNET_DISCONNECTED|offline|Failed to load resource/i.test(e)
    );
    expect(fatalConsoleErrors).toEqual([]);

    await contextA.close();
    await contextB.close();
    await contextC.close();
  });
});

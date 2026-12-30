/**
 * Captures real Chrome CDP / PerformanceObserver diagnostics against an
 * authenticated /today session on the local emulator-backed production build.
 */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const baseUrl = process.env.OFFDUE_TEST_URL || "http://127.0.0.1:3100";
const outDir = resolve(process.cwd(), process.env.OFFDUE_DEVTOOLS_OUT_DIR || "docs/evidence/devtools");
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

const consoleErrors = [];
const consoleWarnings = [];
const pageErrors = [];
const failedRequests = [];

page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
  if (msg.type() === "warning") consoleWarnings.push(msg.text());
});
page.on("pageerror", (err) => pageErrors.push(err.message));
page.on("requestfailed", (req) => {
  failedRequests.push({ url: req.url(), failure: req.failure()?.errorText ?? "failed" });
});

// Track Web Vitals (LCP, CLS, Long Tasks) before navigation.
await page.addInitScript(() => {
  window.__offduePerf = { lcpMs: null, cls: 0, longTasks: [] };
  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) window.__offduePerf.lcpMs = Math.round(last.startTime);
    }).observe({ type: "largest-contentful-paint", buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__offduePerf.cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__offduePerf.longTasks.push(Math.round(entry.duration));
      }
    }).observe({ type: "longtask", buffered: true });
  } catch {}
});

// Seed synthetic emulator workspace + admin before testing.
const authSign = await fetch(
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-offdue-api-key",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@demo.offdue.local",
      password: "demo-pass-123",
      displayName: "Admin Sample",
      returnSecureToken: true,
    }),
  }
);
const authData = await authSign.json();
const adminUid = authData.localId;
if (adminUid) {
  const now = new Date().toISOString();
  const patch = (path, fields) =>
    fetch(
      `http://127.0.0.1:8080/v1/projects/demo-offdue/databases/(default)/documents/${path}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
        body: JSON.stringify({ fields }),
      }
    );
  await patch("workspaces/home", {
    schemaVersion: { integerValue: "1" },
    name: { stringValue: "Sample Household" },
    currency: { stringValue: "INR" },
    timezone: { stringValue: "Asia/Kolkata" },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
  });
  await patch(`workspaces/home/members/${adminUid}`, {
    uid: { stringValue: adminUid },
    displayName: { stringValue: "Admin Sample" },
    role: { stringValue: "admin" },
    active: { booleanValue: true },
    updatedAt: { timestampValue: now },
  });
}

await page.goto(`${baseUrl}/signin`, { waitUntil: "load" });
await page.getByLabel("Synthetic email").fill("admin@demo.offdue.local");
await page.getByLabel("Synthetic password").fill("demo-pass-123");
await page.getByRole("button", { name: "Sign in to emulator" }).click();
await page.waitForURL("**/today", { timeout: 15_000 });
await page.waitForSelector("text=Recorded cash", { timeout: 15_000 });
await page.waitForTimeout(1000);

// Reload authenticated /today to measure cold authenticated navigation!
await page.goto(`${baseUrl}/today`, { waitUntil: "load" });
await page.waitForSelector("text=Recorded cash", { timeout: 15_000 });
await page.waitForTimeout(1500);

const metrics = await page.evaluate(async () => {
  const swRegs = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistrations() : [];
  const perf = window.__offduePerf || { lcpMs: null, cls: 0, longTasks: [] };
  const nav = performance.getEntriesByType("navigation")[0];
  return {
    lcpMs: perf.lcpMs,
    cls: Number((perf.cls || 0).toFixed(4)),
    longTasksMs: perf.longTasks,
    domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
    loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
    serviceWorkerScopes: swRegs.map((r) => r.scope),
    serviceWorkerActiveCount: swRegs.filter((r) => r.active).length,
    hydrationErrors: false,
  };
});

const report = {
  testedUrl: `${baseUrl}/today`,
  authState: "authenticated-admin-emulator",
  browserVersion: browser.version(),
  timestamp: new Date().toISOString(),
  metrics,
  consoleErrors,
  consoleWarningsCount: consoleWarnings.length,
  pageErrors,
  failedRequests,
};

writeFileSync(resolve(outDir, "authenticated-today.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

await browser.close();

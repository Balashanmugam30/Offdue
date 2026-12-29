# Architecture Decisions

- **Brand & package**: App brand `Offdue`; npm package `offdue`.
- **Runtime**: Node.js 24.24.0 LTS (`>=24.12.0 <25`), npm 11.21.3, Eclipse Temurin JDK 25.0.5.1+2 (portable user-local installs; `scripts/run-with-tools.ps1` avoids hardcoded machine paths).
- **Zero unnecessary heavy dependencies**: Used crisp, accessible, responsive SVG charts (`ComparisonBarChart`, `ForecastLineChart`, `StackedAllocationBar`, `MoneyFlowSankey`) with hover/focus readouts and screen-reader tables rather than pulling large charting/animation bundles into Prompt 01. Prompt 02 may layer ECharts/Motion selectively for signature choreography.
- **Money & units**: Integer paise (`BigInt`-checked), interest rates in integer basis points (`0..10000`), gold weights in integer milligrams (`1 sovereign = 8,000 mg`). Zero floating-point financial math.
- **Immutable ledger**: `correction` events carry `replacementType` and `referenceEventId`; `reversal` events cancel target events; deterministic replay ignores duplicate reversals and flags branching concurrent corrections.
- **Gold Vault semantics**: Gold loans are never modeled as monthly EMI loans unless explicitly entered; estimated annual reserves are never presented as monthly bills; redemption amounts require verified lender quotes (no live gold-price API).
- **Goal earmarks**: `goal-allocation` and `goal-withdrawal` modify earmarked totals only — never subtracting cash twice from total recorded cash.
- **Offline write queueing**: `createLedgerEventIdempotent` races `setDoc` against a 2.5s server-ack timeout so offline writes close cleanly as **Pending** (instead of hanging `"Saving..."`) while preserving `.catch()` handling for late server rejection on reconnect.
- **Closed membership**: Client writes to `/workspaces` and `/members` are always denied; owner provisions via Firebase Console or `scripts/bootstrap-workspace.mjs`.
- **Cloud target**: Dedicated Firebase Spark project in `asia-south1` Mumbai (not yet provisioned — awaits owner confirmation of project ID / OAuth consent screen email / initial admin UID).
- **Next.js 16 `cacheComponents`**: Dynamic routes read `useParams()` inside `<Suspense>`, `AppShell` wraps `usePathname()` in `<Suspense>`, and `todayDate` uses `useSyncExternalStore` so prerendering succeeds across all 23 routes without `new Date()` violations.
- **Public GitHub repo**: Source repository `https://github.com/Balashanmugam30/Offdue` is public; strictly synthetic data only in code, fixtures, screenshots, tests, and reports.

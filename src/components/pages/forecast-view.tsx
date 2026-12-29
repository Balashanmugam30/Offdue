"use client";

import { useMemo, useState } from "react";
import { Save, Trash2 } from "lucide-react";
import { buildPresetScenario, runForecastScenario } from "@/lib/finance/forecast";
import {
  decimalRupeesToPaise,
  newEventId,
  paiseToDecimalString,
  signedDecimalRupeesToPaise,
} from "@/lib/finance/primitives";
import type { ScenarioKind } from "@/lib/finance/types";
import { removeScenario, saveScenario } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { ForecastLineChart } from "@/components/ui/charts";
import { MoneyValue } from "@/components/ui/money-value";

export function ForecastView() {
  const {
    client,
    user,
    workspaceId,
    cashPosition,
    monthlySummary,
    obligations,
    loanSummaries,
    goalSummaries,
    scenarios,
    currentMonthKey,
    pushToast,
  } = useOffdue();

  const [scenarioName, setScenarioName] = useState("Custom planning scenario");
  const [kind, setKind] = useState<ScenarioKind>("base");
  const [horizonMonths, setHorizonMonths] = useState(12);
  const [incomeStr, setIncomeStr] = useState(
    paiseToDecimalString(monthlySummary.expectedIncomePaise || monthlySummary.actualIncomePaise)
  );
  const [deltaStr, setDeltaStr] = useState("0");
  const [expenseOverrideStr, setExpenseOverrideStr] = useState("");
  const [extraLoanStr, setExtraLoanStr] = useState("0");
  const [goldReserveStr, setGoldReserveStr] = useState("0");
  const [goalContribStr, setGoalContribStr] = useState("0");
  const [busy, setBusy] = useState(false);

  const safeParse = (val: string, fallback = 0): number => {
    try {
      return val.trim() ? decimalRupeesToPaise(val.trim()) : fallback;
    } catch {
      return fallback;
    }
  };

  const safeParseSigned = (val: string): number => {
    try {
      return val.trim() ? signedDecimalRupeesToPaise(val.trim()) : 0;
    } catch {
      return 0;
    }
  };

  const forecast = useMemo(() => {
    const expenseOverride = expenseOverrideStr.trim()
      ? safeParse(expenseOverrideStr, 0)
      : null;
    return runForecastScenario({
      startMonthKey: currentMonthKey,
      startingAvailableCashPaise: cashPosition.totalRecordedCashPaise,
      startingEarmarkedPaise: cashPosition.totalEarmarkedSavingsPaise,
      scenario: {
        horizonMonths,
        expectedMonthlyIncomePaise: safeParse(incomeStr, 0),
        variableIncomeDeltaPaise: safeParseSigned(deltaStr),
        monthlyExpenseOverridePaise: expenseOverride,
        extraLoanRepaymentPaise: safeParse(extraLoanStr, 0),
        goldInterestReserveMonthlyPaise: safeParse(goldReserveStr, 0),
        monthlyGoalContributionPaise: safeParse(goalContribStr, 0),
      },
      obligations,
      loanSummaries,
      goalSummaries,
    });
  }, [
    currentMonthKey,
    cashPosition.totalRecordedCashPaise,
    cashPosition.totalEarmarkedSavingsPaise,
    horizonMonths,
    incomeStr,
    deltaStr,
    expenseOverrideStr,
    extraLoanStr,
    goldReserveStr,
    goalContribStr,
    obligations,
    loanSummaries,
    goalSummaries,
  ]);

  const applyPreset = (preset: "base" | "alt-income" | "extra-repayment" | "savings") => {
    const baseIncome = monthlySummary.expectedIncomePaise || monthlySummary.actualIncomePaise;
    const p = buildPresetScenario(preset, baseIncome, 0);
    setKind(preset);
    setScenarioName(
      preset === "base"
        ? "Base scenario"
        : preset === "alt-income"
          ? "Alternative income (-10%)"
          : preset === "extra-repayment"
            ? "Extra repayment (+₹5,000)"
            : "Savings contribution (+₹3,000)"
    );
    setHorizonMonths(p.horizonMonths);
    setIncomeStr(paiseToDecimalString(p.expectedMonthlyIncomePaise));
    setDeltaStr(paiseToDecimalString(p.variableIncomeDeltaPaise));
    setExpenseOverrideStr("");
    setExtraLoanStr(paiseToDecimalString(p.extraLoanRepaymentPaise));
    setGoldReserveStr(paiseToDecimalString(p.goldInterestReserveMonthlyPaise));
    setGoalContribStr(paiseToDecimalString(p.monthlyGoalContributionPaise));
  };

  const handleSaveScenario = async () => {
    if (!client || !user || busy) return;
    setBusy(true);
    try {
      const res = await saveScenario(
        client.db,
        workspaceId,
        user.uid,
        {
          scenarioId: newEventId(),
          name: scenarioName.trim() || "Saved scenario",
          kind,
          horizonMonths,
          expectedMonthlyIncomePaise: safeParse(incomeStr, 0),
          variableIncomeDeltaPaise: safeParseSigned(deltaStr),
          monthlyExpenseOverridePaise: expenseOverrideStr.trim()
            ? safeParse(expenseOverrideStr, 0)
            : null,
          extraLoanRepaymentPaise: safeParse(extraLoanStr, 0),
          goldInterestReserveMonthlyPaise: safeParse(goldReserveStr, 0),
          monthlyGoalContributionPaise: safeParse(goalContribStr, 0),
          notes: "Planning object only — isolated from actual ledger",
        },
        true
      );
      setBusy(false);
      if (!res.ok) pushToast("danger", res.message);
      else pushToast("positive", "Saved planning scenario (ledger unchanged).");
    } catch (err) {
      setBusy(false);
      pushToast("danger", err instanceof Error ? err.message : "Could not save scenario.");
    }
  };

  const handleDeleteScenario = async (id: string) => {
    if (!client) return;
    const res = await removeScenario(client.db, workspaceId, id);
    if (!res.ok) pushToast("danger", res.message);
    else pushToast("neutral", "Removed saved scenario.");
  };

  return (
    <div className="stack-lg">
      <div className="alert alert-info">{forecast.assumptionsLabel}</div>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Scenario assumptions</h2>
            <p className="section-sub">Changing controls updates projections instantly without altering ledger entries.</p>
          </div>
          <div className="action-row">
            <button type="button" className="pill" onClick={() => applyPreset("base")}>Base</button>
            <button type="button" className="pill" onClick={() => applyPreset("alt-income")}>Alt income</button>
            <button type="button" className="pill" onClick={() => applyPreset("extra-repayment")}>Extra repay</button>
            <button type="button" className="pill" onClick={() => applyPreset("savings")}>Savings</button>
          </div>
        </div>

        <div className="filter-grid forecast-grid mt-16">
          <label className="field">
            <span>Scenario label</span>
            <input type="text" value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} maxLength={80} />
          </label>
          <label className="field">
            <span>Horizon (months)</span>
            <input
              type="number"
              min={1}
              max={60}
              value={horizonMonths}
              onChange={(e) => setHorizonMonths(Math.max(1, Math.min(60, Number(e.target.value) || 12)))}
            />
          </label>
          <label className="field">
            <span>Expected monthly income (₹)</span>
            <input type="text" inputMode="decimal" value={incomeStr} onChange={(e) => setIncomeStr(e.target.value)} />
          </label>
          <label className="field">
            <span>Variable income delta (₹, can be negative)</span>
            <input type="text" inputMode="decimal" value={deltaStr} onChange={(e) => setDeltaStr(e.target.value)} />
          </label>
          <label className="field">
            <span>Expense override (₹, blank = planned obligations)</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="Uses budget obligations"
              value={expenseOverrideStr}
              onChange={(e) => setExpenseOverrideStr(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Extra monthly loan repayment (₹)</span>
            <input type="text" inputMode="decimal" value={extraLoanStr} onChange={(e) => setExtraLoanStr(e.target.value)} />
          </label>
          <label className="field">
            <span>Gold interest reserve / month (₹)</span>
            <input type="text" inputMode="decimal" value={goldReserveStr} onChange={(e) => setGoldReserveStr(e.target.value)} />
          </label>
          <label className="field">
            <span>Monthly goal earmark (₹)</span>
            <input type="text" inputMode="decimal" value={goalContribStr} onChange={(e) => setGoalContribStr(e.target.value)} />
          </label>
        </div>

        <div className="form-actions-left mt-16">
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void handleSaveScenario()}>
            <Save size={15} aria-hidden="true" />
            <span>{busy ? "Saving..." : "Save scenario"}</span>
          </button>
        </div>
      </section>

      <section className="grid-3">
        <article className="card">
          <div className="metric-label"><span>Cumulative projected funding gap</span></div>
          <div className="metric metric-sm"><MoneyValue paise={forecast.totalCumulativeGapPaise} /></div>
          <div className="metric-note">Sum of negative monthly shortfalls</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Lowest projected cash</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={forecast.lowestProjectedCashPaise} signed />
          </div>
          <div className="metric-note">Across {horizonMonths}-month horizon</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Projected debt-free month</span></div>
          <div className="metric metric-sm tabular-nums">
            {forecast.canProjectDebtFreeDate
              ? forecast.debtFreeMonthKey ?? "Beyond horizon"
              : "Insufficient data"}
          </div>
          <div className="metric-note">Never fabricated when terms are unknown</div>
        </article>
      </section>

      {forecast.missingDataReasons.length > 0 ? (
        <div className="alert alert-warn">
          <div>
            <strong>Why debt-free projection is unavailable:</strong>
            <ul className="plain-list">
              {forecast.missingDataReasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <section className="card">
        <h2 className="section-title">Cash flow &amp; earmarked savings projection</h2>
        <div className="mt-16">
          <ForecastLineChart title="Projected ending cash and earmarked savings" points={forecast.points} />
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">Monthly breakdown</h2>
        <div className="table-scroll mt-12">
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th className="num">Income</th>
                <th className="num">Expenses</th>
                <th className="num">Loans</th>
                <th className="num">Milestones</th>
                <th className="num">Net</th>
                <th className="num">Ending cash</th>
              </tr>
            </thead>
            <tbody>
              {forecast.points.map((p) => (
                <tr key={p.monthKey}>
                  <td className="tabular-nums">{p.monthKey}</td>
                  <td className="num"><MoneyValue paise={p.projectedIncomePaise} /></td>
                  <td className="num"><MoneyValue paise={p.projectedExpensePaise} /></td>
                  <td className="num"><MoneyValue paise={p.projectedLoanObligationsPaise} /></td>
                  <td className="num"><MoneyValue paise={p.projectedTuitionMilestonesPaise} /></td>
                  <td className="num"><MoneyValue paise={p.projectedSurplusOrShortfallPaise} signed /></td>
                  <td className="num"><MoneyValue paise={p.projectedEndingCashPaise} signed /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {scenarios.length > 0 ? (
        <section className="card">
          <h2 className="section-title">Saved planning scenarios ({scenarios.length})</h2>
          <div className="dues">
            {scenarios.map((sc) => (
              <div key={sc.scenarioId} className="due">
                <div>
                  <b>{sc.name}</b>
                  <small>{sc.kind} · {sc.horizonMonths} months</small>
                </div>
                <div className="row-end">
                  <button
                    type="button"
                    className="pill"
                    onClick={() => {
                      setScenarioName(sc.name);
                      setKind(sc.kind);
                      setHorizonMonths(sc.horizonMonths);
                      setIncomeStr(paiseToDecimalString(sc.expectedMonthlyIncomePaise));
                      setDeltaStr(paiseToDecimalString(sc.variableIncomeDeltaPaise));
                      setExpenseOverrideStr(
                        sc.monthlyExpenseOverridePaise !== null
                          ? paiseToDecimalString(sc.monthlyExpenseOverridePaise)
                          : ""
                      );
                      setExtraLoanStr(paiseToDecimalString(sc.extraLoanRepaymentPaise));
                      setGoldReserveStr(paiseToDecimalString(sc.goldInterestReserveMonthlyPaise));
                      setGoalContribStr(paiseToDecimalString(sc.monthlyGoalContributionPaise));
                    }}
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete scenario ${sc.name}`}
                    onClick={() => void handleDeleteScenario(sc.scenarioId)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

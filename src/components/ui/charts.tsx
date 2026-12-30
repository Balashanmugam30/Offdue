"use client";

import { useState } from "react";
import { formatPaiseINR, formatSignedPaiseINR } from "@/lib/finance/primitives";

type BarDatum = {
  label: string;
  primaryPaise: number;
  secondaryPaise?: number;
};

/**
 * Accessible SVG comparison bars (e.g., Planned vs Actual, Income vs Expense).
 * Includes hover/focus tooltip and a screen-reader table summary.
 */
export function ComparisonBarChart({
  title,
  primaryLabel,
  secondaryLabel,
  data,
}: {
  title: string;
  primaryLabel: string;
  secondaryLabel?: string;
  data: BarDatum[];
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primaryPaise, d.secondaryPaise ?? 0])
  );
  const width = 560;
  const height = 210;
  const padL = 16;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const groupW = data.length > 0 ? plotW / data.length : plotW;

  return (
    <div className="chart-wrap">
      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-swatch swatch-primary" />
          {primaryLabel}
        </span>
        {secondaryLabel ? (
          <span className="legend-item">
            <span className="legend-swatch swatch-secondary" />
            {secondaryLabel}
          </span>
        ) : null}
        {activeIdx !== null && data[activeIdx] ? (
          <span className="chart-readout tabular-nums" role="status">
            {data[activeIdx].label}: {formatPaiseINR(data[activeIdx].primaryPaise)}
            {secondaryLabel && data[activeIdx].secondaryPaise !== undefined
              ? ` vs ${formatPaiseINR(data[activeIdx].secondaryPaise!)}`
              : ""}
          </span>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label={title}
      >
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <line
              key={t}
              x1={padL}
              x2={width - padR}
              y1={y}
              y2={y}
              stroke="var(--line)"
              strokeDasharray={t === 0 ? undefined : "4 4"}
            />
          );
        })}
        {data.map((d, idx) => {
          const gx = padL + idx * groupW;
          const bw = secondaryLabel ? Math.min(28, groupW * 0.34) : Math.min(44, groupW * 0.52);
          const gap = secondaryLabel ? 6 : 0;
          const x1 = gx + (groupW - bw * (secondaryLabel ? 2 : 1) - gap) / 2;
          const h1 = Math.max(2, Math.round((d.primaryPaise / maxVal) * plotH));
          const h2 =
            secondaryLabel && d.secondaryPaise !== undefined
              ? Math.max(2, Math.round((d.secondaryPaise / maxVal) * plotH))
              : 0;
          return (
            <g
              key={d.label}
              tabIndex={0}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onFocus={() => setActiveIdx(idx)}
              onBlur={() => setActiveIdx(null)}
              style={{ cursor: "pointer", outline: "none" }}
            >
              <rect
                x={x1}
                y={padT + plotH - h1}
                width={bw}
                height={h1}
                rx={6}
                fill="var(--green)"
              />
              {secondaryLabel && d.secondaryPaise !== undefined ? (
                <rect
                  x={x1 + bw + gap}
                  y={padT + plotH - h2}
                  width={bw}
                  height={h2}
                  rx={6}
                  fill="var(--chart-muted)"
                />
              ) : null}
              <text
                x={gx + groupW / 2}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fill="var(--sub)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Item</th>
            <th>{primaryLabel}</th>
            {secondaryLabel ? <th>{secondaryLabel}</th> : null}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{formatPaiseINR(d.primaryPaise)}</td>
              {secondaryLabel ? (
                <td>{formatPaiseINR(d.secondaryPaise ?? 0)}</td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Interactive SVG line/area chart for deterministic cash flow & forecast projections.
 */
export function ForecastLineChart({
  title,
  points,
}: {
  title: string;
  points: Array<{
    monthKey: string;
    projectedEndingCashPaise: number;
    projectedSurplusOrShortfallPaise: number;
    projectedEarmarkedPaise: number;
  }>;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (points.length === 0) {
    return <div className="empty">No projection points available.</div>;
  }

  const allVals = points.flatMap((p) => [p.projectedEndingCashPaise, p.projectedEarmarkedPaise, 0]);
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const span = Math.max(1, maxVal - minVal);

  const width = 640;
  const height = 220;
  const padL = 16;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xAt = (i: number) =>
    points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
  const yAt = (val: number) => padT + plotH - ((val - minVal) / span) * plotH;

  const cashPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.projectedEndingCashPaise).toFixed(1)}`)
    .join(" ");
  const earPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.projectedEarmarkedPaise).toFixed(1)}`)
    .join(" ");
  const zeroY = yAt(0);
  const areaPath = `${cashPath} L${xAt(points.length - 1).toFixed(1)},${zeroY.toFixed(1)} L${xAt(0).toFixed(1)},${zeroY.toFixed(1)} Z`;

  const active = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="chart-wrap">
      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-swatch swatch-primary" />
          Projected cash
        </span>
        <span className="legend-item">
          <span className="legend-swatch swatch-gold" />
          Projected earmarked
        </span>
        <span className="chart-readout tabular-nums" role="status">
          {active.monthKey}: Cash {formatSignedPaiseINR(active.projectedEndingCashPaise)} · Monthly{" "}
          {formatSignedPaiseINR(active.projectedSurplusOrShortfallPaise)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label={title}
      >
        <line x1={padL} x2={width - padR} y1={zeroY} y2={zeroY} stroke="var(--line)" strokeWidth={1.5} />
        <path d={areaPath} fill="var(--green)" fillOpacity={0.12} />
        <path d={cashPath} fill="none" stroke="var(--green)" strokeWidth={2.5} strokeLinejoin="round" />
        <path
          d={earPath}
          fill="none"
          stroke="var(--gold)"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        {points.map((p, i) => {
          const cx = xAt(i);
          const cy = yAt(p.projectedEndingCashPaise);
          const showLabel = i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 6) === 0;
          return (
            <g
              key={p.monthKey}
              tabIndex={0}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              style={{ cursor: "pointer", outline: "none" }}
            >
              <circle
                cx={cx}
                cy={cy}
                r={hoverIdx === i ? 5.5 : 3.5}
                fill={p.projectedEndingCashPaise < 0 ? "var(--danger)" : "var(--green)"}
              />
              {showLabel ? (
                <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill="var(--sub)">
                  {p.monthKey.slice(2)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Projected ending cash</th>
            <th>Monthly surplus or shortfall</th>
            <th>Projected earmarked</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.monthKey}>
              <td>{p.monthKey}</td>
              <td>{formatSignedPaiseINR(p.projectedEndingCashPaise)}</td>
              <td>{formatSignedPaiseINR(p.projectedSurplusOrShortfallPaise)}</td>
              <td>{formatPaiseINR(p.projectedEarmarkedPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Stacked horizontal bar splitting loan repayment cash into principal, interest, fees, and unallocated.
 */
export function StackedAllocationBar({
  principalPaise,
  interestPaise,
  feesPaise,
  unallocatedPaise,
}: {
  principalPaise: number;
  interestPaise: number;
  feesPaise: number;
  unallocatedPaise: number;
}) {
  const total = principalPaise + interestPaise + feesPaise + unallocatedPaise;
  if (total <= 0) {
    return <div className="muted">No loan payments recorded yet.</div>;
  }
  const pct = (v: number) => `${((v / total) * 100).toFixed(2)}%`;

  return (
    <div className="stack-bar-wrap">
      <div className="stack-bar" role="img" aria-label="Loan repayment breakdown">
        {principalPaise > 0 ? (
          <div style={{ width: pct(principalPaise), background: "var(--green)" }} title={`Principal: ${formatPaiseINR(principalPaise)}`} />
        ) : null}
        {interestPaise > 0 ? (
          <div style={{ width: pct(interestPaise), background: "var(--warn)" }} title={`Interest: ${formatPaiseINR(interestPaise)}`} />
        ) : null}
        {feesPaise > 0 ? (
          <div style={{ width: pct(feesPaise), background: "var(--danger)" }} title={`Fees: ${formatPaiseINR(feesPaise)}`} />
        ) : null}
        {unallocatedPaise > 0 ? (
          <div style={{ width: pct(unallocatedPaise), background: "var(--chart-muted)" }} title={`Unallocated: ${formatPaiseINR(unallocatedPaise)}`} />
        ) : null}
      </div>
      <div className="stack-legend tabular-nums">
        <span><i style={{ background: "var(--green)" }} /> Principal {formatPaiseINR(principalPaise)}</span>
        <span><i style={{ background: "var(--warn)" }} /> Interest {formatPaiseINR(interestPaise)}</span>
        <span><i style={{ background: "var(--danger)" }} /> Fees {formatPaiseINR(feesPaise)}</span>
        {unallocatedPaise > 0 ? (
          <span><i style={{ background: "var(--chart-muted)" }} /> Unallocated {formatPaiseINR(unallocatedPaise)}</span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * M13 — Interactive Money Flow SVG diagram (Monarch-inspired income-to-outflow Sankey view).
 * Pointer/focus highlights individual ribbons without cluttering mobile labels,
 * plus an accessible screen-reader breakdown table.
 */
export function MoneyFlowSankey({
  incomePaise,
  expensesPaise,
  principalPaise,
  interestAndFeesPaise,
  unallocatedLoanPaise,
  earmarksPaise,
}: {
  incomePaise: number;
  expensesPaise: number;
  principalPaise: number;
  interestAndFeesPaise: number;
  unallocatedLoanPaise: number;
  earmarksPaise: number;
}) {
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const targets = [
    { label: "Household expenses", value: expensesPaise, color: "var(--chart-muted)" },
    { label: "Loan principal", value: principalPaise, color: "var(--green)" },
    { label: "Interest & fees", value: interestAndFeesPaise, color: "var(--warn)" },
    { label: "Unallocated loan", value: unallocatedLoanPaise, color: "var(--danger)" },
    { label: "Goal earmarks", value: earmarksPaise, color: "var(--gold)" },
  ].filter((t) => t.value > 0);

  const totalOut = targets.reduce((s, t) => s + t.value, 0);
  if (incomePaise <= 0 && totalOut <= 0) {
    return (
      <div className="empty">
        <strong>No cash flow recorded this month</strong>
        Income, expenses, loan payments and goal earmarks will map here once recorded.
      </div>
    );
  }

  const maxTotal = Math.max(1, incomePaise, totalOut);
  const w = 560;
  const h = 190;
  const srcH = Math.max(24, Math.round((incomePaise / maxTotal) * 140));
  const srcY = Math.round((h - srcH) / 2);

  let cursorY = 16;
  const gap = 10;
  const usableH = h - 32 - gap * Math.max(0, targets.length - 1);
  const activeTarget = targets.find((t) => t.label === activeLabel) ?? null;

  return (
    <div className="chart-wrap">
      {activeTarget ? (
        <div className="chart-legend">
          <span className="chart-readout tabular-nums" role="status">
            {activeTarget.label}: {formatPaiseINR(activeTarget.value)}
          </span>
        </div>
      ) : null}
      <svg viewBox={`0 0 ${w} ${h}`} className="chart-svg" role="img" aria-label="Monthly money flow diagram">
        <text x={8} y={srcY + srcH / 2 - 4} fontSize="12" fontWeight="600" fill="var(--ink)">
          Income
        </text>
        <text x={8} y={srcY + srcH / 2 + 12} fontSize="11" fill="var(--sub)">
          {formatPaiseINR(incomePaise)}
        </text>
        <rect x={118} y={srcY} width={16} height={srcH} rx={6} fill="var(--green)" />

        {targets.map((t) => {
          const bh = Math.max(18, Math.round((t.value / Math.max(1, totalOut)) * usableH));
          const y1 = srcY + srcH / 2;
          const y2 = cursorY + bh / 2;
          const d = `M 134 ${y1} C 228 ${y1}, 256 ${y2}, 346 ${y2}`;
          const isFocused = activeLabel === null || activeLabel === t.label;
          const el = (
            <g
              key={t.label}
              tabIndex={0}
              onMouseEnter={() => setActiveLabel(t.label)}
              onMouseLeave={() => setActiveLabel(null)}
              onFocus={() => setActiveLabel(t.label)}
              onBlur={() => setActiveLabel(null)}
              style={{
                cursor: "pointer",
                outline: "none",
                opacity: isFocused ? 1 : 0.35,
                transition: "opacity 180ms var(--ease-ui)",
              }}
            >
              <path
                d={d}
                fill="none"
                stroke={t.color}
                strokeOpacity={activeLabel === t.label ? 0.62 : 0.35}
                strokeWidth={Math.max(3, Math.min(26, bh * 0.65))}
              />
              <rect x={346} y={cursorY} width={14} height={bh} rx={5} fill={t.color} />
              <text x={370} y={cursorY + bh / 2 - 2} fontSize="12" fontWeight="500" fill="var(--ink)">
                {t.label}
              </text>
              <text x={370} y={cursorY + bh / 2 + 12} fontSize="11" fill="var(--sub)">
                {formatPaiseINR(t.value)}
              </text>
            </g>
          );
          cursorY += bh + gap;
          return el;
        })}
      </svg>

      <table className="sr-only">
        <caption>Monthly money flow breakdown</caption>
        <thead>
          <tr>
            <th>Flow</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Income</td>
            <td>{formatPaiseINR(incomePaise)}</td>
          </tr>
          {targets.map((t) => (
            <tr key={t.label}>
              <td>{t.label}</td>
              <td>{formatPaiseINR(t.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

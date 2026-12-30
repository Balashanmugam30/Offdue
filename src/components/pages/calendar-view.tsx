"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { deriveCalendarItems } from "@/lib/finance/engine";
import { buildCalendarIcs, triggerFileDownload } from "@/lib/finance/csv";
import {
  daysInMonth,
  formatMonthLabel,
  formatShortDate,
  paiseToDecimalString,
  shiftMonthKey,
} from "@/lib/finance/primitives";
import { useOffdue } from "@/components/auth-provider";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarView() {
  const {
    obligations,
    loans,
    goals,
    effectiveEvents,
    currentMonthKey,
    todayDate,
    openQuickAdd,
    pushToast,
  } = useOffdue();

  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [slideDir, setSlideDir] = useState<"none" | "prev" | "next">("none");
  const [selectedDate, setSelectedDate] = useState<string | null>(todayDate);

  const items = useMemo(
    () =>
      deriveCalendarItems(obligations, loans, goals, effectiveEvents, monthKey, todayDate),
    [obligations, loans, goals, effectiveEvents, monthKey, todayDate]
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, typeof items>();
    for (const item of items) {
      const key = item.date || "unknown";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [items]);

  const [year, month1] = monthKey.split("-").map(Number);
  const firstDow = new Date(Date.UTC(year, month1 - 1, 1)).getUTCDay();
  const totalDays = daysInMonth(year, month1);

  const cells: Array<string | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: totalDays }, (_, i) =>
      `${monthKey}-${String(i + 1).padStart(2, "0")}`
    ),
  ];

  const selectedItems = selectedDate ? itemsByDate.get(selectedDate) ?? [] : items;
  const unknownDateItems = itemsByDate.get("unknown") ?? [];

  const handleExportIcs = () => {
    const ics = buildCalendarIcs(items);
    triggerFileDownload(ics, `offdue-calendar-${monthKey}.ics`, "text/calendar;charset=utf-8");
    pushToast("neutral", "Exported monthly calendar (.ics).");
  };

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <div className="action-row">
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous month"
            onClick={() => {
              const next = shiftMonthKey(monthKey, -1);
              setSlideDir("prev");
              setMonthKey(next);
              setSelectedDate(null);
            }}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <h2 className="section-title month-heading">{formatMonthLabel(monthKey)}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Next month"
            onClick={() => {
              const next = shiftMonthKey(monthKey, 1);
              setSlideDir("next");
              setMonthKey(next);
              setSelectedDate(null);
            }}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="action-row">
          <button
            type="button"
            className="pill"
            onClick={() => {
              setMonthKey(currentMonthKey);
              setSelectedDate(todayDate);
            }}
          >
            Today
          </button>
          <button type="button" className="pill" onClick={handleExportIcs}>
            <Download size={15} aria-hidden="true" />
            <span>Export .ics</span>
          </button>
        </div>
      </div>

      <section className="section-grid">
        <article className="card">
          <div
            key={monthKey}
            className={`cal-grid ${slideDir === "next" ? "cal-slide-next" : slideDir === "prev" ? "cal-slide-prev" : ""}`}
            role="grid"
            aria-label={formatMonthLabel(monthKey)}
          >
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="cal-weekday" role="columnheader">
                {wd}
              </div>
            ))}
            {cells.map((dateStr, idx) => {
              if (!dateStr) return <div key={`empty-${idx}`} className="cal-cell cal-empty" />;
              const dayItems = itemsByDate.get(dateStr) ?? [];
              const hasOverdue = dayItems.some((x) => x.status === "overdue");
              const hasPending = dayItems.some((x) => x.status === "pending");
              const isSelected = selectedDate === dateStr;
              const isToday = dateStr === todayDate;
              return (
                <button
                  key={dateStr}
                  type="button"
                  className={`cal-cell ${isSelected ? "cal-selected" : ""} ${isToday ? "cal-today" : ""}`}
                  aria-label={`${formatShortDate(dateStr)}, ${dayItems.length} scheduled items`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDate(dateStr)}
                >
                  <span className="tabular-nums">{Number(dateStr.slice(8))}</span>
                  {dayItems.length > 0 ? (
                    <span className="cal-dots" aria-hidden="true">
                      <span
                        className={`dot ${
                          hasOverdue ? "dot-danger" : hasPending ? "dot-warn" : "dot-positive"
                        }`}
                      />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="metric-note mt-12">
            Scheduled obligations are reminders only and are never auto-recorded as paid. Export .ics to add due dates to your phone calendar.
          </p>
        </article>

        <article className="card">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">
                {selectedDate ? formatShortDate(selectedDate) : `All items in ${formatMonthLabel(monthKey)}`}
              </h2>
              <p className="section-sub">{selectedItems.length} items</p>
            </div>
            {selectedDate ? (
              <button type="button" className="text-link-btn" onClick={() => setSelectedDate(null)}>
                Show month
              </button>
            ) : null}
          </div>

          {selectedItems.length === 0 ? (
            <div className="empty empty-illustrated">
              <EmptyIllustration kind="no-obligations" size={60} />
              <div>
                <strong>No scheduled payments</strong>
                Nothing due for this selection.
              </div>
            </div>
          ) : (
            <div className="dues">
              {selectedItems.map((item) => (
                <div key={item.id} className="due">
                  <div>
                    <b>{item.title}</b>
                    <small>
                      {item.date ? formatShortDate(item.date) : "Date unknown"} · {item.category}
                    </small>
                  </div>
                  <div className="row-end">
                    <MoneyValue paise={item.amountPaise} unknownLabel="Unknown" />
                    <StatusBadge
                      label={item.status}
                      tone={
                        item.status === "paid"
                          ? "positive"
                          : item.status === "overdue"
                            ? "danger"
                            : item.status === "unknown-date"
                              ? "neutral"
                              : "pending"
                      }
                    />
                    {item.status !== "paid" ? (
                      <button
                        type="button"
                        className="pill"
                        onClick={() =>
                          openQuickAdd({
                            action: item.kind === "loan-due" ? "loan-payment" : "expense",
                            loanId: item.linkedLoanId,
                            obligationId: item.linkedObligationId,
                            category: item.category,
                            amountDecimal:
                              item.amountPaise !== null ? paiseToDecimalString(item.amountPaise) : "",
                            notes: item.title,
                          })
                        }
                      >
                        Record
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}

          {unknownDateItems.length > 0 && selectedDate ? (
            <div className="mt-16">
              <h3 className="section-title">Items without due dates ({unknownDateItems.length})</h3>
              <div className="dues">
                {unknownDateItems.map((item) => (
                  <div key={item.id} className="due">
                    <div>
                      <b>{item.title}</b>
                      <small>{item.category}</small>
                    </div>
                    <MoneyValue paise={item.amountPaise} unknownLabel="Unknown" />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </article>
      </section>
    </div>
  );
}

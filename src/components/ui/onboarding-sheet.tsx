"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useOffdue } from "@/components/auth-provider";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { InstallPwaButton } from "./install-pwa-button";

/**
 * C7 — Guided family onboarding checklist (completely separate from synthetic demo fixtures).
 * Guides Bala and family through setting up profiles, accounts, loans, gold pledges,
 * recurring obligations, and goals while keeping unknown values explicitly unknown.
 */
export function OnboardingChecklist() {
  const { householdMembers, accounts, loans, obligations, goals } = useOffdue();

  const steps = [
    {
      label: "Add household member profiles",
      detail: "Profiles are separate from logins — not every family member needs an account.",
      done: householdMembers.length > 0,
      href: "/family",
      cta: "Open Family",
    },
    {
      label: "Add accounts & opening balances",
      detail: "Track cash, bank, UPI-linked, or savings accounts without bank passwords.",
      done: accounts.length > 0,
      href: "/money",
      cta: "Open Money",
    },
    {
      label: "Add active, closed, or gold loans",
      detail: "Leave unknown interest rates or balances blank — never invent estimates.",
      done: loans.length > 0,
      href: "/loans",
      cta: "Open Loans",
    },
    {
      label: "Set recurring monthly obligations",
      detail: "Separate planned bills and expected income from actual paid transactions.",
      done: obligations.length > 0,
      href: "/family",
      cta: "Add obligations",
    },
    {
      label: "Add savings or education goals",
      detail: "Track college tuition milestones without double-counting earmarked cash.",
      done: goals.length > 0,
      href: "/goals",
      cta: "Open Goals",
    },
  ];

  const completed = steps.filter((s) => s.done).length;

  return (
    <section className="card onboarding-card">
      <div className="onboarding-head">
        <EmptyIllustration kind="new-household" size={64} />
        <div>
          <h2 className="section-title">Set up your family workspace</h2>
          <p className="section-sub">
            {completed} of {steps.length} guided steps complete · Zero sample data is preloaded.
          </p>
        </div>
      </div>

      <div className="dues mt-16">
        {steps.map((step) => (
          <div key={step.label} className="due">
            <div className="row-start">
              <CheckCircle2
                size={18}
                color={step.done ? "var(--green)" : "var(--sub)"}
                aria-hidden="true"
              />
              <div>
                <b>{step.label}</b>
                <small>{step.detail}</small>
              </div>
            </div>
            <Link href={step.href} className={step.done ? "pill" : "btn-primary"}>
              <span>{step.done ? "Review" : step.cta}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
      <div className="empty mt-16">
        <strong>Install Offdue on your phone</strong>
        <div className="mt-8">
          <InstallPwaButton />
        </div>
      </div>
    </section>
  );
}

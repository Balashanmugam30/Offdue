"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { OffdueIcon, type OffdueIconName } from "@/components/icons/offdue-icons";

const DOCK_LINKS: ReadonlyArray<{ href: string; label: string; icon: OffdueIconName }> = [
  { href: "/today", label: "Today", icon: "today" },
  { href: "/money", label: "Money", icon: "money" },
  { href: "/loans", label: "Loans", icon: "loans" },
  { href: "/family", label: "Family", icon: "family" },
];

function isDockActive(pathname: string, href: string): boolean {
  if (href === "/today" && pathname === "/") return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * S04 — Floating botanical bottom dock for Android PWA.
 * Spring-based shared layoutId active pill + distinctive central Quick Add trigger.
 */
export function MobileFloatingDock({
  pathname,
  canAdd,
  onQuickAdd,
}: {
  pathname: string;
  canAdd: boolean;
  onQuickAdd: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const [pulseAdd, setPulseAdd] = useState(0);

  const renderDockLink = (item: { href: string; label: string; icon: OffdueIconName }) => {
    const active = isDockActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`dock-link ${active ? "dock-link-active" : ""}`}
        aria-current={active ? "page" : undefined}
      >
        {active ? (
          <motion.span
            layoutId="dock-active-pill"
            className="dock-active-pill"
            aria-hidden="true"
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 32, mass: 0.65 }
            }
          />
        ) : null}
        <span className="dock-icon">
          <OffdueIcon name={item.icon} size={20} active={active} animated={active} />
        </span>
        <span className="dock-label">{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="floating-dock-wrap">
      <nav className="floating-dock" aria-label="Primary mobile navigation">
        {renderDockLink(DOCK_LINKS[0]!)}
        {renderDockLink(DOCK_LINKS[1]!)}
        <motion.button
          type="button"
          aria-label="Add entry"
          className="dock-add-btn"
          disabled={!canAdd}
          whileTap={prefersReduced ? undefined : { scale: 0.92 }}
          onClick={() => {
            setPulseAdd((n) => n + 1);
            onQuickAdd();
          }}
        >
          <OffdueIcon name="quick-add" size={23} animated={pulseAdd > 0} key={pulseAdd} />
        </motion.button>
        {renderDockLink(DOCK_LINKS[2]!)}
        {renderDockLink(DOCK_LINKS[3]!)}
      </nav>
    </div>
  );
}

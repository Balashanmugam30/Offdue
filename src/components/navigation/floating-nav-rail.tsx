"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Moon, Sun } from "lucide-react";
import { OffdueLogoMark } from "@/components/brand/offdue-logo";
import { OffdueIcon, type OffdueIconName } from "@/components/icons/offdue-icons";

export type RailNavItem = {
  href: string;
  label: string;
  icon: OffdueIconName;
  group: "core" | "planning" | "system";
};

export const RAIL_ITEMS: ReadonlyArray<RailNavItem> = [
  { href: "/today", label: "Today", icon: "today", group: "core" },
  { href: "/money", label: "Money", icon: "money", group: "core" },
  { href: "/loans", label: "Loans", icon: "loans", group: "core" },
  { href: "/gold-vault", label: "Gold Vault", icon: "gold-vault", group: "core" },
  { href: "/family", label: "Family", icon: "family", group: "core" },
  { href: "/goals", label: "Goals", icon: "goals", group: "planning" },
  { href: "/calendar", label: "Calendar", icon: "calendar", group: "planning" },
  { href: "/forecast", label: "Forecast", icon: "forecast", group: "planning" },
  { href: "/reports", label: "Reports", icon: "reports", group: "planning" },
  { href: "/settings", label: "Settings", icon: "settings", group: "system" },
];

const RAIL_STORAGE_KEY = "offdue-rail-expanded";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/today" && pathname === "/") return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function FloatingNavRail({
  pathname,
  workspaceName,
  configMode,
  syncState,
  syncLabel,
  theme,
  onToggleTheme,
}: {
  pathname: string;
  workspaceName: string;
  configMode: "cloud" | "emulator" | "unconfigured";
  syncState: "offline-cache" | "pending" | "synced" | "error" | "idle" | "unconfigured";
  syncLabel: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const [expanded, setExpanded] = useState(true);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [justSelectedHref, setJustSelectedHref] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RAIL_STORAGE_KEY);
      if (saved === "0") queueMicrotask(() => setExpanded(false));
      if (saved === "1") queueMicrotask(() => setExpanded(true));
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(RAIL_STORAGE_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  const syncIconName: OffdueIconName =
    syncState === "synced"
      ? "confirmed"
      : syncState === "pending"
        ? "sync"
        : syncState === "error"
          ? "rejected"
          : syncState === "offline-cache"
            ? "offline"
            : "pending";

  const coreItems = RAIL_ITEMS.filter((i) => i.group === "core");
  const planningItems = RAIL_ITEMS.filter((i) => i.group === "planning");
  const systemItems = RAIL_ITEMS.filter((i) => i.group === "system");

  const renderLink = (item: RailNavItem) => {
    const active = isActiveRoute(pathname, item.href);
    const animateIcon = hoveredHref === item.href || justSelectedHref === item.href;
    return (
      <div
        key={item.href}
        className="rail-item-wrap"
        onMouseEnter={() => setHoveredHref(item.href)}
        onMouseLeave={() => setHoveredHref(null)}
      >
        <Link
          href={item.href}
          className={`rail-link ${active ? "rail-link-active" : ""} ${expanded ? "" : "rail-link-collapsed"}`}
          aria-current={active ? "page" : undefined}
          aria-label={!expanded ? item.label : undefined}
          onClick={() => setJustSelectedHref(item.href)}
        >
          {active ? (
            <motion.span
              layoutId="rail-active-pill"
              className="rail-active-pill"
              aria-hidden="true"
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 390, damping: 32, mass: 0.7 }
              }
            />
          ) : null}
          <span className="rail-icon">
            <OffdueIcon
              name={item.icon}
              size={20}
              active={active}
              animated={animateIcon}
            />
          </span>
          {expanded ? <span className="rail-label">{item.label}</span> : null}
        </Link>
        {!expanded && hoveredHref === item.href ? (
          <span className="rail-tooltip" role="tooltip">
            {item.label}
          </span>
        ) : null}
      </div>
    );
  };

  return (
    <motion.aside
      aria-label="Workspace navigation rail"
      className={`floating-rail ${expanded ? "floating-rail-expanded" : "floating-rail-collapsed"}`}
      animate={{ width: expanded ? 236 : 76 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : { type: "spring", stiffness: 340, damping: 34 }
      }
    >
      <div className="rail-top">
        <Link href="/today" className="rail-brand" aria-label="Offdue home">
          <OffdueLogoMark size={34} animateOnce />
          {expanded ? <span className="rail-wordmark">offdue</span> : null}
        </Link>
        <button
          type="button"
          className="rail-collapse-btn"
          aria-label={expanded ? "Collapse navigation" : "Expand navigation"}
          aria-expanded={expanded}
          onClick={toggleExpanded}
          title={expanded ? "Collapse rail" : "Expand rail"}
        >
          {expanded ? <ChevronLeft size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
        </button>
      </div>

      {expanded ? (
        <div className="rail-workspace">
          <span>Family workspace</span>
          <strong>{workspaceName}</strong>
          {configMode === "emulator" ? (
            <span className="rail-mode-tag">Local emulator</span>
          ) : configMode === "cloud" ? (
            <span className="rail-mode-tag rail-mode-cloud">Cloud connected</span>
          ) : null}
        </div>
      ) : null}

      <nav className="rail-nav" aria-label="Main navigation">
        <div className="rail-group">
          {expanded ? <span className="rail-group-label">Overview</span> : null}
          {coreItems.map(renderLink)}
        </div>
        <div className="rail-divider" aria-hidden="true" />
        <div className="rail-group">
          {expanded ? <span className="rail-group-label">Planning</span> : null}
          {planningItems.map(renderLink)}
        </div>
        <div className="rail-group rail-group-bottom">
          <div className="rail-divider" aria-hidden="true" />
          {systemItems.map(renderLink)}
        </div>
      </nav>

      <div className="rail-foot">
        <div className={`rail-sync ${expanded ? "" : "rail-sync-collapsed"}`} aria-live="polite" title={syncLabel}>
          <span className={`rail-sync-icon rail-sync-${syncState}`}>
            <OffdueIcon
              name={syncIconName}
              size={16}
              animated={syncState === "pending"}
            />
          </span>
          {expanded ? <span className="rail-sync-text">{syncLabel}</span> : null}
        </div>

        <button
          type="button"
          className={`rail-theme-btn ${expanded ? "" : "rail-link-collapsed"}`}
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Light appearance" : "Dark appearance"}
        >
          {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          {expanded ? <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span> : null}
        </button>
      </div>
    </motion.aside>
  );
}

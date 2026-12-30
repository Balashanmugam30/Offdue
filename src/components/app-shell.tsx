"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  BarChart3,
  CalendarDays,
  Eye,
  EyeOff,
  Gem,
  Home,
  Landmark,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  TrendingUp,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import {
  getDisplayModeSnapshot,
  getPrivacyMaskSnapshot,
  getServerDisplayModeSnapshot,
  getServerPrivacyMaskSnapshot,
  getServerThemeSnapshot,
  getThemeSnapshot,
  setPrivacyMask,
  setThemeMode,
  subscribePreferences,
} from "@/lib/preferences";
import { useOffdue } from "./auth-provider";
import { BrandMark } from "./brand-mark";
import { QuickAddSheet } from "./quick-add-sheet";
import { Modal } from "./ui/modal";

const PRIMARY_NAV = [
  { href: "/today", label: "Today", icon: Home },
  { href: "/money", label: "Money", icon: WalletCards },
  { href: "/loans", label: "Loans", icon: Landmark },
  { href: "/gold-vault", label: "Gold Vault", icon: Gem },
  { href: "/family", label: "Family", icon: Users },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/forecast", label: "Forecast", icon: TrendingUp },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const SECONDARY_MOBILE_NAV = [
  { href: "/gold-vault", label: "Gold Vault", icon: Gem },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/forecast", label: "Forecast", icon: TrendingUp },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/today" && pathname === "/") return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const MOBILE_SLOT_INDEX: Record<string, number> = {
  "/today": 0,
  "/": 0,
  "/money": 1,
  "/loans": 3,
  "/family": 4,
};

function mobileActiveSlot(pathname: string): number {
  for (const [prefix, idx] of Object.entries(MOBILE_SLOT_INDEX)) {
    if (prefix === "/" && pathname === "/") return 0;
    if (prefix !== "/" && (pathname === prefix || pathname.startsWith(`${prefix}/`))) return idx;
  }
  return -1;
}

function SidebarNav({ pathname }: { pathname: string }) {
  const activeIdx = PRIMARY_NAV.findIndex(({ href }) => isRouteActive(pathname, href));
  return (
    <nav className="nav" aria-label="Main navigation">
      <span
        className="nav-indicator"
        aria-hidden="true"
        style={{
          opacity: activeIdx >= 0 ? 1 : 0,
          transform: `translateY(${Math.max(0, activeIdx) * 44}px)`,
        }}
      />
      {PRIMARY_NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isRouteActive(pathname, href) ? "page" : undefined}
        >
          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AppShell(props: {
  title: string;
  eyebrow?: string;
  requireAuth?: boolean;
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="app">
          <aside className="sidebar" aria-hidden="true" />
          <main className="main">
            <header className="top">
              <div className="top-heading">
                <div className="eyebrow">{props.eyebrow ?? "Family finance, simplified"}</div>
                <h1>{props.title}</h1>
              </div>
            </header>
            <section className="card page-card" aria-busy="true">
              <p className="muted">Loading workspace...</p>
            </section>
          </main>
        </div>
      }
    >
      <AppShellInner {...props} />
    </Suspense>
  );
}

function AppShellInner({
  title,
  eyebrow = "Family finance, simplified",
  requireAuth = true,
  children,
}: {
  title: string;
  eyebrow?: string;
  requireAuth?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    status,
    statusMessage,
    user,
    member,
    workspace,
    configMode,
    sync,
    toasts,
    dismissToast,
    openQuickAdd,
    ensureAuthBooted,
    requestSignOut,
  } = useOffdue();

  useEffect(() => {
    if (requireAuth) void ensureAuthBooted();
  }, [ensureAuthBooted, requireAuth]);

  const theme = useSyncExternalStore(
    subscribePreferences,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const privacyMasked = useSyncExternalStore(
    subscribePreferences,
    getPrivacyMaskSnapshot,
    getServerPrivacyMaskSnapshot
  );
  const displayMode = useSyncExternalStore(
    subscribePreferences,
    getDisplayModeSnapshot,
    getServerDisplayModeSnapshot
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [pendingSignOutCount, setPendingSignOutCount] = useState<number | null>(null);

  const toggleTheme = () => setThemeMode(theme === "dark" ? "light" : "dark");
  const toggleMask = () => setPrivacyMask(!privacyMasked);

  const handleSignOutClick = async (force = false) => {
    setMenuOpen(false);
    const res = await requestSignOut(force);
    if (res.needsPendingConfirm) {
      setPendingSignOutCount(res.pendingCount ?? 1);
      return;
    }
    setPendingSignOutCount(null);
    router.push("/signin");
  };

  const syncDotClass =
    sync.state === "synced"
      ? "dot-positive"
      : sync.state === "pending"
        ? "dot-warn"
        : sync.state === "error"
          ? "dot-danger"
          : "dot-warn";

  const syncLabel =
    sync.state === "synced"
      ? configMode === "emulator"
        ? "Emulator synced"
        : "Synced"
      : sync.state === "pending"
        ? `${sync.pendingCount} pending sync`
        : sync.state === "offline-cache"
          ? "Using cached data"
          : sync.state === "error"
            ? "Sync attention needed"
            : sync.state === "unconfigured"
              ? "Setup pending"
              : "Not signed in";

  const avatarInitial =
    member?.displayName?.trim().charAt(0).toUpperCase() ||
    user?.displayName?.trim().charAt(0).toUpperCase() ||
    "O";

  // Fail-closed route guard: NEVER flash private content before authorization completes!
  const renderMainBody = () => {
    if (!requireAuth) return children;
    if (status === "authorized") return children;
    if (status === "initializing" || status === "checking-membership") {
      return (
        <section className="card page-card" aria-live="polite" aria-busy="true">
          <h2 className="section-title">
            {status === "initializing" ? "Opening workspace" : "Verifying access"}
          </h2>
          <p className="muted">{statusMessage}</p>
          <div className="skeleton-stack" aria-hidden="true">
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
            <div className="skeleton-grid">
              <div className="skeleton-box" />
              <div className="skeleton-box" />
            </div>
          </div>
        </section>
      );
    }
    if (status === "config-unavailable") {
      return (
        <section className="card page-card">
          <h2 className="section-title">Firebase configuration required</h2>
          <p className="muted">{statusMessage}</p>
          <div className="empty">
            <strong>Private data stays protected</strong>
            No financial records are displayed or stored while Firebase configuration is incomplete.
          </div>
          <div className="form-actions-left">
            <Link className="btn-primary" href="/signin">
              Open sign-in status
            </Link>
          </div>
        </section>
      );
    }
    if (status === "unauthorized" || status === "revoked") {
      return (
        <section className="card page-card">
          <h2 className="section-title">
            {status === "revoked" ? "Workspace access revoked" : "Account not authorized"}
          </h2>
          <p className="muted">{statusMessage}</p>
          <div className="form-actions-left">
            <Link className="btn-primary" href="/unauthorized">
              View access details
            </Link>
            <button type="button" className="pill" onClick={() => void handleSignOutClick(true)}>
              Sign out
            </button>
          </div>
        </section>
      );
    }
    if (status === "auth-error") {
      return (
        <section className="card page-card">
          <h2 className="section-title">Authentication error</h2>
          <p className="muted">{statusMessage}</p>
          <div className="form-actions-left">
            <Link className="btn-primary" href="/signin">
              Return to sign in
            </Link>
          </div>
        </section>
      );
    }
    return (
      <section className="card page-card">
        <h2 className="section-title">Sign in required</h2>
        <p className="muted">
          This private family workspace is only visible to authorized active members.
        </p>
        <div className="form-actions-left">
          <Link className="btn-primary" href="/signin">
            Continue to sign in
          </Link>
        </div>
      </section>
    );
  };

  return (
    <div className="app" data-display-mode={displayMode}>
      <aside className="sidebar" aria-label="Workspace sidebar">
        <Link href="/today" className="brand">
          <BrandMark size={34} animateOnMount />
          <span>offdue</span>
        </Link>
        <div className="workspace">
          Family workspace
          <strong>{workspace?.name ?? "Shared household"}</strong>
          {configMode === "emulator" ? (
            <span className="emulator-tag">Local demo emulator</span>
          ) : null}
        </div>
        <SidebarNav pathname={pathname} />
        <div className="sidebar-foot">
          <div className="status" aria-live="polite">
            <span className={`dot ${syncDotClass}`} />
            <span>{syncLabel}</span>
          </div>
          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            <span>{theme === "dark" ? "Light appearance" : "Dark appearance"}</span>
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <div className="top-heading">
            <div className="eyebrow">{eyebrow}</div>
            <h1>{title}</h1>
          </div>
          <div className="actions">
            <span className="sync" aria-live="polite">
              <span className={`dot ${syncDotClass}`} />
              {syncLabel}
            </span>
            {status === "authorized" ? (
              <button
                type="button"
                className="btn-primary desktop-add-btn"
                onClick={() => openQuickAdd()}
              >
                <Plus size={17} aria-hidden="true" />
                <span>Add</span>
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn"
              onClick={toggleMask}
              aria-label={privacyMasked ? "Show amounts" : "Hide amounts"}
              aria-pressed={privacyMasked}
              title="Visual privacy mask (display only, not security)"
            >
              {privacyMasked ? <Eye size={17} aria-hidden="true" /> : <EyeOff size={17} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="icon-btn mobile-more-trigger"
              aria-label="Open more destinations"
              onClick={() => setMoreOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="profile-anchor">
              <button
                type="button"
                className="icon-btn"
                aria-label="Open profile menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <span className="avatar">{avatarInitial}</span>
              </button>
              {menuOpen ? (
                <div className="profile-menu" role="menu">
                  <div className="profile-meta">
                    <strong>{member?.displayName ?? user?.displayName ?? "Not signed in"}</strong>
                    <span className="muted">{member ? `Role: ${member.role}` : status}</span>
                  </div>
                  {status === "authorized" ? (
                    <>
                      <Link href="/settings" onClick={() => setMenuOpen(false)}>
                        Settings
                      </Link>
                      <button type="button" onClick={() => { toggleTheme(); setMenuOpen(false); }}>
                        Toggle theme
                      </button>
                      <button type="button" onClick={() => void handleSignOutClick(false)}>
                        Sign out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link href="/signin" onClick={() => setMenuOpen(false)}>
                        Sign in
                      </Link>
                      <button type="button" onClick={() => { toggleTheme(); setMenuOpen(false); }}>
                        Toggle theme
                      </button>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {toasts.length > 0 ? (
          <div className="toast-stack" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={`toast toast-${t.tone}`}>
                <span>{t.message}</span>
                <button
                  type="button"
                  className="toast-close"
                  aria-label="Dismiss notification"
                  onClick={() => dismissToast(t.id)}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {renderMainBody()}
      </main>

      <nav className="mobile-nav" aria-label="Primary mobile navigation">
        {(() => {
          const slot = mobileActiveSlot(pathname);
          return (
            <span
              className="mobile-nav-indicator"
              aria-hidden="true"
              style={{
                opacity: slot >= 0 ? 1 : 0,
                transform: `translateX(${Math.max(0, slot) * 100}%)`,
              }}
            />
          );
        })()}
        <Link href="/today" aria-current={isRouteActive(pathname, "/today") ? "page" : undefined}>
          <Home size={19} aria-hidden="true" />
          <span>Today</span>
        </Link>
        <Link href="/money" aria-current={isRouteActive(pathname, "/money") ? "page" : undefined}>
          <WalletCards size={19} aria-hidden="true" />
          <span>Money</span>
        </Link>
        <button
          type="button"
          aria-label="Add entry"
          className="add"
          onClick={() => openQuickAdd()}
          disabled={status !== "authorized"}
        >
          <Plus size={21} aria-hidden="true" />
        </button>
        <Link href="/loans" aria-current={isRouteActive(pathname, "/loans") ? "page" : undefined}>
          <Landmark size={19} aria-hidden="true" />
          <span>Loans</span>
        </Link>
        <Link href="/family" aria-current={isRouteActive(pathname, "/family") ? "page" : undefined}>
          <Users size={19} aria-hidden="true" />
          <span>Family</span>
        </Link>
      </nav>

      <QuickAddSheet />

      <Modal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="More workspaces"
        description="Secondary Offdue destinations."
        variant="sheet"
      >
        <div className="quick-action-grid">
          {SECONDARY_MOBILE_NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="quick-action-tile"
              onClick={() => setMoreOpen(false)}
            >
              <span className="quick-action-icon">
                <Icon size={18} aria-hidden="true" />
              </span>
              <strong>{label}</strong>
            </Link>
          ))}
        </div>
      </Modal>

      <Modal
        open={pendingSignOutCount !== null}
        onClose={() => setPendingSignOutCount(null)}
        title="Pending entries have not synced yet"
        description="Signing out now will clear local cache and could discard unsynced entries."
        variant="dialog"
      >
        <div className="form-stack">
          <div className="alert alert-warn">
            {pendingSignOutCount} pending financial {pendingSignOutCount === 1 ? "entry has" : "entries have"} not yet been confirmed by Firestore. Reconnect first if you want those entries saved.
          </div>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setPendingSignOutCount(null)}>
              Stay signed in
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => void handleSignOutClick(true)}
            >
              Sign out &amp; clear cache
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

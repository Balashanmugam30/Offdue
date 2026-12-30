"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, MotionConfig, useReducedMotion } from "motion/react";
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { X } from "lucide-react";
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
import { OffdueIcon, type OffdueIconName } from "./icons/offdue-icons";
import { FloatingNavRail } from "./navigation/floating-nav-rail";
import { MobileFloatingDock } from "./navigation/mobile-floating-dock";
import { QuickAddSheet } from "./quick-add-sheet";
import { Modal } from "./ui/modal";

const SECONDARY_MOBILE_NAV: ReadonlyArray<{ href: string; label: string; icon: OffdueIconName }> = [
  { href: "/gold-vault", label: "Gold Vault", icon: "gold-vault" },
  { href: "/goals", label: "Goals", icon: "goals" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/forecast", label: "Forecast", icon: "forecast" },
  { href: "/reports", label: "Reports", icon: "reports" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function AppShell(props: {
  title: string;
  eyebrow?: string;
  requireAuth?: boolean;
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="app-shell">
          <div className="floating-rail floating-rail-expanded" aria-hidden="true" />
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
  const prefersReduced = useReducedMotion();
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

  const syncIconName: OffdueIconName =
    sync.state === "synced"
      ? "confirmed"
      : sync.state === "pending"
        ? "sync"
        : sync.state === "error"
          ? "rejected"
          : sync.state === "offline-cache"
            ? "offline"
            : "pending";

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
    if (status === "authorized") {
      return (
        <motion.div
          key={pathname}
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      );
    }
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
          <h2 className="section-title">Workspace setup in progress</h2>
          <p className="muted">
            Offdue is finishing secure cloud connection setup. Your private household records stay protected until setup is complete.
          </p>
          <div className="empty mt-12">
            <strong>Private data stays protected</strong>
            No financial records are displayed or stored until the family workspace is connected.
          </div>
          <div className="form-actions-left mt-16">
            <Link className="btn-primary" href="/signin">
              Open sign-in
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
          <div className="form-actions-left mt-16">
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
          <div className="form-actions-left mt-16">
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
        <div className="form-actions-left mt-16">
          <Link className="btn-primary" href="/signin">
            Continue to sign in
          </Link>
        </div>
      </section>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="app-shell" data-display-mode={displayMode}>
          <FloatingNavRail
            pathname={pathname}
            workspaceName={workspace?.name ?? "Shared household"}
            configMode={configMode}
            syncState={sync.state}
            syncLabel={syncLabel}
            theme={theme}
            onToggleTheme={toggleTheme}
          />

          <main className="main">
            <header className="top top-elevated">
              <div className="top-heading">
                <div className="eyebrow">{eyebrow}</div>
                <h1>{title}</h1>
              </div>
              <div className="actions">
                <span className="sync-chip" aria-live="polite">
                  <span className={`dot ${syncDotClass}`} />
                  <OffdueIcon name={syncIconName} size={15} animated={sync.state === "pending"} />
                  <span>{syncLabel}</span>
                </span>
                {status === "authorized" ? (
                  <motion.button
                    type="button"
                    className="btn-primary desktop-add-btn"
                    whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                    onClick={() => openQuickAdd()}
                  >
                    <OffdueIcon name="quick-add" size={16} />
                    <span>Add</span>
                  </motion.button>
                ) : null}
                <button
                  type="button"
                  className="icon-btn"
                  onClick={toggleMask}
                  aria-label={privacyMasked ? "Show amounts" : "Hide amounts"}
                  aria-pressed={privacyMasked}
                  title="Visual privacy mask (display only, not security)"
                >
                  <OffdueIcon name="privacy" size={18} active={privacyMasked} />
                </button>
                <button
                  type="button"
                  className="icon-btn mobile-more-trigger"
                  aria-label="Open more destinations"
                  onClick={() => setMoreOpen(true)}
                >
                  <OffdueIcon name="more" size={18} />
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
                  <AnimatePresence>
                    {menuOpen ? (
                      <motion.div
                        className="profile-menu"
                        role="menu"
                        initial={prefersReduced ? false : { opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      >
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
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </header>

            <AnimatePresence initial={false}>
              {toasts.length > 0 ? (
                <div className="toast-stack" aria-live="polite">
                  {toasts.map((t) => (
                    <motion.div
                      key={t.id}
                      layout
                      initial={prefersReduced ? false : { opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className={`toast toast-${t.tone}`}
                    >
                      <span>{t.message}</span>
                      <button
                        type="button"
                        className="toast-close"
                        aria-label="Dismiss notification"
                        onClick={() => dismissToast(t.id)}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              ) : null}
            </AnimatePresence>

            {renderMainBody()}
          </main>

          <MobileFloatingDock
            pathname={pathname}
            canAdd={status === "authorized"}
            onQuickAdd={() => openQuickAdd()}
          />

          <QuickAddSheet />

          <Modal
            open={moreOpen}
            onClose={() => setMoreOpen(false)}
            title="More workspaces"
            description="Secondary Offdue destinations."
            variant="sheet"
          >
            <div className="quick-action-grid">
              {SECONDARY_MOBILE_NAV.map(({ href, label, icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="quick-action-tile"
                  onClick={() => setMoreOpen(false)}
                >
                  <span className="quick-action-icon">
                    <OffdueIcon name={icon} size={20} active={pathname === href} />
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
      </LayoutGroup>
    </MotionConfig>
  );
}

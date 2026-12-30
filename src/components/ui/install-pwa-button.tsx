"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { StatusBadge } from "./status-badge";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * D7 — Android / desktop PWA install button exposing the browser's install prompt
 * when available, with clean manual Chrome fallback instructions otherwise.
 */
export function InstallPwaButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(display-mode: standalone)").matches) {
      queueMicrotask(() => setInstalled(true));
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      setDeferred(null);
    }
  };

  if (installed) {
    return (
      <div className="row-start">
        <StatusBadge label="Installed on this device" tone="positive" icon="confirmed" />
      </div>
    );
  }

  if (deferred) {
    return (
      <button type="button" className="btn-primary" onClick={() => void handleInstall()}>
        <Download size={16} aria-hidden="true" />
        <span>Install Offdue</span>
      </button>
    );
  }

  return (
    <div className="small-text muted">
      Open Chrome → open Offdue → tap menu (⋮) → <strong>Install app</strong> or{" "}
      <strong>Add to Home screen</strong>.
    </div>
  );
}

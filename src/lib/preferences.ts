"use client";

export type DisplayMode = "simple" | "detailed";
export type ThemeMode = "light" | "dark";

const THEME_KEY = "offdue-theme";
const DISPLAY_MODE_KEY = "offdue-display-mode";
const PRIVACY_MASK_KEY = "offdue-privacy-mask";
const PREF_EVENT = "offdue-pref-change";

function emitChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PREF_EVENT));
  }
}

export function subscribePreferences(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

export function getThemeSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function getServerThemeSnapshot(): ThemeMode {
  return "light";
}

export function setThemeMode(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Storage unavailable (private mode); runtime theme still applies.
  }
  emitChange();
}

export function getDisplayModeSnapshot(): DisplayMode {
  if (typeof window === "undefined") return "detailed";
  try {
    return localStorage.getItem(DISPLAY_MODE_KEY) === "simple" ? "simple" : "detailed";
  } catch {
    return "detailed";
  }
}

export function getServerDisplayModeSnapshot(): DisplayMode {
  return "detailed";
}

export function setDisplayMode(mode: DisplayMode): void {
  try {
    localStorage.setItem(DISPLAY_MODE_KEY, mode);
  } catch {
    // Ignore storage errors.
  }
  emitChange();
}

export function getPrivacyMaskSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(PRIVACY_MASK_KEY) === "1";
  } catch {
    return false;
  }
}

export function getServerPrivacyMaskSnapshot(): boolean {
  return false;
}

export function setPrivacyMask(hidden: boolean): void {
  try {
    localStorage.setItem(PRIVACY_MASK_KEY, hidden ? "1" : "0");
  } catch {
    // Ignore storage errors.
  }
  emitChange();
}

export function applyInitialTheme(): void {
  if (typeof document === "undefined") return;
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      document.documentElement.dataset.theme = saved;
    } else {
      document.documentElement.dataset.theme = "light";
    }
  } catch {
    document.documentElement.dataset.theme = "light";
  }
}

export const BRAND = {
  name: "offdue",
  displayName: "Offdue",
  tagline: "Family finance, simplified",
  version: "0.2.0-rc1",
  phaseLabel: "Master Prompt 01 — Functional Product",
  assets: {
    provisionalLogoSvg: "/icons/icon.svg",
    icon192Png: "/icons/icon-192.png",
    icon512Png: "/icons/icon-512.png",
    iconMaskablePng: "/icons/icon-maskable-512.png",
  },
} as const;

export const DEFAULT_WORKSPACE_ID =
  process.env.NEXT_PUBLIC_OFFDUE_WORKSPACE_ID?.trim() || "home";

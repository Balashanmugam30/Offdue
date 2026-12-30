export const BRAND = {
  name: "offdue",
  displayName: "Offdue",
  tagline: "Family finance, simplified",
  version: "1.0.0-rc1",
  phaseLabel: "Master Prompt 02 — Botanical Luminescence Release Candidate",
  assets: {
    provisionalLogoSvg: "/icons/icon.svg",
    markSvg: "/brand/offdue-mark.svg",
    markMonoSvg: "/brand/offdue-mark-mono.svg",
    markDarkSvg: "/brand/offdue-mark-dark.svg",
    wordmarkLightSvg: "/brand/offdue-wordmark-light.svg",
    wordmarkDarkSvg: "/brand/offdue-wordmark-dark.svg",
    icon192Png: "/icons/icon-192.png",
    icon512Png: "/icons/icon-512.png",
    iconMaskablePng: "/icons/icon-maskable-512.png",
  },
} as const;

export const DEFAULT_WORKSPACE_ID =
  process.env.NEXT_PUBLIC_OFFDUE_WORKSPACE_ID?.trim() || "home";

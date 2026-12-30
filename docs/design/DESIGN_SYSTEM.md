# Offdue Design System — Botanical Luminescence (Signature Edition)

Reference structure: Fernly Project Dashboard by Code and Chill (`https://21st.dev/@codeandchill/components/fernly-project-dashboard`), with interaction/hierarchy inspiration from Copilot Money, Revolut, Monarch Money, Motion Primitives Dock, NumberFlow, and Emil Kowalski motion principles. Zero third-party source or assets copied; original implementation.

## Three-Layer Token Architecture (`src/app/globals.css`)

### Layer 1 — Primitives (Signature Edition)
- Deep forest: `#102E23` (rail & floating mobile dock material `#0D261C`–`#133C2C`)
- Botanical: `#1D7347`
- Luminous mint: `#C9E8B0`
- Botanical mint: `#CDEEDB`
- Mist: `#E4EAE1`
- Porcelain surface (light): `#F8FAF4` / `#FDFDFC`
- Champagne gold (Gold Vault accents only): `#D8C28A` (ink `#775A23` / `#6E5618`, soft `#F5EEDB`)
- Graphite / primary ink (light): `#131A15`
- Secondary ink (light): `#4E5851` (WCAG AA >= 4.5:1 on both porcelain and muted)
- Light border: `#DDE2DE`
- Semantic warning: `#9A5D06` (soft `#FBF2E1`)
- Semantic danger: `#B02F2F` (soft `#FBEAEA`)
- Semantic info: `#1D5773` (soft `#E6F2F7`)

### Layer 2 — Semantic (Light default / Dark optional)
- Light: `--canvas: #E9EBE9`, `--surface: #FDFDFC`, `--ink: #131A15`, `--sub: #4E5851`, `--line: #DDE2DE`, `--green: #1D7347`, `--green-ink: #155936`, `--green-soft: #CDEEDB`
- Dark (`[data-theme="dark"]`): `--canvas: #0A0E0B`, `--surface: #151E18`, `--muted: #1E2821`, `--ink: #E7EEE9`, `--sub: #B4C0B7`, `--line: #27352C`, `--green: #69C892`, `--green-ink: #9AE0B7`, `--green-soft: #163726`
- Three-level lighting hierarchy:
  1. **Ambient canvas illumination**: subtle low-opacity botanical radial fields behind `.app-shell` and `.auth-stage`.
  2. **Surface material**: directional edge highlights, layered shadows, controlled gradients.
  3. **Signature illumination**: deep-forest hero cash card (`--forest-material`), floating rail/dock active pill, champagne-gold Gold Vault (`--gold-gradient`), and desktop pointer-responsive `SpotlightCard` (`S07`, static on touch).
- Solid `background-color` fallback (`#0D261C` on `.floating-rail`, `#15382A` on `.rail-theme-btn`) guarantees deterministic WCAG AA contrast over CSS gradients.

### Layer 3 — Scale & Ergonomics
- Font: Self-hosted `Plus Jakarta Sans` (`latin` 400, 500, 600, 700)
- Financial figures: `font-variant-numeric: tabular-nums`, Indian rupee grouping (`en-IN`), explicit `Unknown` / `Not available` labels (never fake ₹0).
- Radii: Floating Rail `24px`, Floating Dock `26px`, Panel `20px`, Card `16px`, Control `12px`, Inner `10px`.
- Touch targets: `min-height: 44px` on buttons, links, inputs, calendar cells (`48px` on floating mobile dock links, `56×56px` elevated Quick Add button).
- Reduced motion: `<MotionConfig reducedMotion="user">` + `@media (prefers-reduced-motion: reduce)` collapses transitions/animations.
- Focus rings: `3px solid var(--focus-ring)` with `2px` offset.
- Motion runtime: `motion` `15.0.3` (`motion/react`, spring physics + `layoutId` shared elements + `pathLength` SVG drawing). Easing curve: `cubic-bezier(0.22, 1, 0.36, 1)`.

## Navigation Shell
- **Desktop (`>720px`)**: Floating forest navigation rail (`src/components/navigation/floating-nav-rail.tsx`), collapsible `236px ↔ 76px` (`localStorage` persisted), grouped hierarchy with all 10 routes inside one `<nav aria-label="Main navigation">` landmark, `layoutId="rail-active-pill"` luminous mint active indicator, collapsed tooltips, live sync status, and theme toggle.
- **Mobile (`<=720px`)**: Floating frosted botanical bottom pill dock (`src/components/navigation/mobile-floating-dock.tsx`) with `Today · Money · [Elevated +] · Loans · Family`, `layoutId="dock-active-pill"`, safe-area spacing, and secondary routes in the accessible More sheet.

## Brand Assets & Custom Vector System (`public/icons/`, `public/brand/`, `src/components/icons/`)
- Sculpted original **`od` botanical monogram** (`src/components/brand/offdue-logo.tsx`, `S01` formation animation once per launch, `scripts/generate-pwa-icons.mjs` 2× supersampled anti-aliased PNG generator).
- Brand lockups: `offdue-mark.svg`, `offdue-mark-mono.svg`, `offdue-mark-dark.svg`, `offdue-wordmark-light.svg`, `offdue-wordmark-dark.svg`, plus `docs/design/BRAND_GUIDELINES.md`.
- Generated PNGs: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, plus `icon.svg`.
- **44 original custom animated 24×24 SVG icons** (`src/components/icons/offdue-icons.tsx`, `OFFDUE_ICON_REGISTRY`, `S05`: 12 navigation, 10 financial actions, 13 financial categories, 9 system states).
- **5 original champagne-gold jewellery illustrations** (`src/components/icons/jewellery-illustrations.tsx`: `chain`, `ring`, `earrings`, `bracelet`, `other`).
- **10 original botanical empty-state illustrations** (`src/components/icons/empty-illustrations.tsx`).
- Total: **59 original vector assets**, plus full **`S01`–`S24`** motion choreography documented in `docs/design/MOTION_INVENTORY.md`.

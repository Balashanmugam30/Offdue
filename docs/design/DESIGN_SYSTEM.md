# Offdue Design System — Botanical Luminescence

Reference structure: Fernly Project Dashboard by Code and Chill (`https://21st.dev/@codeandchill/components/fernly-project-dashboard`), with interaction/hierarchy inspiration from Copilot Money, Revolut, Monarch Money, and Emil Kowalski motion principles. Zero third-party source or assets copied; original implementation.

## Three-Layer Token Architecture (`src/app/globals.css`)

### Layer 1 — Primitives
- Primary forest: `#1D7347`
- Deep botanical: `#133D2B`
- Deep ambient forest: `#102C20`
- Soft mint: `#CDEEDB`
- Botanical illumination: `#A8D99A`
- Soft illuminated mint: `#BDE6AE`
- Soft botanical stone: `#DCE8DC`
- Champagne gold (Gold Vault accents only): `#D8C28A` (ink `#6E5618`, soft `#F5EEDB`)
- Botanical canvas (light): `#E9EBE9`
- Porcelain surface (light): `#FDFDFC`
- Muted surface (light): `#F2F4F2`
- Primary ink (light): `#131A15`
- Secondary text (light): `#4E5851` (tuned for WCAG AA >= 4.5:1 on both porcelain and muted)
- Light border: `#DDE2DE`
- Semantic warning: `#9A5D06` (soft `#FBF2E1`)
- Semantic danger: `#B02F2F` (soft `#FBEAEA`)
- Semantic info: `#1D5773` (soft `#E6F2F7`)

### Layer 2 — Semantic (Light default / Dark optional)
- Light: `--canvas: #E9EBE9`, `--surface: #FDFDFC`, `--ink: #131A15`, `--sub: #4E5851`, `--line: #DDE2DE`, `--green: #1D7347`, `--green-ink: #155936`, `--green-soft: #CDEEDB`
- Dark (`[data-theme="dark"]`): `--canvas: #0A0E0B`, `--surface: #151E18`, `--muted: #1E2821`, `--ink: #E7EEE9`, `--sub: #B4C0B7`, `--line: #27352C`, `--green: #69C892`, `--green-ink: #9AE0B7`, `--green-soft: #163726`
- Controlled ambient radial gradients on hero cash card (`--hero-gradient`) and Gold Vault cards (`--gold-gradient`). No WebGL, neon, rainbow, or purple AI gradients.

### Layer 3 — Scale & Ergonomics
- Font: Self-hosted `Plus Jakarta Sans` (400, 500, 600, 700)
- Financial figures: `font-variant-numeric: tabular-nums`, Indian rupee grouping (`en-IN`), explicit `Unknown` / `Not available` labels (never fake ₹0).
- Radii: Panel `20px`, Card `16px`, Control `12px`, Inner `10px`.
- Touch targets: `min-height: 44px` on buttons, links, inputs, calendar cells (`46–48px` on mobile bottom navigation).
- Reduced motion: `@media (prefers-reduced-motion: reduce)` collapses transitions/animations.
- Focus rings: `3px solid var(--focus-ring)` with `2px` offset.
- Easing curve: `cubic-bezier(0.22, 1, 0.36, 1)` (transitioning only color, border, background, opacity, transform).

## Brand Assets (`public/icons/` & `public/brand/`)
- Final original incomplete circular progress arc + ascending completion stroke + botanical illumination node (`BrandMark` component with M03 non-blocking draw animation, `scripts/generate-pwa-icons.mjs` 2× supersampled anti-aliased PNG generator).
- Brand lockups: `offdue-mark.svg`, `offdue-mark-mono.svg`, `offdue-mark-dark.svg`, `offdue-wordmark-light.svg`, `offdue-wordmark-dark.svg`, plus `docs/design/BRAND_GUIDELINES.md`.
- Generated PNGs: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, plus `icon.svg`.
- Original custom icon system (`src/components/icons/category-icons.tsx`): 22 uniform 24×24 SVG domain icons (`DomainIcon`).
- Original Gold Vault illustrations (`src/components/icons/jewellery-illustrations.tsx`): 5 champagne-gold dimensional jewellery SVGs (`chain`, `ring`, `earrings`, `bracelet`, `other`).
- Original empty/milestone illustrations (`src/components/icons/empty-illustrations.tsx`): 10 geometric botanical SVGs.
- Full lighting system: deep-forest hero material (`--forest-material`), ambient radial fields, desktop pointer-responsive `SpotlightCard` (M16, static on touch), and full `M01`–`M18` motion choreography documented in `docs/design/MOTION_INVENTORY.md`.

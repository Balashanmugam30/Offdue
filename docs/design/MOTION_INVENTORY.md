# Offdue Signature Motion Inventory (`S01`–`S24`)

Primary animation runtime: **`motion` `15.0.3`** (`motion/react` — React 19 compatible, wrapped globally in `<MotionConfig reducedMotion="user">`). Zero GSAP bloat, zero WebGL, interruptible spring physics, reduced-motion collapse.

| ID | Interaction | Technique / Package | Source files | Mobile behavior | Reduced-motion | Status |
| --- | --- | --- | --- | --- | --- | --- |
| S01 | Original SVG logo formation | `motion.path` `pathLength` + scale apex (~640ms, once per launch) | `src/components/brand/offdue-logo.tsx` | Runs once on `/signin` or shell launch; zero blocking | Instant static | **VERIFIED** |
| S02 | Desktop nav shared-element selection | `motion.span layoutId="rail-active-pill"` spring (`stiffness: 390, damping: 32`) | `src/components/navigation/floating-nav-rail.tsx` | Desktop/tablet rail | Instant snap | **VERIFIED** |
| S03 | Desktop rail expansion/collapse | `motion.aside` animated width (`236 ↔ 76px`) + persisted `localStorage` | `src/components/navigation/floating-nav-rail.tsx`, `globals.css` | Hidden `<=720px` | Instant resize | **VERIFIED** |
| S04 | Floating mobile dock selection | `motion.span layoutId="dock-active-pill"` spring + elevated `+` `whileTap` | `src/components/navigation/mobile-floating-dock.tsx` | Floating bottom pill dock (`bottom: max(12px, safe-area)`) | Instant snap | **VERIFIED** |
| S05 | Custom SVG icon state animation (44 icons) | `motion.path`, `motion.rect`, `motion.g` transforms & opacity on hover/selection/sync | `src/components/icons/offdue-icons.tsx` | Triggered on selection/tap; zero idle loops | Static outline/duotone | **VERIFIED** |
| S06 | Contextual workspace transition | `motion.div` keyed by `pathname` (`opacity` + `8px` y settle, stable shell) | `src/components/app-shell.tsx` | Fast 240ms settle | Instant swap | **VERIFIED** |
| S07 | Ambient lighting response | 3-level CSS radial illumination + desktop pointer `SpotlightCard` (`--mx`/`--my`) | `src/components/ui/spotlight-card.tsx`, `globals.css` | Static gradients on touch | Static | **VERIFIED** |
| S08 | Financial numeral transition | Vertical settle (`.money-roll-up` / `.money-roll-down`), exact `.sr-only` final string | `src/components/ui/money-value.tsx` | Disabled when pending/masked | Static | **VERIFIED** |
| S09 | Cash-flow chart reveal & selection | Interactive SVG bars & area curves with hover/focus readouts + SR tables | `src/components/ui/charts.tsx` | Touch-focusable labels | Instant | **VERIFIED** |
| S10 | Quick Add morphing bottom sheet | Accessible dialog (`Modal`) slide-up + grab handle + unsaved guard + static offline import | `src/components/quick-add-sheet.tsx`, `modal.tsx` | Full-width sheet + safe area | Instant open/close | **VERIFIED** |
| S11 | Transaction insertion & confirmation | `.row-enter` keyed by stable `eventId` (pending → confirmed updates in place) | `today-view.tsx`, `money-view.tsx` | Lightweight transform | Static | **VERIFIED** |
| S12 | Loan card-to-detail transition | Interactive card elevation into `/loans/[loanId]` preserving browser history | `loans-view.tsx`, `loan-detail-view.tsx` | Tap elevation | Instant | **VERIFIED** |
| S13 | Gold jewellery spotlight & detail | Champagne-gold `SpotlightCard` + 5 original dimensional jewellery SVGs | `gold-vault-view.tsx`, `jewellery-illustrations.tsx` | Static gold glow on touch | Static | **VERIFIED** |
| S14 | Repayment & savings progress | Animated `.progress-fill` width (420ms); unknown principal never fabricates % | `loans-view.tsx`, `goals-view.tsx`, `goal-detail-view.tsx` | GPU-friendly width | Instant | **VERIFIED** |
| S15 | Family contribution card expansion | Interactive profile cards + neutral contribution breakdown & link to member detail | `family-view.tsx` | Touch-friendly 1-col stack | Instant | **VERIFIED** |
| S16 | Calendar directional month transition | `.cal-slide-next` / `.cal-slide-prev` keyed by `monthKey` | `calendar-view.tsx` | Clipped grid, zero overflow | Instant swap | **VERIFIED** |
| S17 | Interactive Sankey flow | SVG ribbon highlighting on hover/focus + accessible SR table | `src/components/ui/charts.tsx` | Mobile-safe coordinates | Static opacity | **VERIFIED** |
| S18 | Forecast scenario transition | Instant deterministic curve recomputation (isolated from ledger) | `forecast-view.tsx`, `charts.tsx` | Responsive inputs | Static update | **VERIFIED** |
| S19 | Report accordion & drill-down | Smooth `.accordion-body` reveal drilling into ledger entries | `reports-view.tsx` | Large 48px triggers | Instant | **VERIFIED** |
| S20 | Theme transition | Guarded `document.startViewTransition()` 240ms crossfade + anti-flash script | `src/lib/preferences.ts`, `globals.css` | Instant fallback | Instant switch | **VERIFIED** |
| S21 | Meaningful completion animation | `CompletionMoment` SVG ring/check + optional single Android haptic pulse | `src/components/ui/completion-badge.tsx` | Verified completions only | Static banner | **VERIFIED** |
| S22 | Synchronization status feedback | State-driven `OffdueIcon` (`confirmed` / `sync` spin / `offline` / `rejected`) in rail & header | `app-shell.tsx`, `floating-nav-rail.tsx` | Rail hidden; header badge/dot | Static icon | **VERIFIED** |
| S23 | Skeleton-to-content transition | Fixed `min-height: 480px` skeleton (`CLS 0.001`) fading into authorized view | `app-shell.tsx`, `globals.css` | Smooth settle | Instant | **VERIFIED** |
| S24 | Contextual notification transition | `AnimatePresence` + `motion.div layout` live toasts + persistent rejected-write card | `app-shell.tsx`, `today-view.tsx` | Stacked full width | Instant | **VERIFIED** |

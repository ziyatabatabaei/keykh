---
name: tailwind-design-system
description: Source-verified Tailwind CSS v4 tokens, Light/Dark CSS variables, surface primitives, ThemePresetId palettes, and semantic status colors for KeyKhalie.
---

# Tailwind Design System — KeyKhalie

## Scope & Ownership
**Owns:** The verified CSS variables, Light/Dark palette tokens, surface/motion utility classes, `ThemePresetId` presets, semantic color roles, radii, and Tailwind v4 rules implemented in `src/index.css`, `src/lib/themes.ts`, `src/lib/categoryDecor.ts`, `src/lib/topicColors.ts`, and `src/lib/statusLabels.ts`.
**Does NOT own (cross-references):**
- UX process & flow architecture → `ui-ux-pro-max`
- Visual composition, photo craft, typography rhythm → `frontend-design`
- Copy & anti-cliché rules → `anti-slop-ui`
- Final QA/WCAG/reuse audit → `web-design-guidelines`

## When to use
Use when modifying `src/index.css`, adding or tuning color/elevation tokens, building reusable UI primitives, working on Light/Dark parity, or customizing category/tenant theme presets.

## Verified Global Tokens (`src/index.css`)

### Surfaces & Borders
| Role | Light Mode (`:root`) | Dark Mode (`html.dark` / `:root` var) |
|---|---|---|
| Page Canvas | `--kk-bg-light: #ebeff6` | `--kk-bg-dark: #060a13` |
| Primary Surface | `--kk-surface-light: #ffffff` | `--kk-surface-dark: #0f172a` |
| Muted Sub-Surface | `--kk-surface-muted-light: #f8fafc` | `--kk-surface-muted-dark: #162138` |
| Default Border | `--kk-border-light: rgba(15, 23, 42, 0.16)` | `--kk-border-dark: rgba(148, 163, 184, 0.28)` |
| Strong Border | `--kk-border-strong-light: rgba(15, 23, 42, 0.28)` | `--kk-border-strong-dark: rgba(148, 163, 184, 0.44)` |
| Body Text | `#0f172a` (`slate-900`) | `#f1f5f9` (`slate-100`) |

### Primary Brand Accent (`--color-teal-*` Scale)
- **Light Mode (Deep Teal):** `--color-teal-50: #f0fdfa`, `100: #ccfbf1`, `200: #99f6e4`, `300: #5eead4`, `400: #2dd4bf`, `500: #14b8a6`, **`600: #0d9488`**, **`700: #0f766e`**, **`800: #115e59`**, `900: #134e4a`, `950: #042f2e`.
- **Dark Mode (Cobalt Blue remapped onto `--color-teal-*`):** `--color-teal-50: #eff6ff`, `100: #dbeafe`, `200: #bfdbfe`, `300: #93c5fd`, **`400: #60a5fa`**, **`500: #3b82f6`**, **`600: #2563eb`**, `700: #1d4ed8`, `800: #1e40af`, `900: #1e3a8a`, `950: #172554`.
- **Elevation Shadows:** `--kk-shadow-soft`, `--kk-shadow-hover`, `--kk-shadow-elevated` (redefined under `html.dark` with crisp inner top highlight).

### Font Tokens (`@layer base`)
- `--font-sans: 'Vazirmatn', system-ui, -apple-system, sans-serif;`
- `--font-mono: 'Vazirmatn', ui-monospace, monospace;`
- Self-hosted weights `400`–`900` in `public/fonts/Vazirmatn-*.woff2`. Never add unhosted external font CDNs or `IBM Plex Mono`.

## Verified Category Theme Presets (`src/lib/themes.ts`)
| `ThemePresetId` | `swatchHex` | Primary Text Utility | Primary Bg Utility |
|---|---|---|---|
| `neutral` | `#0f766e` | `text-teal-700 dark:text-teal-400` | `bg-teal-700 dark:bg-teal-500` |
| `barber` | `#0f172a` | `text-slate-900 dark:text-slate-200` | `bg-slate-900 dark:bg-slate-100` |
| `beauty` | `#be185d` | `text-rose-700 dark:text-rose-300` | `bg-rose-700 dark:bg-rose-500` |
| `gamenet` | `#1d4ed8` | `text-blue-700 dark:text-blue-400` | `bg-blue-700 dark:bg-blue-500` |
| `mechanic` | `#334155` | `text-slate-700 dark:text-slate-300` | `bg-slate-800 dark:bg-teal-500` |
| `cafe` | `#047857` | `text-emerald-700 dark:text-emerald-400` | `bg-emerald-800 dark:bg-emerald-500` |

- For tenant-specific custom `#RRGGBB` accents and hero backgrounds, always reuse `resolveTenantAccentHex`, `getContrastRatio`, `getContrastTextForHex`, and `getSafeHeroPalette` from `src/lib/categoryDecor.ts` so WCAG contrast is computed dynamically.

## Semantic Status Colors (`src/lib/topicColors.ts` & `src/lib/statusLabels.ts`)
- **Emerald (`emerald`):** Confirmed / paid / success (`#059669`).
- **Amber (`amber`):** Ratings & stars (`#d97706`) and pending / pending-payment statuses in `statusLabels.ts`.
- **Rose (`rose`):** Cancelled / failed / errors / destructive actions (`#e11d48`).
- **Slate (`slate`):** Completed / not-required / neutral controls.
- *Observed code notes (do not assume unified without checking):* `src/lib/themes.ts` (`applyTheme`) and `deploy/nextjs-blueprint/app/layout.tsx` currently set dark `theme-color` meta to `#0a0f1a` (vs CSS `--kk-bg-dark: #060a13`); `CATEGORY_DECOR_MAP.gamenet.recommendedHex` is `#2563EB` (vs `#1d4ed8` in `CATEGORY_THEMES.gamenet.swatchHex`); `topicColors.ts` line 66 mentions `errors/destructive` while line 113 mentions `Errors, warnings & destructive actions`.

## Implementation & Reuse Rules
1. Keep `@custom-variant dark (&:where(.dark, .dark *));` immediately after `@import "tailwindcss";` in `src/index.css` (and carry the exact CSS token block into `app/globals.css` when migrating to Next.js).
2. Always use semantic tokens and Tailwind classes (`bg-teal-700 dark:bg-teal-500`, `text-slate-900 dark:text-slate-50`) instead of hardcoded hex strings in JSX.
3. Reuse existing CSS primitives from `src/index.css`: `.kk-surface`, `.kk-box-sub`, `.kk-card-interactive`, `.kk-surface-elevated`, `.kk-photo-card`, `.kk-tactile`, `.kk-reveal`, `.kk-scrollbar-none`, `.kk-accordion-body`, `.kk-btn-sweep`, `.kk-arrow-glide`, `.kk-tab-progress`, `.kk-dropdown-enter`.
4. Avoid scattered, duplicated, or unnecessary CSS files and ad-hoc inline `style` objects. A modular, scoped CSS file (e.g., CSS Module or focused feature stylesheet) is permitted when architecturally justified and it reuses global tokens from `src/index.css` instead of duplicating them. Inline `style` is reserved for genuinely dynamic runtime values (e.g., tenant `accentOverride` / `heroBgColor` computed via `getSafeHeroPalette`, or dynamic storefront `aspect`).
5. Consistent radii: `rounded-2xl` for major containers/cards/modals, `rounded-xl` for buttons/inputs/primary controls, `rounded-lg` for nested icon wells, chips, and compact thumbnails.
6. Verify every new preset or token keeps WCAG AA text contrast (`>= 4.5:1`) in both Light and Dark modes (delegate check to `web-design-guidelines`).
7. Keep theme persistence (`THEME_STORAGE_KEY`) guarded with `typeof document !== 'undefined'` / `try-catch` so `src/lib/themes.ts` stays safe under Node tests and Next.js SSR.

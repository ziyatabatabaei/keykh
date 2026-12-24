---
name: rtl-persian-webapp
description: Independent RTL layout, BiDi isolation, Persian/Jalali formatting utilities, mobile touch ergonomics, and PWA/app-readiness standards for KeyKhalie.
---

# RTL Persian & Web-App Readiness — KeyKhalie

## Scope & Ownership
**Owns:** Strict right-to-left (RTL) layout mechanics, BiDi isolation, Persian/Jalali data formatting helpers, mobile touch ergonomics, and PWA/future-app readiness.
**Does NOT own (cross-references):**
- Color tokens, Light/Dark variables, Tailwind presets → `tailwind-design-system`
- Visual composition, card hierarchy, photography → `frontend-design`
- Copy tone & anti-jargon rules → `anti-slop-ui`
- Final WCAG/overflow/reuse audit → `web-design-guidelines`

## When to use
Use on every user-facing view, form, table, date/time picker, modal, drawer, menu, and mobile/PWA control — across both the current React/Vite SPA and target Next.js App Router pages.

## RTL Layout Rules
1. **Document Root:** Keep `lang="fa" dir="rtl"` on `<html>` (configured in both `index.html` and `deploy/nextjs-blueprint/app/layout.tsx`).
2. **Right-Origin Alignment:** Align text, drawers, dropdown origins, underline/progress draws, and active indicators from the **right** (`text-right`, `right-0`, `origin-right`).
3. **Horizontal Dividers & Grids:** When using horizontal `divide-x` in RTL flex/grid strips, pair it with `divide-x-reverse` so dividers align cleanly between items.
4. **Directional Icons & Motion:** "Forward/next" arrows in Persian point **left** (`ArrowLeft`, hover glide `-translate-x-1` or `.kk-arrow-glide`); "back/previous" arrows point **right**.
5. **BiDi Isolation:** Explicitly apply `dir="ltr"` and `.font-mono-num` (uses self-hosted `Vazirmatn`, `tabular-nums`, `unicode-bidi: isolate`) on subdomains (`barber.keykhalie.ir`), paths (`/business/barber`), URLs, tracking codes, phone numbers, emails, slugs, and hex color codes so punctuation never flips.

## Persian & Jalali Formatting (Reuse Existing Helpers)
Always reuse helpers from `src/lib/booking.ts` instead of writing ad-hoc regexes or formatters:
- `toPersianDigits(input)` — convert numerals in counters, times, phone displays, and badges.
- `formatPersianPrice(amount)` — format Toman amounts with separators (returns `'رایگان'` when `amount <= 0`).
- `formatJalaliDate(isoDate)` — render ISO dates via `Intl.DateTimeFormat('fa-IR')` (short weekday, numeric day, long month).
- `getIranDayIndex(isoDate)` / `getUpcomingDates(days = 10)` — follow the Iran Saturday-first (`0`…`6`) week convention.
- For decimal ratings, display the Persian decimal mark (`٫`, e.g., `toPersianDigits(rating.toFixed(1).replace('.', '٫'))`).
- Keep button, tab, and nav labels crisp and short so they never wrap awkwardly on narrow mobile widths.

## Mobile, Touch & PWA / App Readiness
1. **Touch Targets:** Keep mobile interactive controls at `40–44px` minimum height (e.g., `min-h-[42px]` on primary actions; sticky `MobileBottomTabBar` buttons stay comfortably tappable with `min-h-[50px]`–`min-h-[52px]`).
2. **iOS Input Safety:** Retain the `@media (max-width: 767px)` `font-size: 16px` rule in `src/index.css` for text inputs, selects, and textareas to prevent auto-zoom on focus.
3. **Safe Spacing & Drawers:** Use responsive horizontal padding (`px-4 sm:px-6 lg:px-8`), `viewport-fit=cover`, bottom clearance above the sticky mobile tab bar, and bounded drawer widths (`w-[min(86vw,340px)]`).
4. **No Hover-Only Critical Info:** Every hover reveal must have an accessible tap state on touch devices (e.g., `@media (hover: none)` shows full-color `.kk-photo-card` imagery automatically).
5. **PWA & Future App Decoupling:** Keep UI layout decoupled from business logic and persistence (`src/lib/apiClient.ts`), and stay compatible with `src/hooks/useOnlineStatus.ts`, `src/hooks/usePWAInstall.ts`, `src/lib/tenantPwa.ts`, and `src/lib/offlineCache.ts` so views work reliably as an installable PWA in both Vite and Next.js.

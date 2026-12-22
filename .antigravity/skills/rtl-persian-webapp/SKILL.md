---
name: rtl-persian-webapp
description: Strict RTL layout, Persian typography, Jalali dates, Persian digits, and responsive mobile-first PWA/app-readiness standards for KeyKhalie.
---

# RTL Persian & Web-App Readiness — KeyKhalie

## When to use
Use on every user-facing component, form, table, date/time selector, modal, drawer, and navigation element.

## RTL Rules
1. Document root must stay `lang="fa" dir="rtl"`.
2. Align text, drawers, dropdown origins, and progress cues from the **right** (`right-0`, `origin-right`, `text-right`).
3. Use `dir="ltr"` / `.font-mono-num` explicitly for subdomains (`barber.keykhalie.ir`), tracking codes, phone numbers, and Latin slugs so punctuation never flips.
4. Directional arrows pointing "forward/next" in Persian point **left** (`ArrowLeft`, `-translate-x-1` on hover).

## Persian Formatting
- Convert display digits, counters, prices, and Jalali dates with `toPersianDigits` / `formatPersianPrice` from `src/lib/booking.ts`.
- Keep Persian button labels short, natural, and crisp so they fit cleanly on mobile viewports.

## Web-App / Future Native App Rules
1. Minimum touch target height of `40–44px` on mobile controls.
2. Safe padding (`px-4 sm:px-6 lg:px-8`) and drawer widths (`w-[min(86vw,340px)]`).
3. Avoid hover-only critical information (always provide accessible tap states on touch devices; e.g., show vivid color imagery on `@media (hover: none)`).
4. Keep state & business logic decoupled from DOM layout so views can later be wrapped as a PWA or mobile app cleanly.

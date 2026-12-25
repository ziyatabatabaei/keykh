## Handoff Summary
- **Goal completed (Phase 15 Final — Stationary 4-Step Mobile Booking Stepper & Hero Instagram Pill)**:
  - **Mobile Booking Stepper (`MobileBookingLab.tsx`, `TenantProfileView.tsx`)**: Finalized Model 1 (`service` → `space` → `date` → `time`) with manual Next/Prev control (no auto-advance), fixed-height scrollable body (`h-[390px]`) preventing layout jump, separate modern Date (`روزهای نزدیک` / `تقویم ماهانه`) and Time steps, no duplicate specialist dropdown in mobile Date/Time, collapsible optional note/promo, and pinned final CTA/payment/confirmation inside the same card via `createPortal`.
  - **Mobile Hero Instagram & Copy (`TenantProfileView.tsx`, `Vertical2DSelector.tsx`)**: Always-visible `@handle` Instagram pill with collapsible extra info; replaced «چیدمان» with category-aware labels.
- **Previous milestone (Phase 14)**: Compact mobile tenant hero, graphic `PlansView` with `QuotaRing` & shimmer banner, `AboutView` accordion/split features showcase, and seamless infinite `SmoothAutoScroller` (`۱×`/`۲×`/`۳×`).
- **Verification**: Passed `npm test` (53/53), `compile_applet`, and `lint_applet` (`tsc --noEmit`).


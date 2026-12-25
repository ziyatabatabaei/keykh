## Handoff Summary
- **Goal completed (Phase 16 — Dynamic Quick-Book Bar, Strict Stepper Checkmarks & Compact Mobile Directory)**:
  - **Quick-book bar & floating support spacing (`TenantProfileView.tsx`, `App.tsx`, `FloatingQuickAction.tsx`)**: Added `IntersectionObserver` watching `#kk-mobile-booking-lab`; sticky mobile quick-book bar appears only when the booking stepper is out of view, and `FloatingQuickAction` shifts dynamically (`9.85rem` vs `5.65rem`) with zero awkward gap.
  - **Stepper checkmark fix (`MobileBookingLab.tsx`)**: Fixed premature green checkmark on future steps (`isCompleted = idx < currentIdx`).
  - **Compact mobile directory (`BusinessesDirectoryView.tsx`)**: Added collapsible `"فیلترها"` drawer with `activeExtraFilterCount` badge, horizontal category chips, and dense 2-column mobile business cards (`grid-cols-2 md:grid-cols-2 lg:grid-cols-3`).
- **Previous milestone (Phase 15)**: Stationary 4-step mobile booking stepper (`h-[416px]`, scroll indicators, manual Next/Prev, separate Date/Time steps, portal payment/confirmation) and persistent hero Instagram pill.
- **Verification**: Passed `npm test` (54/54), `compile_applet`, and `lint_applet` (`tsc --noEmit`).

---
name: e2e-booking-qa
description: End-to-end browser QA checklist and test patterns for KeyKhalie booking flows, reschedule, role panels, RTL mobile responsiveness, and Light/Dark theme parity.
---

# E2E Booking QA — KeyKhalie

## When to use
Use before major releases, UI refactors, or server deployment to verify full user journeys in a real browser alongside `tests/core.test.ts`.

## Core Journeys to Verify
1. **Public Discovery & SEO**:
   - Home page loads in RTL (`dir="rtl"`), Light & Dark themes switch cleanly with readable contrast, and directory filters (category, city, nearby) work without console errors.
2. **Customer Booking & Reschedule Flow**:
   - Select business -> pick service -> pick resource (`BookingResource`) -> pick available time slot -> confirm booking -> receive tracking code (`KK-*`).
   - Verify booked slot disappears/respects `capacity`, `bufferMinutes`, `breakStart`/`breakEnd`, and `holidayDates`.
   - In Customer Panel: reschedule appointment to another free slot, cancel, or submit a review on a completed booking.
3. **Manager & Admin Panels**:
   - Manager creates/edits a service, resource, working hours, or custom communication channel; changes reflect immediately on Tenant Profile.
   - Admin toggles `globallyEnabled` or `featureOverrides` / `limitOverrides` and edits landing content/menus; changes reflect in UI.
4. **Mobile & Error Resilience**:
   - Test at `375px` mobile width (bottom tab bar, no horizontal overflow, touch targets >= 40px) and `1280px` desktop width.
   - Confirm zero uncaught runtime errors, zero broken images, and clean fallback when offline.

## Handoff Summary
- **Goal completed (`T-03` — ErrorBoundary Localization & Clean Maps Resilience)**:
  - **`src/lib/logger.ts` + `src/lib/mapsResilience.ts`**: Added central structured client logger (`logAppError`, `getRecentAppLogs`) and non-invasive Google Maps auth/quota detection (`registerGoogleMapsResilienceHandlers`, `reportGoogleMapsError`) without monkey-patching `console.error`.
  - **`src/main.tsx` + `src/components/ErrorBoundary.tsx`**: Removed global `console.error` override; upgraded `ErrorBoundary` with `fullscreen`/`inline` variants, central logger recording, custom `onRetry`, and `retryCount`-keyed child remounting.
  - **`src/pages/HomeView.tsx`, `src/App.tsx`, `src/components/NearbyMapSection.tsx`, `src/components/LocationSearchModal.tsx`, `src/components/BusinessStreetShowcase.tsx`**: Wrapped route view slot, `NearbyMapSection`, and `StreetPedestrian3D` in non-nested `inline` boundaries; added `<APIProvider onError>` handling and local map retry button (`تلاش مجدد نقشه`).
  - **`tests/core.test.ts`**: Added real React 19 DOM tests for `ErrorBoundary` sibling isolation + remount retry and Google Maps resilience + `NearbyMapSection` retry without new npm deps.
- **Next ready sub-phase**: `T-04` (Safe URL Routing, Dynamic Canonical, SEO Headless Parity & Fallback View — requires awaiting user approval).
- **Verification**: `npm test` (65/65 pass), `tsc --noEmit` (pass), `vite build` (pass).

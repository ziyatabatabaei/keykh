## Handoff Summary
- **Goal completed**: Fixed mobile category bar truncation, replaced native AM/PM time pickers with RTL 24h Persian dropdowns, upgraded cafe manager per-zone table generator, and rendered separated indoor/outdoor 2D floor plans simultaneously.
- **Key updates**:
  - **Mobile Category Bar (`PWAInstallButton.tsx`, `TenantProfileView.tsx`)**: Added `compactLabelText="نصب اپ"` and removed `truncate` on the category label so full category names render cleanly above cover images on mobile.
  - **24-Hour Time Pickers (`Time24Select.tsx`, `ManagerPanelView.tsx`)**: Replaced native `<input type="time">` with clean 24-hour Persian dropdowns (`۰۹:۰۰`–`۲۲:۰۰`, optional empty for breaks) in aligned RTL rows across weekly working hours and `dateOverrides`.
  - **Cafe Zone Generator (`ManagerPanelView.tsx`, `App.tsx`)**: Independent indoor/outdoor toggles with per-zone table count + default seat count generator (`onReplaceZoneTables`) and inline per-table seat capacity editor.
  - **Separated 2D Floor Plan (`CafeFloorPlanPicker.tsx`)**: Displays both enabled indoor (`سالن داخلی`) and outdoor (`تراس / حیاط`) zones simultaneously in distinct architectural panels with 4-sided proportional chair layouts; inline on desktop, popup modal on mobile.
  - **WordPress Parity & Tests (`class-kk-rest-api.php`, `class-kk-wp-sync.php`, `tests/core.test.ts`)**: Persisted optional `zone`, `seats`, `tableCode` via `kk_resource_seating_meta` option (zero DDL change) and updated tests.
- **Exact next step**: Run `npm test`, `compile_applet`, and `lint_applet`.

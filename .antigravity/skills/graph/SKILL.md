---
name: graph
description: Module dependency, data-flow, and Feature Catalog impact mapping for KeyKhalie before making cross-cutting edits.
---

# Dependency Graph — KeyKhalie

## When to use
Use before changing shared types, Feature Catalog keys, Plan limits, repository methods, or migrating a local section to WordPress REST endpoints.

## Canonical Impact Map
```text
src/types/contracts.ts
  ├── src/data/seed.ts
  ├── src/lib/repository.ts   (swap target: kk.keykhalie.ir/wp-json/kk/v1/*)
  ├── src/lib/access.ts       (Feature Catalog + Plan Limits + Global Toggle)
  ├── src/lib/booking.ts      (Slots + Overlap + Jalali/Persian helpers)
  └── src/lib/themes.ts       (Category theme presets + Light/Dark mode)
        │
        ▼
src/App.tsx (State orchestration & handlers)
  ├── src/pages/HomeView.tsx
  ├── src/pages/TenantProfileView.tsx
  ├── src/pages/PlansView.tsx
  ├── src/pages/CustomerPanelView.tsx
  ├── src/pages/ManagerPanelView.tsx
  └── src/pages/AdminPanelView.tsx
```

## Procedure
1. Identify the node being edited (UI view, domain helper, or contract type).
2. List every downstream consumer in the graph above.
3. Verify multi-tenant isolation (`tenantId` scoping) and Feature Catalog gating still hold on every affected view.
4. Update docs (`docs/API_SPEC.md` or `docs/DB_SCHEMA.md`) when a contract shape changes.

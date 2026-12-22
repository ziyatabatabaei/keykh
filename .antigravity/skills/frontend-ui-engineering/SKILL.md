---
name: frontend-ui-engineering
description: Modular React component structure, clean state flow, reusable primitives, and contract-driven engineering for KeyKhalie.
---

# Frontend UI Engineering — KeyKhalie

## When to use
Use when building new features, splitting large views, adding tabs/panels, or refactoring UI modules.

## Standards
1. **Strict TypeScript Contracts**:
   - Define and reuse domain models from `src/types/contracts.ts`. Never use `any`.
   - Separate data adapters (`src/lib/repository.ts`), business rules (`src/lib/access.ts`, `src/lib/booking.ts`), and pure visual components (`src/components/`, `src/pages/`).
2. **Modular Feature Design**:
   - Every navigation menu, plan, category, feature key, and tenant section must be data-driven rather than hardcoded in JSX so it maps 1-to-1 to the future WordPress admin dashboard.
   - Keep components focused and single-responsibility; extract repeating cards, tables, and form sections into clean helpers when reused.
3. **Predictable State**:
   - Guard user mutations through centralized handlers (`App.tsx` / repository adapter) with explicit feature/quota checks (`getPlanUsage`, `hasFeature`).
   - Always handle empty states, validation errors, and rollback cleanly without breaking existing records.
4. **Zero Dead Code**:
   - Remove unused props, refs, CSS custom properties, and imports immediately when dropping or refactoring a feature.

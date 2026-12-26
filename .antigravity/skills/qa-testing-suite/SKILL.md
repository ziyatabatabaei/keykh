---
name: qa-testing-suite
description: Pre-delivery verification workflow covering TypeScript checks, unit tests, production build, and responsive/accessibility QA for KeyKhalie.
---

# QA & Testing Suite — KeyKhalie

## Scope & Ownership
**Owns:** Automated unit & behavioral tests (`tests/core.test.ts`), static type checks (`tsc --noEmit`), production builds (`vite build`), and honest verification reporting.
**Pairs with:** `e2e-booking-qa` (browser user-journey verification — unit checks never replace real browser QA).

## When to use
Run proportionally before finishing code/contract changes—never mark a task done without reporting exact checks run and honest sandbox limits.

## Required Verification Steps
1. **Behavioral & Logic Tests**: Run `npm test` (`tsx --test tests/core.test.ts`). Prefer behavioral assertions on real logic (PBKDF2 hashing, CSPRNG tokens, slot overlap/quota rules, access control, routing, API serialization) over brittle `fs.readFileSync` substring checks.
2. **Static Type Check**: Run `npm run lint` (`tsc --noEmit`) with zero errors.
3. **Production Build**: Run `npm run build` cleanly when verifying application code changes.
4. **Honest Reporting**: Clearly distinguish automated Vite checks from unexecuted VPS/WordPress/PHP runtime behavior.

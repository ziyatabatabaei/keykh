---
name: qa-testing-suite
description: Pre-delivery verification workflow covering TypeScript checks, unit tests, production build, and responsive/accessibility QA for KeyKhalie.
---

# QA & Testing Suite — KeyKhalie

## When to use
Run before shipping or handing off any code change—never mark a task done without passing automated checks.

## Required Verification Steps
1. **Unit Tests**: Run `npm test` (`tsx --test tests/core.test.ts`) verifying:
   - PBKDF2 password hashing, unique salt, valid match, wrong password rejection.
   - CSPRNG tracking code format.
   - Slot generation, overlap prevention, Iran week mapping, and Persian formatting.
   - Plan feature flags, global kill switch, and quota limits.
2. **Static Type Check**: Run `npm run lint` (`tsc --noEmit`) with zero errors.
3. **Production Build**: Run `npm run build` cleanly with zero fatal bundling errors.
4. **Responsive & Functional Spot Check**: Verify mobile (`390px`), tablet (`768px`), and desktop (`1280px`), both Light and Dark themes, keyboard `Escape` / `Enter` flows, and empty/error states.

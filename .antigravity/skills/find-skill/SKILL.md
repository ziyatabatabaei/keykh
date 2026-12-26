---
name: find-skill
description: Locate, select, and enforce strict non-overlapping skill routing (max 2-3 skills per task) across all 30 KeyKhalie skills.
---

# Skill Finder & Router — KeyKhalie

## When to use
Use at the start of any new task or context switch before reading large files or editing code. Always respect `AGENTS.md` (Single Source of Truth).

## Routing Rules (Prevent Token Bloat & Overlap)
1. **Budget Cap:** Load **only 2–3 strictly relevant skills** per task. Never load an entire group of similar UI or tool skills at once.
2. **Never Overlap Sibling Domains:** Follow the Decision Matrix below — each sub-domain has ONE clear owner.
3. **External-Only Skills:** Treat `coderabbit-*` as `[External CLI/GitHub PR Tooling Only]` — skip during local AI Studio sandbox development.

## Non-Overlapping Decision Matrix

| Task Domain | Primary Owner (Load This) | Do NOT Duplicate With (Load Only If Needed) |
|---|---|---|
| New page / complex UX architecture | `ui-ux-pro-max` | Delegates tokens/copy/RTL instead of repeating them |
| Layout, box hierarchy (`.kk-surface`), `Vazirmatn`, photo crop | `frontend-design` | `tailwind-design-system` (only for colors/vars/ThemePresetId) |
| Natural Persian copywriting & non-cliché layout | `anti-slop-ui` | — |
| RTL alignment, BiDi numbers, Jalali dates, mobile tap/PWA | `rtl-persian-webapp` | — |
| Pre-delivery UI/WCAG/overflow/reuse checklist | `web-design-guidelines` | Runs at review time only |
| ScrollTrigger & landing timelines | `gsap-motion` | Never mix with `motion-react` on the same element |
| React state transitions (`AnimatePresence`, wizards, modals) | `motion-react` | Replaces separate Framer/Motion docs via `motion/react` |
| Tactile timing & Opt-In Web Audio UI SFX | `micro-interactions-design` | `motion-accessibility-performance` (global `reduced-motion`/FPS) |
| Three.js / WebGL scenes & VRAM fallback | `webgl-threejs-motion` | — |
| React modularity, contracts & sandbox separation (Vite) | `frontend-ui-engineering` | `react-next-best-practices` (SSR `window`/`localStorage` guards) |
| Full Next.js App Router + BFF migration | `nextjs-full-migration` | Load ONLY during migration or `deploy/nextjs-blueprint/` work |
| App/API security, XSS, IDOR, RBAC, Upload validation | `owasp-web-security` | `cryptographic-failures` (passwords, hashing, CSPRNG, cookies) |
| Unit tests (`tests/core.test.ts`), `tsc`, build checks | `qa-testing-suite` | `e2e-booking-qa` (browser E2E user journeys) |
| Meta tags, headings `H1→H2→H3`, `alt`, `sitemap`, `JSON-LD` | `seo` | `core-web-vitals-performance` (`LCP`/`INP`/`CLS`/bundle weight) |

## Complete Project Skill Index (30 Skills)

### Workflow, Meta & External PR Tools
- `find-skill`: Discover and enforce non-overlapping skill selection (max 2–3 skills).
- `handoff`: Compact state transfer (`<= 25 lines`) between sessions.
- `graph`: Dependency & impact analysis across contracts, RBAC, and views.
- `git`: Branching, commits, secret checks, release tags.
- `coderabbit-review`: *[External CLI / GitHub PR]* Local/PR CodeRabbit review workflow.
- `coderabbit-autofix`: *[External CLI / GitHub PR]* Apply fixes from existing CodeRabbit findings.
- `coderabbit-secure`: *[External MCP]* Deep Scan security backlog & secrets triage.

### UI / UX, Anti-Slop, Tokens & Persian RTL
- `ui-ux-pro-max`: 4-step UX architecture workflow for new flows/pages.
- `frontend-design`: Visual direction, box hierarchy, typography, photographic framing.
- `tailwind-design-system`: Tailwind v4 tokens, Light/Dark variables, category presets.
- `anti-slop-ui`: Anti-cliché visual originality & natural Iranian Persian microcopy.
- `rtl-persian-webapp`: Strict RTL alignment, BiDi isolation, Jalali helpers, mobile touch.
- `web-design-guidelines`: Pre-delivery UI/UX, WCAG AA contrast, overflow & reuse audit.

### Motion, 3D & Opt-In Audio SFX
- `gsap-motion`: ScrollTrigger & timeline choreography with scoped cleanup.
- `motion-react`: Unified `motion/react` + `LazyMotion` state transitions (`AnimatePresence`).
- `micro-interactions-design`: Tactile interaction timing & Opt-In Web Audio UI SFX.
- `webgl-threejs-motion`: Three.js GPU lifecycle, `webglcontextlost` & low-end mobile fallback.
- `motion-accessibility-performance`: `prefers-reduced-motion`, GPU-only compositing & zero reflow rules.

### Security, Testing, SEO & Performance
- `owasp-web-security`: OWASP Top 10, input/URL/MIME validation, RBAC, IDOR prevention.
- `cryptographic-failures`: PBKDF2 / Argon2id password hashing, CSPRNG tokens & `HttpOnly` cookies.
- `qa-testing-suite`: Automated unit/behavioral tests, `tsc --noEmit`, build & honest sandbox checks.
- `e2e-booking-qa`: Browser E2E journeys for booking, reschedule, panels, and mobile RTL.
- `seo`: Semantic headings, OpenGraph/Twitter cards, alt text, sitemap/robots, Schema.org JSON-LD.
- `core-web-vitals-performance`: LCP, INP, CLS optimization, lazy media & bundle discipline.

### Architecture, Backend & Deployment
- `frontend-ui-engineering`: Modular React architecture, typed contracts & sandbox boundary hygiene.
- `react-next-best-practices`: SSR-safe React hooks (`window`/`localStorage` guards) & Next.js readiness.
- `nextjs-full-migration`: Migration from Vite SPA views to `deploy/nextjs-blueprint/` App Router + BFF.
- `headless-wordpress-api`: `kk/v1` API contracts & WordPress CPT/SQL sync parity.
- `iranian-payment-sms-gateway`: Server-verified Zarinpal/Zibal payments & SMS OTP rules.
- `vps-deploy-and-sync`: Ubuntu VPS bootstrap, Nginx wildcard SSL, PM2 Node/Next.js & WP sync.

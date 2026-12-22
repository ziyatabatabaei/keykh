---
name: find-skill
description: Locate, select, and route the right project skill before starting a task to maintain consistency and minimize token usage.
---

# Skill Finder & Router — KeyKhalie

## When to use
Use at the start of any new task or context switch before reading large files or editing code. Always respect `.antigravity/RULES.md`.

## Procedure
1. Classify the task goal (anti-slop UI/copy, security/OWASP, cryptography, QA testing, SEO, Core Web Vitals, design tokens, RTL/mobile UX, component engineering, Next.js migration, GSAP motion, WordPress API contract, git/release, impact analysis, or session handoff).
2. Scan `.antigravity/skills/*/SKILL.md` descriptions.
3. Load **only** genuinely relevant skills (skip unrelated skills to save tokens).
4. Always run `qa-testing-suite` checks (`npm test`, `npm run lint`, `npm run build`) before finishing code changes.

## Current Project Skill Index (26 Skills)

### Workflow & Meta
- `git`: Branching, commits, secret checks, release tags.
- `graph`: Dependency & impact checks across contracts, access control, and views.
- `handoff`: Compact state transfer between sessions and agents.
- `find-skill`: Discover and load only relevant skills per task.
- `coderabbit-review`: AI code review of uncommitted/branch changes via CodeRabbit CLI.
- `coderabbit-autofix`: Batch-apply CodeRabbit PR/review fixes cleanly.

### UI / UX, Anti-Slop & Design
- `ui-ux-pro-max`: 4-step UI/UX design intelligence & Design System-first workflow.
- `anti-slop-ui`: Human-crafted design & natural Persian copy without AI clichés.
- `frontend-design`: Visual direction, typography, color hierarchy, and clean layouts.
- `tailwind-design-system`: Tailwind v4 semantic tokens, Light/Dark parity, category themes.
- `web-design-guidelines`: Pre-delivery UX, responsive, contrast, and WCAG audit.
- `rtl-persian-webapp`: Strict RTL Persian formatting, Jalali dates, and mobile/PWA readiness.

### Security, Testing, SEO & Speed
- `owasp-web-security`: OWASP Top 10 input validation, XSS, RBAC, and secrets hygiene.
- `cryptographic-failures`: Salted PBKDF2 / Argon2id password hashing & CSPRNG tokens.
- `coderabbit-secure`: Security audit and vulnerability scanning via CodeRabbit.
- `qa-testing-suite`: Unit tests, type checks, production build, and responsive QA.
- `e2e-booking-qa`: End-to-end browser QA for booking, reschedule, panels, and mobile RTL.
- `seo`: Semantic headings, OpenGraph/Twitter cards, alt text, Schema.org JSON-LD.
- `core-web-vitals-performance`: LCP, INP, CLS optimization, lazy media, GPU motion.

### Development, Architecture & Deploy
- `frontend-ui-engineering`: Modular React architecture, typed contracts, clean state.
- `react-next-best-practices`: React performance and Next.js App Router migration readiness.
- `nextjs-full-migration`: Full migration from Vite SPA pages to Next.js App Router + BFF.
- `gsap-motion`: GPU-only GSAP motion rules, cleanup safety, category motion presets.
- `headless-wordpress-api`: Modular data/API contracts for WordPress (`kk.keykhalie.ir`).
- `iranian-payment-sms-gateway`: Secure Zarinpal/Zibal verification & SMS OTP rules.
- `vps-deploy-and-sync`: Ubuntu VPS bootstrap, Nginx wildcard SSL, PM2, and WordPress sync.

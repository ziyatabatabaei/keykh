# KeyKhalie — Project Instructions for Coding Agents

Always read `.antigravity/HANDOFF.md` and this file (`AGENTS.md`) **before** editing code. Avoid scanning the full repository when `.antigravity/HANDOFF.md` already maps the target module.

## Mandatory Project Rules & Levels (MUST / SHOULD / RECOMMENDED)

1. **Human-Centered Minimalist Design (`ui-ux-pro-max` + `anti-slop-ui` + `frontend-design`)**:
   - **[MUST] Cohesive Palette**: Maintain Light (`#EBEFF6`/`#FFFFFF` + Deep Teal `#0F766E`) and Dark (`#060A13`/`#0F172A` + Cobalt Blue `#3B82F6`). Semantic colors are restricted to Red/Rose (errors), Green/Emerald (success), and Gold/Amber (ratings). Adding a new semantic color for genuine design needs is permitted with proper justification.
   - **[MUST] No Unnecessary Nested Boxes**: Creating redundant visual nesting layers, nested card containers, or box-in-box wrappers without structural purpose is strictly prohibited. However, using normal UI elements, form fields, and interactive components inside a valid container (`.kk-surface`) is fully permitted. Frame each logical section in **at most ONE** distinct outer container and separate sibling elements with whitespace and hairline dividers (`divide-y` / `border-l` / `border-b`) instead of repeating bordered boxes. Use the `.kk-box-sub` class strictly for isolated interactive controls and only in cases where it is genuinely necessary.
   - **[MUST] Contrast & Geometry**: Enforce WCAG AA contrast (≥ 4.5:1) with crisp Light (`rgba(15,23,42,0.16)`) and Dark (`rgba(148,163,184,0.28)`) borders, single-level shadows, and square (`1:1`) street storefront cards. Component-specific layout details **[SHOULD]** adapt to approved design specs while upholding these absolute laws.

2. **Security First (`owasp-web-security`)**:
   - **[MUST]**: Follow OWASP Top 10, strict input/URL/MIME validation, RBAC/ownership checks, and zero hardcoded secrets.
   - **[MUST]**: Prevent unsafe rendering; raw `innerHTML` or `dangerouslySetInnerHTML` is prohibited unless accompanied by valid, robust sanitization.

3. **Cryptography & Authentication (`cryptographic-failures`)**:
   - **[MUST]**: Never store plain-text passwords.
   - **[MUST - Browser MVP]**: Use salted Web Crypto `PBKDF2-SHA256` (`src/lib/crypto.ts`) and CSPRNG tokens for local/preview state.
   - **[MUST - Production Backend]**: Use `Argon2id`/`bcrypt` + HTTPS + `HttpOnly; Secure` cookies.

4. **Proportional Verification & Honest Testing (`qa-testing-suite`)**:
   - **[MUST]**: Run verifications and tests proportional to the scope of change (unit tests, TypeScript check `tsc --noEmit`, lint, build). For major changes, run full checks and update `tests/core.test.ts`.
   - **[MUST]**: Never report un-run, skipped, or failing tests as successful. If test execution is not possible, report it transparently.
   - **[SHOULD]**: Keep the codebase free of console errors or dead props. Never report experimental features as Production-ready.

5. **Best-in-Class SEO & Accessibility Everywhere (Permanent Architecture Law)**:
   - **[MUST]**: Enforce technical and structural SEO site-wide based on page context:
     - Public and indexable pages must follow full SEO requirements appropriate to the page type (including unique `<title>` and appropriate `<meta name="description">`).
     - Private pages, management panels, and non-indexable pages must have appropriate `noindex` gating (`robots: 'noindex, nofollow'`).
     - OpenGraph, Twitter Cards, and `<link rel="canonical">` must be applied according to the nature and purpose of each page.
     - `robots.txt` and `sitemap.xml` must correctly reflect indexable public routes.
   - **[SHOULD]**: Target title length of 30–60 characters and meta description length of 120–160 characters.
   - **[MUST]**: Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) with a logical, semantic heading hierarchy per view.
   - **[MUST]**: All buttons, links, controls, and interactive elements must have a discernible, accessible name. Using `aria-label` is mandatory *only* when visible text or other standard HTML methods do not provide a proper accessible name; avoid redundant or unnecessary `aria-label` usage. Provide descriptive Persian `alt` text on meaningful images (`alt=""` + `aria-hidden="true"` strictly for decorative art) with `eager` hero loading and `lazy` below-fold images.
   - **[SHOULD / Conditional] Schema.org JSON-LD**: Use Schema.org strictly proportional to the page type and its actual valid data (e.g., `AggregateRating` must never use fake data or be generated without real reviews). No page is forced to implement all listed Schema types.

6. **Speed, Accessibility & Universal Usability (`core-web-vitals-performance`)**:
   - **[MUST]**: Optimize `LCP`/`INP`/`CLS`, serve lightweight WebP assets (`public/images/*.webp`, target <120KB subject to quality/type needs), ensure global smooth scrolling with full `prefers-reduced-motion` safety, and maintain uncluttered mobile-first RTL usability with touch targets ≥40px.
   - **[SHOULD] Interaction Efficiency**: Minimize unnecessary clicks and interaction steps while keeping workflows clear and intuitive.
   - **[MUST]**: Every customization input in Admin/Manager panels MUST carry a clear Persian title and a short helper caption or realistic example.
   - **[RECOMMENDED] Motion**: Prioritize GPU-friendly properties (`transform`, `opacity`) for smooth motion while respecting user motion preferences.

7. **Architecture Stability & Scoped Sync (`headless-wordpress-api`)**:
   - **[MUST] Architecture Stability**: Do not change the established project architecture or rewrite existing working/approved features without clear technical justification and explicit user approval.
   - **[MUST - Data-Driven UI]**: Data-driven contracts (`src/data/landingContent.ts`, `src/types/contracts.ts`, `src/lib/apiClient.ts`, `kk/v1`) apply strictly to features and settings that are architecturally designed to be manageable or editable by business managers/admins. They are not mandatory boilerplate for unrelated future UI features.
   - **[SHOULD - Scoped Sync]**: When data contracts, APIs, or synced features change, update only affected components and files across the stack (which may include `wordpress-plugin/keykhalie-core/`, `class-kk-wp-sync.php`, `class-kk-rest-api.php`, `class-kk-admin-page.php`, `src/lib/wpRepository.ts`, `src/lib/apiClient.ts`, and `deploy/nextjs-blueprint/` when relevant). There is no blanket requirement to update all layers for unrelated changes.
   - **[SHOULD - Configuration, Deployment & Docs]**: Protect `deploy/`, `.env.example`, and `DEPLOY_WITH_ANTIGRAVITY.md` against regression in deployment- and configuration-related changes. Update relevant technical documentation when API contracts, data models, architecture, or technical behavior change. Update `.antigravity/HANDOFF.md` only for significant architectural changes, key technical decisions, project status updates, or major progress.

8. **Smart Skill Routing & Rule Merging**:
   - **[MUST]**: Route and apply project-specific skills via `.antigravity/skills/find-skill/SKILL.md` when working locally. This skill is used to find relevant project skills, but loading specialized skills is done *only* when genuinely needed (simple tasks must not be forced to load skills).
   - **[MUST]**: When adding a new rule, merge and enrich existing rules rather than duplicating.

## Active Environment & Scope Protection
- **Active Environment**: Google AI Studio & Vite SPA (`port 3000` is current runtime state).
- **Production / VPS / Next.js**: VPS deployment and Next.js blueprint are future targets. Do not execute deployment commands without explicit request.
- **Scope Protection**: Never modify files or modules unrelated to the user's request without approval.

## Workflow (Read First → Conditional Skill Load → Edit Narrowly → Verify → Update Handoff)
1. Read `.antigravity/HANDOFF.md`.
2. Load relevant skill (`SKILL.md`) via `.antigravity/skills/find-skill/SKILL.md` only if required for the task.
3. Edit strictly target files.
4. Verify changes appropriately (report honestly if tests could not be run).
5. Update `.antigravity/HANDOFF.md` **only when significant architectural changes, key technical decisions, project status updates, or major progress occur** (small, independent changes do not require updating handoff).

---
name: anti-slop-ui
description: Anti-cliché visual originality standards and natural Iranian Persian UX copywriting rules for KeyKhalie, free of robotic phrasing and internal jargon.
---

# Anti-Slop UI & Natural Persian Copy — KeyKhalie

## Scope & Ownership
**Owns:** Eliminating generic AI-template aesthetics and enforcing natural, concise, human Iranian Persian copy across public pages and Admin/Manager panels.
**Does NOT own (cross-references):**
- Design tokens, palette hex values, Tailwind utilities → `tailwind-design-system`
- Box hierarchy, typography scale, aspect ratios → `frontend-design`
- RTL direction, BiDi numbers, Jalali formatting → `rtl-persian-webapp`
- Pre-delivery WCAG/overflow/code-reuse audit → `web-design-guidelines`

## When to use
Use whenever designing new landing/profile sections, selecting imagery or icons, or writing Persian headlines, CTAs, form labels, helper captions, empty states, errors, tooltips, and panel descriptions.

## Visual Originality Rules
1. Never ship cookie-cutter layouts (centered generic hero + 3 identical glowing cards + generic newsletter footer).
2. No decorative floating neon blobs, pulsing fake-live status dots, rainbow gradients, or nested glassmorphism panels.
3. Prefer authentic photography, functional interactive previews, architectural hairlines, and purposeful whitespace over generic stock illustrations.
4. Keep every visual pattern grounded in real worst-case data: long Persian names, zero results, single-item filters, missing optional images, and `390px` mobile screens.
5. Do not add ornamental telemetry, fake activity counters, or system status clutter to customer-facing UI.

## Natural Persian Copywriting Rules
1. **Everyday Iranian Persian:** Write natural, short, direct Persian tailored to real local businesses and customers — never stiff, literally translated, or hype-filled marketing fluff.
2. **Action-First Microcopy:** Buttons, links, and headings should state exactly what happens in fewer words (e.g., «رزرو نوبت»، «ذخیره تغییرات»، «بازنشانی فیلترها»).
3. **Zero Internal Jargon:** Never expose engineering terms (`multi-tenant`, `SaaS`, `API`, `JSON`, `slug`, `BFF`, `hydrated`) inside customer-facing copy.
4. **Clear Panel Guidance (Admin & Manager):** Every customization section and setting input in Admin and Manager panels MUST have a clear Persian title describing what it changes, plus a brief helper caption or realistic example below it whenever the field format isn't self-evident (aligned with `AGENTS.md` Rule #6).
5. **Actionable Empty & Error Copy:** Explain briefly what happened and give one direct recovery path (e.g., «در این محدوده کسب‌وکاری پیدا نشد» + «نمایش همه کسب‌وکارها»).
6. **Consistent Terminology:** Reuse existing domain terms and status labels (`src/lib/statusLabels.ts`, category `serviceLabel`/`bookingVerb` from `src/types/contracts.ts`) instead of inventing duplicate synonyms.

---
name: frontend-design
description: Visual direction, container/box hierarchy, self-hosted typography scale, photographic craft, and motion personality for KeyKhalie across React/Vite and Next.js.
---

# Frontend Design — KeyKhalie

## Scope & Ownership
**Owns:** Visual composition, spacing rhythm, single-container box hierarchy, typography scale, photographic framing, and visual motion personality.
**Does NOT own (cross-references):**
- Exact color hex values, CSS variables, Tailwind v4 tokens, `ThemePresetId` swatches → `tailwind-design-system`
- Natural Persian copywriting & cliché-pattern rejection → `anti-slop-ui`
- RTL direction, BiDi formatting, Jalali dates, mobile touch rules → `rtl-persian-webapp`
- Pre-delivery audit checklist & WCAG/code-reuse verification → `web-design-guidelines`
- GSAP implementation & ScrollTrigger cleanup → `gsap-motion`
- Heading semantics (`H1`→`H2`→`H3`), JSON-LD, `alt` SEO rules → `seo`

## When to use
Use before creating or restyling any page, landing section, business profile template, or dashboard view.

## Principles

### 1. Visual Composition & Single-Container Discipline
- Define the focal anchor, surface contrast, and spacing rhythm before writing JSX.
- **Avoid unnecessary or repetitive boxing:** Default to **one** outer container (`.kk-surface`) per logical section and separate sibling items, columns, form rows, and secondary header actions using whitespace, subtle surface tints, and hairline dividers (`divide-y`, `border-l`, `border-b`) instead of repeating bordered cards everywhere.
- **Purposeful nested surfaces are allowed:** Nested containers (including `.kk-box-sub` or scoped sub-surfaces) are acceptable when there is a clear UX/grouping reason — such as complex multi-part forms, booking calendars, dashboard widgets, or isolated interactive controls — provided contrast and visual hierarchy stay calm.
- Use one consistent elevation system (crisp `1px` borders + single-level soft shadows) — no thick left/right accent stripes on cards, no heavy stacked shadows, and no pill-badge clutter on hero headers or dense data cards.
- Reuse existing layout classes (`.kk-surface`, `.kk-surface-elevated`, `.kk-card-interactive`, `.kk-box-sub`, `.kk-full-bleed`) instead of hand-coding duplicate border/shadow utility chains.

### 2. Typography & Rhythm (Self-Hosted Only)
- **Single font family:** Self-hosted `Vazirmatn` WOFF2 (weights `400`–`900` in `public/fonts/Vazirmatn-*.woff2`). Do **not** introduce unhosted external fonts such as `IBM Plex Mono` (`tests/core.test.ts` explicitly guards against `IBM Plex Mono` in `src/index.css`).
- **Numeric & Latin alignment:** Always apply `tabular-nums` on prices, durations, counters, and time slots. Use `.font-mono-num` (which renders with `Vazirmatn`, `tabular-nums`, `direction: ltr`, `unicode-bidi: isolate`) for tracking codes, slugs, phone numbers, and subdomains.
- **Line-height & wrapping:** Use balanced display line-heights (`1.3–1.45` for headings with `text-wrap: balance`) and comfortable Persian body rhythm (`1.7–1.85` with `text-wrap: pretty`). Never change semantic heading levels solely to adjust visual font size (coordinate with `seo`).

### 3. Photographic & Storefront Craft
- Render images through `SafeImage` (`src/components/SafeImage.tsx`; props: `src`, `alt`, `className?`, `grayscaleHover?`, `fallbackLabel?`, `priority?`). It validates URLs via `isSafeImageSrc`, sets `loading={priority ? 'eager' : 'lazy'}` and `decoding="async"` (no built-in `fetchPriority` prop currently), and handles fallback rendering on error.
- Match real container ratios used in the codebase:
  - Discovery/gallery cards: `aspect-[4/3]` (`BusinessesDirectoryView`, `TenantProfileView`, `ManagerPanelView`)
  - Guide/article banners: `aspect-[16/9]` (`GuidesSection`)
  - Compact admin/manager thumbnails: `aspect-[16/10]`
  - Street storefront elevations (`BusinessStreetShowcase`): preserve each elevation's defined `aspect` ratio on one aligned street baseline; keep card visuals consistent with the `1:1` storefront standard in `AGENTS.md` when adding new street storefront cards.
- Pass `grayscaleHover` on `SafeImage` inside `.kk-photo-card` (adds `.kk-card-img` for grayscale → vivid color hover on desktop; full color on `@media (hover: none)`), and keep overlaid text legible with subtle gradient scrims.

### 4. Motion Personality & React/Vite → Next.js Compatibility
- Prefer lightweight CSS GPU-only transitions (`transform`, `opacity`) already defined in `src/index.css` (`.kk-tactile`, `.kk-reveal`, `.kk-btn-sweep`, `.kk-arrow-glide`, `.kk-dropdown-enter`, `.kk-accordion-body`). Delegate complex timelines to `gsap-motion`.
- Respect `prefers-reduced-motion: reduce` globally and keep animated wrappers from causing CLS (reserve explicit dimensions/aspect ratios).
- **Framework direction:** **Next.js App Router** (`deploy/nextjs-blueprint/`) is the **definitive final framework** (with **Headless WordPress** remaining in the backend architecture), while **React + Vite** remains the active runtime in Google AI Studio. **Do NOT start migrating to Next.js or alter the current Vite structure** without an explicit instruction to begin migration. Write new visual components without direct coupling to Vite-only globals (`import.meta.env`) so a controlled move to Next.js (`next/image`, Server/Client component split) stays straightforward.

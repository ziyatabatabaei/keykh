---
name: tailwind-design-system
description: Semantic Tailwind CSS v4 design tokens, Light/Dark mode parity, and per-category theme preset architecture for KeyKhalie.
---

# Tailwind Design System — KeyKhalie

## When to use
Use when modifying global styles, adding new color tokens, tuning dark/light contrast, or adding category-specific visual theme packs.

## Locked Global Palette
- **Light Mode**: Architectural Neutral (`#F8FAFC` background, `#FFFFFF` surface, `#0F172A` primary text) + **Deep Teal** (`--color-teal-700: #0f766e`, `--color-teal-800: #115e59`, `--color-teal-600: #0d9488`).
- **Dark Mode**: Deep Slate Canvas (`#0A0F1A` background, `#111827` surface, `#F1F5F9` primary text) + **Cobalt Blue** mapped to `--color-teal-*` (`--color-teal-500: #3b82f6`, `--color-teal-400: #60a5fa`, `--color-teal-600: #2563eb`).

## Rules
1. Always keep `@custom-variant dark (&:where(.dark, .dark *));` right after `@import "tailwindcss";` in `src/index.css`.
2. Use semantic Tailwind utilities (`bg-teal-700 dark:bg-teal-500`, `text-slate-900 dark:text-slate-50`) instead of hardcoded hex strings inside components.
3. No inline CSS files or scattered inline `style` objects except for dynamic runtime variables/tokens.
4. Ensure every category preset in `src/lib/themes.ts` satisfies **WCAG AA contrast (4.5:1 text)** in both Light and Dark modes.
5. Keep interactive radii consistent: `rounded-xl` for primary controls/buttons, `rounded-2xl` for major containers/cards, `rounded-lg` for nested tags or icon wells.

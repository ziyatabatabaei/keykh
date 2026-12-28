# GEMINI.md — KeyKhalie

This repository uses `AGENTS.md` as the **Single Source of Truth** for all project rules and workflow.

## Directives
1. **Read First & Stop-and-Ask Gate**: Inspect `AGENTS.md` and `.antigravity/HANDOFF.md` before making changes, and enforce the `AGENTS.md` **Pre-Edit Stop-and-Ask Rule Gate** (audit impact in Persian and wait for approval whenever rules, architecture, or contracts shift).
2. **Skill Routing**: Use `.antigravity/skills/find-skill/SKILL.md` to select only the 2–3 relevant skills per task (avoid duplicating overlapping skills).
3. **Language & Style**: Reply to the user in **Persian (فارسی)**, keep answers concise, and apply proportional verification (`npm test`, `npm run lint`, `npm run build` for source/contract changes) without overclaiming preview-only state as production-ready.

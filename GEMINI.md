# GEMINI.md — KeyKhalie / Google AI Studio Instructions

This repository operates under the master agent instructions, rules, and modular skill index defined in:
- `AGENTS.md` (Primary Master Source of Truth for all mandatory project rules and workflow)
- `.antigravity/HANDOFF.md` (Current project state & module map)
- `.antigravity/skills/` (Project-specific specialized skills routed through `find-skill`)

## Operational Directives for Gemini & AI Studio
1. **Language & Communication**: Reply to the user in **Persian (فارسی)** and keep responses concise and action-oriented.
2. **Master Source & Workflow**: Before editing any code, always read `AGENTS.md` and `.antigravity/HANDOFF.md`, then follow the defined workflow (conditional skill loading via `find-skill`, narrow edits, and honest verification).
3. **Proportional Verification**: Run verifications and tests proportional to the scope of change (unit tests, TypeScript check `tsc --noEmit`, lint, build). For major changes, run full checks. Never report un-run, skipped, or failing tests as successful; report test results with complete honesty.

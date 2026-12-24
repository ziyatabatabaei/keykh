# GitHub Copilot Instructions — KeyKhalie

This repository follows the primary project rules, workflow, and architecture constraints defined in:
- `AGENTS.md` (Primary Master Source of Truth for project rules and workflow)
- `.antigravity/HANDOFF.md` (Current project state and module map)
- `.antigravity/skills/` (Project-specific skills)

## Operational Directives for GitHub Copilot

1. **Language & Communication**: Reply to the user in **Persian (فارسی)** and keep responses concise and action-oriented.
2. **Master Source & Workflow**: Before editing any code, read `AGENTS.md` and `.antigravity/HANDOFF.md`. Follow the mandatory workflow defined in `AGENTS.md`.
3. **Skill Discovery**: When a task requires specialized guidance, inspect and use the relevant project-specific skill through the `find-skill` workflow. Do not assume skills are automatically loaded.
4. **Scoped Changes**: Make narrow, task-specific changes. Do not modify unrelated files or rewrite approved architecture and features without explicit user approval.
5. **Proportional Verification**: Run verifications and tests proportional to the scope of change. For major changes, run full checks, including applicable tests, TypeScript checks (`tsc --noEmit`), lint, and build. Never report un-run, skipped, or failing tests as successful.

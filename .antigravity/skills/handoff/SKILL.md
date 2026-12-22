---
name: handoff
description: Compact, token-efficient session handoff protocol for switching between AI tools or specialized Agents on KeyKhalie.
---

# Handoff Protocol — KeyKhalie

## When to use
Use at the end of a work session, before switching models/agents (Antigravity, Gemini, Claude, ChatGPT, Codex), or after completing a major UI/architecture section.

## Required Handoff Format (keep under 20 lines)
```markdown
## Handoff Summary
- **Goal completed**: <1 sentence>
- **Status**: <done | partial | blocked>
- **Key changes**:
  - <area>: <short change summary>
- **Verified**: <build / lint / manual checks run>
- **Decisions confirmed**: <confirmed user decisions only>
- **Open items / risks**: <only genuine unresolved items>
- **Exact next step**: <single concrete action to continue>
```

## Rules
- Never paste full source files or long logs into a handoff.
- Separate confirmed decisions from open proposals.
- Reference section numbers or module names cleanly so the next agent loads only relevant files.

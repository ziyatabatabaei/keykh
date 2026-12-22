---
name: git
description: Safe Git workflow, branching, Conventional Commits, secret checks, and release tagging for the KeyKhalie repository.
---

# Git Workflow — KeyKhalie

## When to use
Use before staging, committing, branching, opening pull requests, or tagging releases for VPS deployment.

## Rules
1. **Branches**:
   - `main`: production-ready code deployed to `keykhalie.ir` / `kk.keykhalie.ir`.
   - `dev`: integration branch for active MVP work.
   - `feat/<scope>-<short-name>` or `fix/<scope>-<short-name>`: task branches.
2. **Conventional Commits** (keep subject under 72 chars):
   - `feat(home): refine grayscale hover cards`
   - `feat(plans): add dynamic limit validation`
   - `fix(booking): block overlapping time slots`
   - `docs(prd): update modular wp api contracts`
   - `chore(infra): adjust nginx wildcard ssl config`
3. **Pre-Commit Safety Checks**:
   - Verify no `.env`, API keys, DB passwords, or user uploads are staged.
   - Run `npm run lint` and `npm run build` before committing frontend changes.
   - Keep commits atomic: one logical section or fix per commit.
4. **Handoff & Rollback**:
   - Avoid force-pushing `main` or rewriting shared history.
   - Tag verified deployments as `v0.x.y` before deploying to the VPS.

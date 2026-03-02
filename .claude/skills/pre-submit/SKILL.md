---
name: pre-submit
description: >-
  Pre-merge quality pipeline. For L0: runs inline checks. For L1/L2:
  delegates to quality-gate agent. Handles merge, PR description,
  worktree cleanup, and state updates.
disable-model-invocation: true
---

# Pre-Submit Pipeline

## Gate Intensity (auto-determined by calling workflow)

| Check | L0 (inline) | L1 (subagent) | L2 (subagent, enhanced) |
|-------|-------------|---------------|-------------------------|
| Lint + format | ✅ main conv | ✅ quality-gate | ✅ quality-gate |
| Type check | ✅ main conv | ✅ quality-gate | ✅ quality-gate |
| Tests | ✅ main conv | ✅ quality-gate | ✅ quality-gate |
| Code review | — | ✅ full | ✅ full + ADR alignment |
| Security scan | — | ✅ basic | ✅ full OWASP |
| Coverage | — | — | ✅ |
| PR description | — | ✅ standard | ✅ enhanced |

## For L0 (inline, no subagent)

Run directly in main conversation:
```bash
pnpm run lint       # or project equivalent
npx tsc --noEmit   # if applicable
pnpm test           # run tests
```
All must pass. No review report generated.

## For L1/L2 (delegate to quality-gate)

1. Spawn `quality-gate` subagent:
   ```
   Pre-submit quality check, {L1 or L2} level.
   Plan: .claude/state/plans/{filename}
   {ADR reference for L2}
   ```
2. Handle verdict (PASS / FAIL / WARN).
   FAIL → calling workflow handles sending implementer back.

## Merge Preparation (L1/L2)

3. Ensure up-to-date:
   ```bash
   git fetch origin main
   git log HEAD..origin/main --oneline
   ```
   If diverged → rebase in worktree → re-run tests.

4. Merge:
   ```bash
   git checkout main
   git merge --ff-only {worktree-branch}
   ```

5. Cleanup:
   ```bash
   git worktree remove {path}
   git branch -d {branch}
   ```

6. Update state: Plan task → done. SESSION-STATE. Changelog entry.

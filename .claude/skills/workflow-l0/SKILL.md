---
name: workflow-l0
description: >-
  Lightweight implementation workflow. Executes DIRECTLY in the main
  conversation without spawning any subagents. For tasks ≤ 3 files,
  no architecture impact. Saves ~40K-100K tokens vs L1.
disable-model-invocation: true
---

# Workflow L0 — Lightweight Implementation

Execute directly in the main conversation. Do NOT spawn any subagents.

## Scope Guard

Before starting, verify L0 eligibility:
- [ ] Changes ≤ 3 files
- [ ] No new modules
- [ ] No architecture impact
- [ ] No security-critical path
- [ ] No external API changes
- [ ] Effort < 30 minutes

**If any check fails → upgrade to /workflow-l1 or /workflow-l2.**

## Execution (all in main conversation)

1. **Understand**: Read task description or Plan file.
2. **Locate**: Use Grep/Glob to find relevant files. Read them.
3. **Implement**: Apply changes following the project's coding conventions.
   Load coding-standards skill if unsure about conventions.
4. **Verify**:
   ```bash
   pnpm run lint        # or project equivalent
   npx tsc --noEmit    # if applicable
   pnpm test            # run related tests
   ```
5. **Commit**: `git add -A && git commit -m "<type>(<scope>): <description>"`
6. **Update state**: Update Plan file (if exists) and SESSION-STATE.md.

## When to Upgrade Mid-Task

If during implementation you discover:
- More than 3 files need changes
- Architecture implication exists
- Security-sensitive area affected
- Tests are more complex than expected

→ Stop. Report to user. Suggest upgrading to L1 or L2.

## What L0 Does NOT Do

- No subagent spawning
- No worktree isolation
- No security scan
- No review report
- No PR description

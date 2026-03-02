---
name: workflow-l1
description: >-
  Standard implementation workflow. Spawns implementer subagent in isolated
  worktree, then quality-gate for review. Default for most development tasks.
  Estimated: ~50K-130K tokens total.
disable-model-invocation: true
---

# Workflow L1 — Standard Implementation

## Prerequisites
- Task has a Plan file with scope and acceptance criteria.
- If no Plan: orchestrator can write a brief Plan directly for simple tasks,
  or delegate to `task-planner` for complex ones.

## Phase 1: Implementation

1. **Delegate to `implementer`** (isolation: worktree):
   ```
   Implement task T-{xxx}: {title}.
   Plan: .claude/state/plans/{filename}
   {ADR reference if applicable}
   Scope: {brief scope from Plan}
   Acceptance criteria: {from Plan}
   ```
2. **Receive summary** (≤ 500 tokens): files changed, what was built, test results.
3. If implementer reports scope expansion → consult user before continuing.

## Phase 2: Quality Gate

4. **Delegate to `quality-gate`** (same worktree):
   ```
   Pre-submit quality check, L1 level.
   Plan: .claude/state/plans/{filename}
   ```
5. **Handle verdict**:
   - **PASS** → proceed to Phase 3.
   - **FAIL** → re-delegate to implementer with blocking findings.
     Then re-run quality gate.
   - **WARN** → report to user, let them decide.

## Phase 3: Merge and Cleanup

6. **Merge**:
   ```bash
   git checkout main && git pull
   git merge --ff-only {worktree-branch}
   ```
   If ff-only fails → rebase in worktree, re-run tests, then merge.

7. **PR description** (if using PRs):
   ```markdown
   ## {Conventional Commit title}
   ### Changes
   {what changed and why}
   ### Testing
   {test results}
   ### Quality Gate
   {verdict summary}
   ```

8. **Cleanup**:
   ```bash
   git worktree remove {path}
   git branch -d {branch}
   ```

9. **Update state**: Task → done in Plan. Update SESSION-STATE.md. Write changelog.

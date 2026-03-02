---
name: workflow-l2
description: >-
  Heavy implementation workflow for high-risk, cross-module, or architecture-
  sensitive changes. Full agent chain with context checkpoints. May span
  multiple sessions. Estimated: ~125K-325K tokens.
disable-model-invocation: true
---

# Workflow L2 — Heavy Implementation

May span multiple sessions. User should be aware.

## Phase 1: Requirements and Architecture

1. **If no REQ** → delegate to `product-analyst`. Wait for REQ.
2. **If architecture decision needed** → delegate to `architect`.
   - Major ADR → ⛔ pause for human confirmation.
3. **Decompose** → delegate to `task-planner` with REQ + ADR.

## ── Context Checkpoint ──

4. All Phase 1 outputs now in state files (REQ, ADR, Plan).
5. Update SESSION-STATE.md with file references.
6. **Evaluate context health**:
   - If 3+ subagent round-trips completed
   - If conversation feels heavy or earlier instructions are fading

   → Inform user:
   ```
   阶段一（需求/架构/规划）已完成，产出已保存。
   建议开启新会话继续实现阶段。
   直接运行 /workflow-l1 T-{xxx} 开始第一个子任务。
   ```
   User may continue or start fresh.

## Phase 2: Implementation

7. For each task in dependency order:
   - **L0 subtasks** → `/workflow-l0` in main conversation.
   - **L1 subtasks** → `/workflow-l1` via implementer subagent.
8. After each task: update Plan status, update SESSION-STATE.
   Check context health between sequential tasks.

## Phase 3: Quality Gate (Enhanced)

9. **Delegate to `quality-gate`** with L2 scope:
   ```
   L2 quality review.
   Plan: {filename}  ADR: {filename}
   Full depth: code review + ADR alignment, test + coverage,
   full OWASP security scan.
   ```

   **Optional — Agent Teams** (if enabled + change > 30 files):
   - teammate-review: code correctness
   - teammate-test: test coverage
   - teammate-security: OWASP checklist
   - Lead synthesizes verdict.

10. **Handle verdict**: Same as L1 (PASS/FAIL/WARN).

## Phase 4: Merge and Close

11. **Merge**: `git merge --ff-only` (rebase if needed).
12. **PR description** (enhanced):
    ```markdown
    ## {title}
    ### Summary
    {what and why, linked to REQ}
    ### Architecture Decisions
    - ADR-{NNN}: {title}
    ### Changes by Module
    - {module}: {what changed}
    ### Testing
    {results + coverage}
    ### Security Review
    {scan results}
    ### Impact Analysis
    - Breaking changes: {none / list}
    - Migration: {none / steps}
    ```
13. **Cleanup**: Remove worktree and branch.
14. **Update state**: All tasks → done. SESSION-STATE. Changelog.

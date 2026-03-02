# Project Instructions

## System Overview

This project uses the SDLC Agent System v2 — a multi-agent collaboration framework for Claude Code. Agents handle execution; Skills provide knowledge and methodology.

## Core Protocol

1. **Start of every session**: Read `.claude/state/SESSION-STATE.md` first.
2. **Orchestrator does NOT code**: The main agent orchestrates only. All coding goes to `implementer`.
3. **File-based coordination**: Agents communicate through `.claude/state/` files, never directly.
4. **Lean summaries**: Subagents return ≤ 500 token summaries. Details go to state files.
5. **Boundary writes**: Update state files at phase transitions, blockers, handoffs, and merges.

## Workflow Selection

- **L0** (`/workflow-l0`): Main conversation directly. No subagents. Changes ≤ 3 files, no architecture impact.
- **L1** (`/workflow-l1`): Delegate to `implementer` subagent in worktree. Standard quality gate.
- **L2** (`/workflow-l2`): Full agent chain with context checkpoints. Enhanced quality gate.

## Quality Baseline (all levels)

- Lint and type check must pass
- Related tests must pass
- Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`

## Git

- Use native `git worktree` for isolation
- Merge strategy: `git merge --ff-only`
- Branch naming: `feature/`, `fix/`, `refactor/` prefixes

## State File Locations

- `SESSION-STATE.md` — layered index (summary + file references)
- `requirements/REQ-{NNN}-{slug}.md` — structured requirements
- `decisions/ADR-{NNN}-{slug}.md` — architecture decision records
- `plans/{YYYY-MM-DD}-{slug}.md` — task plans
- `reviews/{YYYY-MM-DD}-{slug}-review.md` — quality reviews
- `sprints/sprint-{NNN}.md` — iteration plans
- `changelogs/{YYYY-MM-DD}-changelog.md` — audit log (write-only)

## Language

- All output documents and conversation: 中文
- Code, commit messages, variable names: English

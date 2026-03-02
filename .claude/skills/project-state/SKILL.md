---
name: project-state
description: >-
  State management protocol for the entire agent system. Defines SESSION-STATE.md
  format, file naming, cross-agent coordination, agent startup protocol,
  lean summary protocol, and disaster recovery. Loaded by all agents.
---

# Project State Management Protocol

## Agent Startup Protocol

Every agent, every new session, follows this sequence:
1. Read `.claude/state/SESSION-STATE.md` for current context.
2. Read `.claude/state/PROJECT-BRIEF.md` if it exists (understand the project).
3. Read the active task's Plan file (linked in SESSION-STATE) for scope and criteria.
4. Read referenced ADR files only if the current task touches that architecture area.

Do not read files that are not relevant to the current task. Minimize token usage.

## Lean Summary Protocol

When any subagent completes work and returns to the main conversation:
- Return a summary of **≤ 500 tokens**.
- Include: what was done, files affected count, key outcomes, any blockers.
- Write all detailed results (full diff, analysis, reports) to `.claude/state/` files.
- Never return full code, full diffs, or full review reports to the main conversation.

Example of a good return summary:
```
✅ 完成 T-003 登录 API 实现
- 修改 5 个文件，新增 auth.service.ts 和 auth.controller.ts
- 通过 12 个测试（8 个新增）
- 详见 Plan 文件已更新状态
```

Example of a bad return summary (too much detail):
```
修改了 src/auth/auth.service.ts，在第 15 行添加了 login 方法，
该方法接收 email 和 password 参数，首先通过 userRepository.findByEmail
查找用户，然后使用 bcrypt.compare 验证密码... [continues for 2000 tokens]
```

## SESSION-STATE.md — Layered Index

SESSION-STATE.md is the system's working memory. Only summaries and file references live here. Detailed content stays in dedicated state files.

### Template

```markdown
# Session State
<!-- Last updated: {ISO-8601 timestamp} -->

## Current Status
- **Active Task**: {T-xxx} {name} ({level}, {status})
- **Worktree**: {branch name or "main"}
- **Phase**: {current phase description}
- **Blocked**: {none, or description + what's needed}

## File References
<!-- Read on-demand, do NOT copy content here -->
- Active Plan: .claude/state/plans/{filename}
- Related ADR: .claude/state/decisions/{filename}
- Related REQ: .claude/state/requirements/{filename}
- Sprint: .claude/state/sprints/{filename}

## Recently Completed
- {T-xxx} {name} ✅ ({level}, {date})

## Next Steps
1. {specific next action}
2. {specific next action}
```

### Rules

| Rule | Description |
|------|-------------|
| **Read first** | Every agent, every session: read SESSION-STATE.md first. |
| **Boundary writes** | Update at: phase transitions, blockers, handoffs, merges, session end. |
| **Summaries only** | Task name + status + file references. Never copy Plan/ADR/REQ content here. |
| **On-demand depth** | Read referenced files only when the current task requires details. |
| **Timestamp** | Update `Last updated` on every write. |
| **Recently Completed** | Keep only the last 5-8 items. Older entries are in changelogs. |
| **Specific Next Steps** | "Run tests for login endpoint" not "Continue working". |

## File Naming Conventions

| Type | Format | Example |
|------|--------|---------|
| Requirements | `REQ-{NNN}-{slug}.md` | `REQ-001-user-auth.md` |
| Architecture decisions | `ADR-{NNN}-{slug}.md` | `ADR-002-jwt-strategy.md` |
| Task plans | `{YYYY-MM-DD}-{slug}.md` | `2026-03-02-user-auth.md` |
| Reviews | `{YYYY-MM-DD}-{slug}-review.md` | `2026-03-02-login-review.md` |
| Sprints | `sprint-{NNN}.md` | `sprint-001.md` |
| Changelogs | `{YYYY-MM-DD}-changelog.md` | `2026-03-02-changelog.md` |

Numbering: three-digit zero-padded (001, 002, ...). Determine next number by scanning existing files.

## Plan File Template

```markdown
# Plan: {Feature Name}
<!-- REQ: REQ-{NNN} | ADR: ADR-{NNN} (if any) -->
<!-- Created: {date} | Status: active / completed / abandoned -->

## Tasks

| ID | Task | Level | Estimate | Depends On | Status |
|----|------|-------|----------|------------|--------|
| T-001 | ... | L0/L1/L2 | XS/S/M/L | — or T-xxx | not-started |

## Parallel Execution Groups
- Group A: T-001 → T-002 → T-003
- Group B (parallel with A after T-001): T-004, T-005

## Acceptance Criteria
- [ ] ...

## Notes
- ...
```

## Changelog Entry Template

```markdown
## {date} — {summary}
- **Task**: T-{NNN}
- **Level**: L0/L1/L2
- **Changes**: {brief description}
- **Files**: {count} files changed
- **Review**: {PASS/FAIL/WARN} — {review file link}
```

## Cross-Agent Coordination

Agents coordinate through state files, never directly:

```
product-analyst  writes → requirements/
architect        reads REQ, writes → decisions/
task-planner     reads REQ + ADR, writes → plans/
implementer      reads Plan, writes code + updates Plan status
quality-gate     reads diff + Plan, writes → reviews/
All agents       read/write → SESSION-STATE.md
```

## Disaster Recovery

If SESSION-STATE.md is missing or corrupted:
1. Scan `.claude/state/plans/` — find the most recent active Plan.
2. Scan `.claude/state/changelogs/` — read the latest entries.
3. Run `git log --oneline -10` — check recent commits.
4. Run `git worktree list` — check active worktrees.
5. Reconstruct SESSION-STATE.md from these sources.
6. Ask the user to confirm the reconstructed context.

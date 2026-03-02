---
name: project-bootstrap
description: >-
  Initialize project context for an existing codebase. Analyzes tech stack,
  architecture, conventions. Generates PROJECT-BRIEF.md and initial ADR.
  Run once when first adopting the agent system.
disable-model-invocation: true
---

# Project Bootstrap

## Prerequisites
- `.claude/` directory installed in the project root.

## Step 1: Create state directories (if missing)
```bash
mkdir -p .claude/state/{plans,decisions,requirements,reviews,sprints,changelogs}
```

## Step 2: Analyze the codebase
Delegate to `codebase-explorer` agent:

> Analyze this codebase using the codebase-onboarding skill.
> Produce a PROJECT-BRIEF.md covering: overview, tech stack, architecture,
> conventions, test coverage, risks.
> Write to `.claude/state/PROJECT-BRIEF.md`.

## Step 3: Create initial ADR
Based on codebase-explorer's findings, create `ADR-001-existing-architecture.md`:

```markdown
# ADR-001: Existing Architecture Record
<!-- Created: {date} | Status: accepted -->
<!-- Records existing architecture as-found, not a new decision. -->

## Context
Project analyzed during onboarding. This ADR documents the baseline.

## Current Architecture
{Summary from PROJECT-BRIEF}

## Key Conventions
{Detected standards}

## Known Constraints
{Locked-in decisions, infrastructure deps}

## Risks Identified
{From codebase-explorer's assessment}
```

Write to `.claude/state/decisions/ADR-001-existing-architecture.md`.

## Step 4: Initialize SESSION-STATE.md

```markdown
# Session State
<!-- Last updated: {timestamp} -->

## Current Status
- **Active Task**: None (bootstrap complete)
- **Worktree**: main
- **Phase**: Ready for first task
- **Blocked**: None

## File References
- Project Brief: .claude/state/PROJECT-BRIEF.md
- Baseline ADR: .claude/state/decisions/ADR-001-existing-architecture.md

## Recently Completed
- Project bootstrap ✅ ({date})

## Next Steps
1. Review PROJECT-BRIEF.md for accuracy.
2. Describe your first task, or run /sprint-kickoff.
```

## Step 5: Report to user
Summarize: project name, tech stack, architecture, conventions, test coverage, risks.
Prompt user to verify PROJECT-BRIEF.md accuracy.

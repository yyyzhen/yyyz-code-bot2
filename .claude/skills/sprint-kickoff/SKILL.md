---
name: sprint-kickoff
description: >-
  Plan a new development iteration. Scans pending requirements, structures
  unclear ones, resolves architecture questions, produces sprint plan
  with tasks assigned L0/L1/L2 levels.
disable-model-invocation: true
---

# Sprint Kickoff

## Step 1: Gather requirements
Scan `.claude/state/requirements/` for REQs with status `confirmed` not yet in a sprint.

If user has described new features not yet formalized:
→ Delegate to `product-analyst` agent to produce REQ documents.
→ Wait for completion before proceeding.

If requirements are already clear → skip product-analyst.

## Step 2: Resolve architecture questions
For each REQ, check if it needs architecture decisions:
- New technology? New data models? API changes? Cross-module changes?

If yes → delegate to `architect` agent.
If Major ADR produced → ⛔ pause for human confirmation.

## Step 3: Decompose into tasks
Delegate to `task-planner` agent with confirmed REQs and accepted ADRs.

**Optimization**: If only 1-2 simple requirements, the orchestrator can create a lightweight Plan directly (saves one subagent call).

## Step 4: Create sprint file
Determine sprint number by scanning `.claude/state/sprints/`.
Write sprint file per the template in the task-planning skill.

## Step 5: Update SESSION-STATE.md
- Reference new sprint and plan files.
- Set first task as next action.

## Step 6: Report to user
Summarize: sprint goal, total tasks, level breakdown, critical path, parallel opportunities, risks, suggested first task.

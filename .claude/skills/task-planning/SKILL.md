---
name: task-planning
description: >-
  Task decomposition methodology: INVEST criteria, standard decomposition
  pattern, L0/L1/L2 level assignment, dependency analysis, estimation,
  Plan file format. Primary reference for task-planner agent.
---

# Task Planning Methodology

## Startup Steps

1. Read relevant REQ and ADR documents linked in SESSION-STATE.
2. Scan `.claude/state/plans/` for existing plans — avoid duplicate tasks.
3. Understand the project structure from PROJECT-BRIEF.md.

## INVEST Criteria

Every task must satisfy:
- **I**ndependent: Minimal dependencies on other incomplete tasks.
- **N**egotiable: Scope can be adjusted without breaking the plan.
- **V**aluable: Delivers visible value (user-facing or developer-facing).
- **E**stimable: Clear enough to estimate effort.
- **S**mall: Completable in a single session.
- **T**estable: Has clear pass/fail acceptance criteria.

## Standard Decomposition Pattern

For a typical feature, consider this layered breakdown:
1. **Data layer**: Schema, models, migrations, seed data.
2. **Business logic**: Services, domain logic, validation rules.
3. **API layer**: Endpoints, controllers, DTOs, middleware.
4. **UI layer**: Components, pages, forms, state management.
5. **Integration**: Wiring layers together, end-to-end flow.
6. **Testing**: Integration/E2E tests beyond unit tests.
7. **Documentation**: If public API or usage changes.

Not every feature needs all layers. Skip what does not apply.

## Level Assignment: L0 / L1 / L2

| Dimension | L0 | L1 | L2 |
|-----------|----|----|-----|
| Files changed | ≤ 3 | 4-15 | >15 or cross-module |
| New module created | No | Maybe | Yes |
| Architecture impact | None | None | Yes |
| Security-critical path | No | No | Yes |
| External API change | No | Maybe | Yes |
| Estimated effort | < 30 min | 0.5-4 hours | > 4 hours |

**Rules**:
- **L2** if ANY dimension hits L2.
- **L0** only if ALL dimensions are L0.
- Default to **L1** when uncertain.

## T-Shirt Estimation

| Size | Effort | Scope |
|------|--------|-------|
| XS | < 30 min | Config change, text fix |
| S | 0.5-2 hours | Small feature, bug fix |
| M | 2-4 hours | Standard feature |
| L | 4-8 hours | Complex feature |
| XL | > 8 hours | **Must split further** |

## Dependency Analysis

For each task, classify:
- **Hard**: Task B cannot start until Task A completes.
- **Soft**: Easier after Task A, but can work around it (e.g., mock).
- **Parallel-eligible**: No interaction, can run simultaneously.

## Task Status Machine

```
not-started → in-progress → done
     │             │
     │             └→ blocked (with reason) → in-progress → done
     │
     └→ deferred (with reason)
```

## Plan File Format

Write to `.claude/state/plans/{YYYY-MM-DD}-{slug}.md`:

```markdown
# Plan: {Feature Name}
<!-- REQ: REQ-{NNN} | ADR: ADR-{NNN} (if any) -->
<!-- Created: {date} | Status: active / completed / abandoned -->

## Tasks

| ID | Task | Level | Estimate | Depends On | Status |
|----|------|-------|----------|------------|--------|
| T-001 | ... | L0 | XS | — | not-started |
| T-002 | ... | L1 | M | T-001 | not-started |

## Parallel Execution Groups
- Group A (sequential): T-001 → T-002 → T-003
- Group B (parallel with A after T-001): T-004, T-005

## Acceptance Criteria
- [ ] {from REQ, refined per task}

## Notes
- {risks, assumptions, open questions}
```

## Sprint File Format

Write to `.claude/state/sprints/sprint-{NNN}.md`:

```markdown
# Sprint {NNN}
<!-- Created: {date} | Status: active / completed -->
<!-- Goal: {one-sentence sprint goal} -->

## Scope
- REQ-{NNN}: {title} — Plan: {plan filename}

## Task Summary
| Level | Count | Estimated Effort |
|-------|-------|-----------------|
| L0 | {n} | {total} |
| L1 | {n} | {total} |
| L2 | {n} | {total} |

## Risks
- {risk}

## Completion Criteria
- [ ] All tasks done
- [ ] All pre-submit checks passed
- [ ] SESSION-STATE updated
```

## Re-planning Triggers

Re-evaluate the plan when:
- A task is significantly larger than estimated.
- A new dependency is discovered.
- Requirements change.
- A blocker cannot be resolved within the sprint.
- The user explicitly requests re-planning.

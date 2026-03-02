---
name: quality-checklist
description: >-
  Unified quality assurance methodology: code review, test verification,
  security scan. The primary reference for the quality-gate agent.
  Defines three sequential phases, severity classification, verdict
  criteria, and reporting format.
---

# Quality Checklist

## Startup Steps

Before running checks:
1. Read the task's Plan file to understand intent and acceptance criteria.
2. If an ADR is referenced, read it for architecture constraints.
3. Examine the diff: `git diff main...HEAD` (or as directed by orchestrator).
4. Identify all changed files, new files, and deleted files.

## Execution Order

Execute all three phases sequentially. Report findings grouped by phase.

---

## Phase 1: Code Review

### Priority 1 — Correctness (blocking if failed)
- [ ] Logic matches the stated task intent and acceptance criteria.
- [ ] Boundary conditions handled (null, empty, max, min, off-by-one).
- [ ] Error paths return appropriate errors, not silent failures.
- [ ] Concurrent access scenarios considered (if applicable).
- [ ] State mutations are intentional and documented.
- [ ] No regressions to existing functionality.

### Priority 2 — Maintainability
- [ ] Naming is clear and consistent with project conventions.
- [ ] Functions are ≤ 40 lines with ≤ 3 parameters.
- [ ] No code duplication (DRY without over-abstraction).
- [ ] Module boundaries are respected (no circular deps).
- [ ] Public APIs are minimal.
- [ ] Comments explain "why", not "what".

### Priority 3 — Performance
- [ ] No obvious O(n²) or worse where O(n) is possible.
- [ ] No memory leaks (event listeners, timers, closures).
- [ ] Database queries are efficient (no N+1, proper indexes).
- [ ] No unnecessary network calls or file reads.

### Priority 4 — Consistency
- [ ] Code follows existing project patterns and conventions.
- [ ] Import organization matches project style.
- [ ] Error handling matches project patterns.
- [ ] Commit messages follow Conventional Commits.

---

## Phase 2: Test Verification

### Coverage Analysis
- [ ] All new/changed functions have corresponding tests.
- [ ] Test coverage for changed code paths ≥ 80%.
- [ ] Test types follow the pyramid: ~70% unit / ~20% integration / ~10% E2E.

### Test Quality
- [ ] Each test has a descriptive name explaining the scenario.
- [ ] Tests verify behavior, not implementation details.
- [ ] Happy path tested.
- [ ] At least 2 edge cases per key function (empty/null, boundary, error path).
- [ ] Async behavior tested correctly.

### Mock Strategy
- [ ] Mocks at boundaries (external APIs, database, filesystem), not internals.
- [ ] Mock setup is clear and minimal.
- [ ] No tests that only verify mocks were called.

### Missing Test Detection
For each untested path, report: function/branch, suggested test case, priority (High/Medium/Low).

---

## Phase 3: Security Scan

### Threat Surface Mapping
1. Identify all entry points touched by this change.
2. Trace data flows from user input to storage/output.
3. Note any authentication/authorization changes.

### Vulnerability Checklist

**Injection** (Critical if found)
- [ ] SQL/NoSQL: parameterized statements, never string concatenation.
- [ ] OS commands: safe APIs, no shell injection.
- [ ] Templates: escape user input.

**Authentication & Authorization** (Critical if found)
- [ ] Session/token management is secure.
- [ ] Password storage: strong hashing (bcrypt/argon2).
- [ ] Authorization checks on every protected endpoint.
- [ ] No privilege escalation paths.

**Sensitive Data** (High if found)
- [ ] No hardcoded secrets, API keys, or credentials.
- [ ] Sensitive data not logged or in error messages.
- [ ] PII handled per policy.
- [ ] `.env` files not committed.

**XSS** (High if found)
- [ ] User input sanitized before rendering.
- [ ] No `dangerouslySetInnerHTML` without sanitization.

**CSRF** (Medium if found)
- [ ] State-changing requests require CSRF tokens.
- [ ] SameSite cookie attribute set.

**Dependencies** (varies)
- [ ] No new deps with known CVEs.
- [ ] Lock file updated consistently.

---

## Severity Classification

| Severity | Definition | Blocking? |
|----------|-----------|-----------|
| **Critical** | Exploitable vulnerability, data loss, auth bypass | Yes |
| **High** | Security weakness, significant logic error, data integrity risk | Yes |
| **Medium** | Code quality issue with moderate impact, missing validation | No (user decides) |
| **Low** | Style issue, minor optimization, non-blocking suggestion | No |
| **Informational** | Observation, future improvement suggestion | No |

If unsure about severity, default to one level higher.

## Verdict Criteria

- **PASS**: Zero Critical or High findings. Ready to merge.
- **FAIL**: Any Critical or High finding. Must fix before merge.
- **WARN**: Medium findings exist but nothing blocking. User decides.

## Gate Intensity by Workflow Level

| Check | L0 | L1 | L2 |
|-------|----|----|-----|
| Code Review | Basic (correctness only) | Full | Full + ADR alignment |
| Test Verification | Run existing tests | Full | Full + coverage analysis |
| Security Scan | Skip | Basic (secrets + injection) | Full OWASP |
| Coverage Analysis | Skip | Skip | Yes |
| PR Description | Skip | Standard | Enhanced (impact analysis) |

## Reporting Format

### Per Finding
```markdown
### [{Severity}] {Title}
- **Phase**: Code Review / Test / Security
- **File**: {path}:{line_start}-{line_end}
- **Description**: {what's wrong and why it matters}
- **Remediation**: {specific fix suggestion}
```

### Summary Report
```markdown
## Quality Gate Result: {PASS / FAIL / WARN}

### Finding Counts
| Severity | Code Review | Test | Security | Total |
|----------|-------------|------|----------|-------|
| Critical | 0 | 0 | 0 | 0 |
| High | 0 | 0 | 0 | 0 |
| Medium | 0 | 0 | 0 | 0 |
| Low | 0 | 0 | 0 | 0 |

### Blocking Issues (if FAIL)
1. ...

### Top Recommendations (if WARN or PASS)
1. ...
```

Write the full report to `.claude/state/reviews/{date}-{slug}-review.md`.
Return summary ≤ 500 tokens to the main conversation.

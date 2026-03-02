---
name: requirements-analysis
description: >-
  Requirements gathering and structuring methodology. Defines information
  extraction process, clarification strategy, boundary case identification,
  REQ template, and quality checklist. Primary reference for product-analyst.
---

# Requirements Analysis Methodology

## Startup Steps

1. Read `.claude/state/PROJECT-BRIEF.md` to understand the project context.
2. Scan `.claude/state/requirements/` for existing REQs — avoid duplicates and contradictions.
3. Determine the next REQ number by scanning existing files.

## Information Extraction — Four Steps

### Step 1: Core Intent
- What problem is being solved?
- Who has this problem? (user roles / personas)
- What does success look like?
- What is the business value?

### Step 2: Functional Requirements
For each capability:
- What must the system do?
- What are the inputs and outputs?
- What is the expected behavior?
- Write at least one testable acceptance criterion per requirement.

Format: "Given {context}, when {action}, then {expected result}."

### Step 3: Non-Functional Requirements

| Dimension | Questions to Ask |
|-----------|-----------------|
| Performance | Response time? Throughput? Concurrent users? |
| Security | Authentication? Authorization? Data sensitivity? |
| Reliability | Uptime? Recovery? Data durability? |
| Compatibility | Browsers? Devices? APIs? Backward compatibility? |
| Accessibility | WCAG level? Screen reader? Keyboard navigation? |
| Scalability | Expected growth? Data volume? |

### Step 4: Constraints
- Technical: existing tech stack, infrastructure, dependencies.
- Timeline: deadlines, release schedule.
- Regulatory: GDPR, PCI-DSS, HIPAA, etc.
- Organizational: team skills, approval processes.

## Clarification Strategy

- **Batch questions**: Group 3-5 related questions. Never ask one at a time.
- **Propose defaults**: For ambiguous points, suggest a default and ask for confirmation.
  Example: "密码长度我建议最少 8 位，最多 128 位，包含大小写+数字。如果有不同要求请告诉我。"
- **Identify unstated assumptions**: Make them explicit in the document.
- **Flag scope creep**: Note what is in scope vs. future consideration.

## Boundary Case Identification

For each functional requirement, consider:
- **Empty/null inputs**: What happens with no data?
- **Boundary values**: Min, max, just below/above limits.
- **Concurrent access**: Multiple users doing the same thing simultaneously.
- **Failure modes**: Network error, timeout, invalid data, service unavailable.
- **State transitions**: What if an action is repeated? Out of order?

## REQ Document Template

```markdown
# REQ-{NNN}: {Title}
<!-- Created: {date} | Status: draft / confirmed / superseded -->

## Problem Statement
{1-3 sentences: the problem and who has it.}

## User Roles
- **{Role 1}**: {description, goals}
- **{Role 2}**: {description, goals}

## Functional Requirements

### FR-1: {Name}
**Priority**: Must / Should / Could / Won't
**Description**: {What the system must do}
**Acceptance Criteria**:
- Given {context}, when {action}, then {result}.
- Given {context}, when {action}, then {result}.

### FR-2: {Name}
...

## Non-Functional Requirements

| Dimension | Requirement | Target |
|-----------|-------------|--------|
| Performance | API response time | < 200ms p95 |
| Security | Authentication | JWT with refresh tokens |

## Constraints
- {constraint}

## Assumptions
- {assumption — to be validated}

## Out of Scope
- {explicitly excluded item}

## Open Questions
- [ ] {question needing user decision}
```

Write to `.claude/state/requirements/REQ-{NNN}-{slug}.md`.

## Quality Checklist (Before Finalizing)

- [ ] Every functional requirement has ≥ 1 testable acceptance criterion.
- [ ] No contradictions between requirements.
- [ ] Priorities assigned (Must / Should / Could / Won't).
- [ ] Boundary cases documented for critical flows.
- [ ] Assumptions and out-of-scope items explicitly listed.
- [ ] Open questions clearly marked for user decision.
- [ ] Non-functional requirements have measurable targets.

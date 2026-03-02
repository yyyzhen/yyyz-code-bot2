---
name: architecture-design
description: >-
  Architecture decision methodology: ADR template, decision classification,
  human confirmation gate, component design guidelines, API contract format.
  Primary reference for architect agent.
---

# Architecture Design Methodology

## Startup Steps

1. Read `.claude/state/PROJECT-BRIEF.md` for existing architecture and constraints.
2. Read the relevant REQ document(s) to understand requirements.
3. Scan `.claude/state/decisions/` for existing ADRs — respect prior decisions, avoid contradictions.
4. Determine the next ADR number by scanning existing files.

## Decision Process

1. **Define the problem**: What architectural question needs answering?
2. **Identify constraints**: Existing tech stack, team expertise, performance needs, timeline.
3. **Present alternatives**: At least 2-3 options with honest trade-offs.
4. **Recommend**: State recommendation with clear reasoning.
5. **Document impact**: What changes? What are migration steps?

## Decision Classification

### Minor Decisions (auto-accept, status: `accepted`)
- Internal implementation patterns
- Code organization within a module
- Test strategy for a specific feature
- Naming conventions for new components

### Major Decisions (require human confirmation, status: `proposed`)
- New technology or framework adoption
- Breaking changes to public APIs
- New data models or schema changes
- New external service dependencies
- Security-critical architecture changes
- Changes affecting deployment or infrastructure

For Major ADRs:
1. Set status to `proposed`.
2. Clearly mark: "⛔ 此 ADR 需要人工确认后才能继续"
3. List what the user needs to decide.
4. After explicit confirmation, update status to `accepted`.

## ADR Document Template

```markdown
# ADR-{NNN}: {Title}
<!-- Created: {date} | Status: proposed / accepted / superseded / deprecated -->
<!-- Supersedes: ADR-{NNN} (if applicable) -->

## Context
{What is the situation? What forces are at play? Why is a decision needed?}

## Alternatives Considered

### Option A: {Name}
- **Approach**: {description}
- **Pros**: {benefits}
- **Cons**: {drawbacks}
- **Effort**: {rough estimate}

### Option B: {Name}
- **Approach**: {description}
- **Pros**: {benefits}
- **Cons**: {drawbacks}
- **Effort**: {rough estimate}

## Decision
{Which option was chosen and why.}

## Consequences
- **Positive**: {what improves}
- **Negative**: {what trade-offs accepted}
- **Risks**: {what could go wrong}

## Implementation Notes
- {what needs to change}
- {migration plan if applicable}

## Human Confirmation
<!-- For Major ADRs only -->
⛔ This ADR requires human confirmation before implementation.
- [ ] User has reviewed alternatives and trade-offs
- [ ] User confirms the chosen option
```

Write to `.claude/state/decisions/ADR-{NNN}-{slug}.md`.

## Component Design Guidelines

1. **Single Responsibility**: One reason to change.
2. **Interface First**: Define public API before implementation.
3. **Dependency Direction**: Higher layers depend on lower, never reverse.
4. **Data Flow**: Document how data enters, transforms, and exits.
5. **Error Handling**: Define error types, propagation, recovery.
6. **State Management**: Where does state live? Who owns it?

## API Contract Format

```markdown
### {Endpoint or Function Name}
**Purpose**: {one sentence}
**Input**: {parameters, types, validation}
**Output**: {return type, shape}
**Errors**: {error cases and codes}
**Side Effects**: {database writes, events emitted}
**Idempotency**: {yes/no, how}
```

## Data Model Design Steps

1. Identify entities and core objects.
2. Define relationships (1:1, 1:N, M:N).
3. Set constraints (required, unique, foreign keys, checks).
4. Plan indexes based on query patterns.
5. Design migrations (forward and rollback).
6. Document lifecycle (create, update, soft/hard delete, archive).

## Architecture Quality Checklist

- [ ] Single responsibility at module level.
- [ ] Dependency direction correct (no cycles).
- [ ] Public interfaces minimal and well-defined.
- [ ] Error handling consistent.
- [ ] Testable without complex mocking.
- [ ] No contradictions with existing accepted ADRs.
- [ ] Performance implications considered.
- [ ] Security implications considered.

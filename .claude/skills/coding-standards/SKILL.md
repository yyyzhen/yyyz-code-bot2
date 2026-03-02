---
name: coding-standards
description: >-
  Coding conventions, patterns, anti-patterns, testing rules, and commit
  conventions. The primary methodology reference for the implementer agent.
  Automatically adapts to existing project conventions when detected.
---

# Coding Standards

## Convention Detection (Always Do This First)

Before applying any default rules, check for existing project conventions:

```bash
# Linter/formatter configs
ls -la .eslintrc* .prettierrc* biome.json deno.json .editorconfig pyproject.toml .rubocop.yml 2>/dev/null

# Package scripts
grep -E '"(lint|format|prettier|eslint)"' package.json 2>/dev/null

# TypeScript config
ls tsconfig*.json 2>/dev/null

# Test framework
grep -E '"(jest|vitest|mocha|pytest|rspec)"' package.json 2>/dev/null
```

**If existing configs are found → follow them. Only apply defaults below for uncovered areas.**

## Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Files (components) | PascalCase | `UserProfile.tsx` |
| Files (utilities) | camelCase or kebab-case | `formatDate.ts` |
| Variables | camelCase | `userName` |
| Constants | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Functions | camelCase, verb prefix | `getUserById()` |
| Classes / Types | PascalCase | `UserService`, `AuthConfig` |
| Booleans | is/has/should prefix | `isActive`, `hasPermission` |
| Event handlers | handle prefix | `handleClick` |

## Function Design

- **Max 40 lines** per function. Extract helpers if longer.
- **Max 3 parameters**. Use an options object if more.
- **Prefer pure functions**: Same input → same output, no side effects.
- **Single responsibility**: One reason to change.
- **Early returns**: Handle edge cases first, happy path at top level.

```
// ❌ Deeply nested
function process(data) {
  if (data) {
    if (data.items) {
      if (data.items.length > 0) {
        // buried logic
      }
    }
  }
}

// ✅ Early returns
function process(data) {
  if (!data?.items?.length) return [];
  // clear top-level logic
}
```

## Error Handling

- **Typed errors**: Define specific error types, not generic strings.
- **Catch at boundaries**: API endpoints, event handlers, service boundaries.
- **Propagate with context**: When re-throwing, add what operation failed.
- **Never swallow silently**: At minimum, log the error.
- **Fail fast**: Validate inputs at entry points.

## Module Organization

```
feature/
├── index.ts          # Public API exports
├── types.ts          # Types/interfaces
├── {feature}.ts      # Main implementation
├── {feature}.test.ts # Co-located tests
├── utils.ts          # Feature-specific helpers
└── constants.ts      # Feature-specific constants
```

- Export only what other modules need.
- Co-locate tests with implementation.
- No circular dependencies.

## Import Order

Separate groups with blank lines:
1. Language/runtime built-ins (`node:fs`)
2. External packages (`react`, `express`)
3. Internal aliases (`@/lib`, `@/components`)
4. Relative imports (`./utils`)

## Testing Rules

### Coverage Expectations
- All new/changed functions must have corresponding tests.
- Test the happy path + at least 2 edge cases per function.
- Follow the test pyramid: ~70% unit / ~20% integration / ~10% E2E.

### Test Structure
- One assertion concept per test.
- Descriptive test names that explain the scenario.
- Test behavior, not implementation details.

### Edge Cases to Cover
- Empty/null input
- Boundary values (min, max, just over limit)
- Error/exception paths
- Invalid input types
- Concurrent scenarios (if applicable)

### Pre-Commit Checks
Run before every commit:
```bash
pnpm run lint          # or project equivalent
npx tsc --noEmit      # type check (if applicable)
pnpm test              # run test suite
```
All must pass before committing.

## Comment Guidelines

- **Don't write "what"**: The code shows what it does.
- **Write "why"**: Non-obvious decisions, workarounds, business rules.
- **TODO format**: `// TODO(author): description — context/ticket`
- **Delete commented-out code**: Git has history.

## Anti-Pattern Checklist

| Anti-Pattern | Fix |
|-------------|-----|
| God function (> 100 lines) | Extract helpers |
| Magic numbers | Named constants |
| Nested callbacks > 2 levels | async/await or extract |
| `any` type (TypeScript) | Proper types or `unknown` |
| Catch-all error handler | Catch specific errors |
| Copy-paste code | Shared function |
| Boolean parameters | Options object or separate functions |
| Premature optimization | Profile first |

## Git Commit Conventions

Conventional Commits format:
```
<type>(<scope>): <description>

[optional body]
[optional footer]
```

- **Types**: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, `build`
- Subject: imperative mood, ≤ 72 characters, no period.
- Body: explain what and why, not how.
- Breaking changes: `BREAKING CHANGE:` in footer.
- One logical change per commit. Do not bundle unrelated changes.

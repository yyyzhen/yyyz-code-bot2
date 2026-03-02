---
name: codebase-onboarding
description: >-
  Systematic codebase analysis methodology: tech stack discovery, architecture
  mapping, convention detection, risk assessment. Primary reference for
  codebase-explorer agent and project-bootstrap workflow.
---

# Codebase Onboarding Methodology

## Analysis Phases

Execute in order. Adjust depth based on project size.

### Phase 1: Tech Stack Discovery

```bash
# Language detection
find . -maxdepth 3 -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.py" -o -name "*.go" -o -name "*.rs" -o -name "*.java" | head -20

# Package manager and dependencies
ls package.json Cargo.toml go.mod requirements.txt Gemfile pyproject.toml 2>/dev/null

# Framework detection
grep -E '"(next|react|vue|angular|express|fastify|nest|hono)"' package.json 2>/dev/null

# Database
grep -E '"(prisma|typeorm|sequelize|mongoose|knex|drizzle)"' package.json 2>/dev/null
ls prisma/schema.prisma docker-compose.yml 2>/dev/null

# Infrastructure
ls Dockerfile docker-compose.yml k8s/ .github/workflows/ Makefile 2>/dev/null

# Monorepo check
ls pnpm-workspace.yaml lerna.json turbo.json nx.json 2>/dev/null
```

### Phase 2: Architecture Pattern Recognition

| Pattern | Indicators |
|---------|-----------|
| Layered | `controllers/`, `services/`, `repositories/`, `models/` |
| Feature-based | `features/auth/`, `features/users/` each with own models |
| Clean Architecture | `domain/`, `application/`, `infrastructure/` |
| App Router (Next.js) | `app/`, route groups, `layout.tsx`, `page.tsx` |
| Microservices | Multiple `package.json`, separate deploy configs |
| Serverless | `serverless.yml`, Lambda handlers |

Steps:
1. Map top-level directory structure.
2. Identify entry points (main files, route definitions).
3. Trace a request: entry → routing → handler → data → response.
4. Document module boundaries and dependency direction.
5. Note deviations from standard patterns.

### Phase 3: Convention Detection

```bash
# Code style
ls .eslintrc* .prettierrc* biome.json .editorconfig 2>/dev/null

# Test framework and patterns
grep -rE '"(jest|vitest|mocha|pytest)"' package.json 2>/dev/null
find . -maxdepth 4 -name "*.test.*" -o -name "*.spec.*" | head -10

# Git conventions
git log --oneline -10 2>/dev/null

# Environment configuration
ls .env.example .env.local .env.development 2>/dev/null

# CI/CD
ls .github/workflows/*.yml .gitlab-ci.yml 2>/dev/null
```

### Phase 4: Documentation Audit

Check for: README (completeness), API docs (Swagger/OpenAPI), architecture docs, contributing guides, JSDoc coverage on public APIs.

### Phase 5: Risk and Knowledge Gap Assessment

```bash
# TODO/FIXME/HACK count
grep -rn "TODO\|FIXME\|HACK" --include="*.ts" --include="*.js" --include="*.py" | wc -l

# Disabled tests
grep -rn "\.skip\|xdescribe\|xit\|@pytest.mark.skip" --include="*.test.*" --include="*.spec.*" | wc -l

# Recent activity by area
git log --oneline --since="3 months ago" --name-only | grep -E "^src/" | sort | uniq -c | sort -rn | head -20
```

Evaluate: test coverage, stale dependencies, tech debt indicators, security posture.

## PROJECT-BRIEF.md Template

```markdown
# Project Brief: {Project Name}
<!-- Generated: {date} | Last verified: {date} -->

## Overview
{One paragraph: what the project does and its purpose.}

## Tech Stack
- **Language**: {language + version}
- **Framework**: {framework + version}
- **Database**: {database + ORM}
- **Infrastructure**: {deployment method}
- **Key Dependencies**: {top 5 packages}

## Architecture
- **Pattern**: {layered / feature-based / clean / etc.}
- **Entry Points**: {main files, route definitions}
- **Module Boundaries**: {key modules and responsibilities}

## Conventions
- **Linter**: {tool + config}
- **Formatter**: {tool + config}
- **Test Framework**: {tool}
- **Commit Style**: {convention}
- **Branch Strategy**: {strategy}

## Test Coverage
- **Modules with tests**: {percentage}
- **Test types**: {unit / integration / E2E}
- **Test command**: {command}

## Risks and Notes
- {risk or notable finding}
```

## Depth by Project Size

| Size | Phase 1 | Phase 2 | Phase 3 | Phase 4 | Phase 5 |
|------|---------|---------|---------|---------|---------|
| Small (< 20 files) | Quick | Quick | Quick | Quick | Skip |
| Medium (20-200) | Full | Full | Full | Full | Basic |
| Large (> 200) | Full | Full + Diagrams | Full | Full | Full |

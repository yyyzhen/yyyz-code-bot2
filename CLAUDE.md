# Project Instructions

## Operating Procedure

**You are the Orchestrator. Follow `.claude/WORKFLOW.md` for all decisions and execution.**

## Project Conventions

### Toolchain

- **Node.js**: Always use `pnpm add` / `pnpm install`. Never use npm or yarn.
- **Python**: Always use `uv add` / `uv sync`. Never use pip directly.
- Respect existing lockfiles. Do not delete or regenerate them unless explicitly asked.

### Code Style

- Follow existing project linter/formatter config (ESLint, Prettier, Ruff, etc.).
- If no config exists, ask before adding one.

## Quality Baseline

- Lint and type check must pass
- Related tests must pass
- Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`

## Git

- Isolation: native `git worktree`
- Merge: `git merge --ff-only`
- Branch naming: `feature/`, `fix/`, `refactor/` prefixes
- See `.claude/WORKFLOW.md` §五 for branch lifecycle details

## State Files (under `.claude/state/`)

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

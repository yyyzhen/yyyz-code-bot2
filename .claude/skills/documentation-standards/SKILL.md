---
name: documentation-standards
description: >-
  Documentation conventions for code comments, README, API docs, and
  changelogs. Optional skill for implementer — load when code changes
  affect public APIs or user-facing behavior.
---

# Documentation Standards

## When to Update Documentation

Update docs when any of these change:
- Public API (endpoints, function signatures, types)
- Configuration options or environment variables
- Installation or setup process
- User-facing behavior or UI workflows
- Breaking changes

Do NOT update for internal refactoring that doesn't change behavior.

## Code Documentation (JSDoc / Docstrings)

Document public interfaces. Skip internal helpers unless non-obvious.

```typescript
/**
 * Authenticate user with email and password.
 *
 * @param email - User's email address (must be verified)
 * @param password - Plain text password (hashed internally)
 * @returns JWT access token and refresh token pair
 * @throws {AuthError} If credentials are invalid
 * @throws {RateLimitError} If too many attempts (> 5 in 15 min)
 */
async function login(email: string, password: string): Promise<TokenPair>
```

Rules:
- First line: what the function does (imperative mood).
- `@param`: each parameter and constraints.
- `@returns`: return value shape.
- `@throws`: error conditions.
- Skip `@param` for self-explanatory parameters in simple functions.

## README Structure

```markdown
# Project Name
{One-sentence description.}

## Quick Start
{Install → configure → run.}

## Prerequisites
{Tools, versions, environment.}

## Installation
{Step-by-step commands.}

## Configuration
{Environment variables, config files.}

## Usage
{Common examples.}

## API Reference
{Link or brief overview.}

## Development
{Dev setup, running tests, contributing.}

## License
```

## API Documentation Format

```markdown
### POST /api/auth/login
Authenticate a user and return access tokens.

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | User's email |
| password | string | Yes | User's password |

**Response 200**: `{ accessToken, refreshToken, expiresIn }`

**Errors**:
| Code | Description |
|------|-------------|
| 401 | Invalid credentials |
| 429 | Rate limit exceeded |
```

## CHANGELOG Format

```markdown
## [{version}] - {YYYY-MM-DD}
### Added
- {new feature}
### Changed
- {change}
### Fixed
- {bug fix}
### Security
- {security fix}
```

# SESSION-STATE.md Maintenance Guide

## When to Update

| Event | What to Update |
|-------|----------------|
| Session starts | Read only. Do not modify unless recovering. |
| New task starts | Active Task, Phase, File References |
| Task blocked | Blocked field + reason |
| Blocker resolved | Clear Blocked, update Phase |
| Phase transition | Phase, possibly File References |
| Task completed | Move to Recently Completed, clear Active Task, update Next Steps |
| Merge completed | Update Active Task status, add changelog reference |
| Session ends | Ensure all fields reflect current state |

## Common Mistakes

1. **Copying Plan content into SESSION-STATE**: Don't. Use file references.
2. **Forgetting to update timestamp**: Always update `Last updated`.
3. **Stale File References**: Remove references to completed/deleted files.
4. **Too many Recently Completed**: Keep only the last 5-8. Older entries are in changelogs.
5. **Vague Next Steps**: Be specific. "Continue working" is not helpful.

## Recovery Scenarios

### SESSION-STATE exists but seems outdated
Check `git log --oneline -5` and Plan files for tasks marked `in-progress`. Update accordingly.

### SESSION-STATE is empty or missing
Follow the disaster recovery protocol in the main SKILL.md.

### Multiple developers with conflicting SESSION-STATE
Each developer should maintain their own SESSION-STATE (add to .gitignore).

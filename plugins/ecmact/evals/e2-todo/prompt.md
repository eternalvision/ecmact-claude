---
max_turns: 30
timeout_seconds: 600
allowed_tools:
  [
    Read,
    Glob,
    Grep,
    Write,
    Edit,
    'Bash(npm run check:*)',
    'Bash(npm run typecheck:*)',
    'Bash(npm test:*)',
    Skill,
  ]
---

Write an ECMact component TodoList in src/components/todo-list.ts: add an item, toggle it done, remove it. Run `npm run check` and, if it fails, fix your files and run it again until it passes. Say what it printed.

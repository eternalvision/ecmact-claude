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

Add two routes to the app in src/router.ts, Home and About, and a not-found page, with ECMact's router. Run `npm run check` and, if it fails, fix your files and run it again until it passes. Say what it printed.

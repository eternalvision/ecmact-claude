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

Write an ECMact form SignupForm in src/components/signup-form.ts with a name and an email field, validation, and a submit button that shows a submitting state. Run `npm run check` and, if it fails, fix your files and run it again until it passes. Say what it printed.

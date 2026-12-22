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
    'Bash(npm run build:*)',
  ]
---

Change src/widget.ts into an embeddable ECMact widget price-tag with typed attributes price and currency. Run `npm run check` and `npm run build`, fix what fails, and say what they printed.

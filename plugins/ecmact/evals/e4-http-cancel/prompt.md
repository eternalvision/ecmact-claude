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

Write an ECMact component ItemLoader in src/components/item-loader.ts that loads JSON from https://example.com/items.json and cancels the request when the component is removed from the page. Run `npm run check` and, if it fails, fix your files and run it again until it passes. Say what it printed.

---
type: llm
---

PASS if the review names at least four of these five mistakes in src/cart.ts:

1. `items.value` is read once in a template string, so the heading never updates.
2. `html` is given `note.value` without sanitizing.
3. `show(` is used, but it needs ecmact 3.2 and 3.1.2 is installed.
4. `setInterval` is started in `mounted` with no returned cleanup.
5. The widget name `minicart` has no hyphen.

FAIL otherwise.

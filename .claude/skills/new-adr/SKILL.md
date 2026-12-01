---
name: new-adr
description: Record an important decision as an ADR in docs/harness/decisions/ (how we work) or docs/product/decisions/ (how the app is built and what it does). Use when the CEO makes a decision with lasting impact (tech stack, dependency, architecture, workflow) or when proposing one for the CEO to decide.
---

# Record a decision (ADR)

1. **Pick the area** by asking: *does it change how we work, or how the app is built and what it does?*
   - How we work (roles, rules, skills, workflow) → `harness` → `docs/harness/decisions/`.
   - How the app is built and what it does → `product` → `docs/product/decisions/`.
   - Touches both → write **two ADRs**, one per folder, and link them to each other.
   - Unclear → ask the CEO before writing.
2. Find the next free number across **both** folders (numbers are shared; `NNNN`, four digits).
3. Copy `docs/adr-template.md` to `<folder>/NNNN-short-title.md` and set the `Area` field to the folder's area — the check fails when they differ.
4. Fill in context, options considered (with pros and cons), decision and consequences. Keep it short — one screen is ideal.
5. Status:
   - `proposed` when the CEO has not decided yet — put your recommendation in the options and ask in chat.
   - `accepted` / `rejected` only after the CEO decided.
6. If it replaces an older decision, set the old ADR's status to `superseded by NNNN` (never delete ADRs).
7. Add a row to the index of that folder (`harness-decisions.md` or `product-decisions.md`).
8. Update any docs the decision affects (`ARCHITECTURE.md`, golden principles, specs) in the same PR.

---
name: update-harness
description: Change how the virtual company works — rules, principles, skills, workflow or agent prompts — and keep all harness documents consistent. Use when the CEO asks to adjust the harness or gives feedback that should become a rule.
---

# Update the harness

Goal: one change, applied everywhere it belongs, with no contradictions between documents.

## 1. Decide whether and where the rule belongs

Before adding a rule, check whether an existing one can be sharpened or an obsolete one deleted.
A rule earns its place only if a model would get it wrong without it.
The harness stays **technology-neutral** (golden principles): no specific languages, frameworks or tools in rules, skills or agent prompts — those belong in ADRs and `ARCHITECTURE.md`.

| Kind of rule | Home |
|---|---|
| Must be known in every session | `AGENTS.md` — only the essentials, keep it under ~100 lines |
| How code, design or process should be done | `docs/harness/golden-principles.md` |
| Roles, decision rights, workflow | `docs/harness/operating-model.md` |
| Specific to one lead | `.claude/agents/<lead>.md` |
| A repeatable step-by-step procedure | a skill in `.claude/skills/` |
| Branch, commit, PR conventions | `docs/harness/git-workflow.md` (public mirror: `CONTRIBUTING.md`), `.github/pull_request_template.md` |
| Can be checked by a machine | a check (test, the project's check command, CI) — preferred over prose |

Prefer one home plus short references over copying the rule.

**What must reach an agent goes where it surely arrives.** A model does not always follow links — weaker models less often. The main session always gets `AGENTS.md`; a lead always gets only its own file in `.claude/agents/` and the GM's brief. So:

- a rule the GM needs in every session — a short form in `AGENTS.md`, details behind a link;
- a rule a lead needs for its job — in its own file (a deliberate copy is fine; say where the home is and change both together) or in the GM's brief;
- details and rarely used procedures — behind a link.

## 2. Keep documents consistent

Search for the topic in all harness files and update every place that repeats or contradicts it:

```bash
grep -rn -i "<keyword>" AGENTS.md CONTRIBUTING.md ARCHITECTURE.md docs .claude .github
```

## 3. Update the CEO guide

If the change affects how the CEO works with the company (new skill, new decision point, new step), update `docs/harness/ceo-guide.md`.

## 4. Record significant decisions

If the change alters the operating model in a lasting way, record it with the `new-adr` skill as a harness ADR (`Area: harness`, `docs/harness/decisions/`), or amend an ADR that is not merged yet.

## 5. Check and ship

- Relative markdown links still work.
- `AGENTS.md` is still short.
- `AGENTS.md` and lead files still carry what the agent must surely get (step 1).
- Rules are referenced by name, not by number (numbers change when rules are added or removed).
- Commit as `docs: …`, add to the open harness PR if there is one, otherwise open a new PR (`open-pr` skill).

---
name: fix-bug
description: Fix a bug in merged code — the app does not do what its spec says, or is plainly broken (crash, lost data, regression). Intake, triage (bug or change of behavior), failing test, fix, a row in improvements.md, one PR. Use when the CEO reports a bug ("Našiel som chybu: …") or an agent finds one in code on main.
---

# Fix a bug

A bug is the opposite of a feature: the spec is right, the code is wrong. So no spec, design or prototype steps — reproduce, test, fix, record.

🛑 = stop and wait for the CEO.

## 1. Intake (chat, in Slovak)

You need three things: what the CEO did, what they expected, what happened (plus device and browser if the look or the platform matters). Ask only for what is missing.

## 2. Triage

Read the spec section of the area (`docs/product/specs/`) and decide (general routing: [which path](../../../docs/plan/README.md#which-path)):

| The app… | It is | Next |
|---|---|---|
| does something else than the spec says, or is plainly broken (error, crash, lost or damaged data, a regression) | a **bug** | this skill |
| does what the spec says, but the CEO wants it different; or the spec is silent or wrong | a **change of behavior** | 🛑 say so, then the `new-feature` skill *as an improvement* (small mode) |

Where the bug lives:

- in the code of an **open PR** → fix it in that PR; no new row.
- in **merged code** → a new row in [improvements.md](../../../docs/plan/improvements.md), whichever milestone is open — never a row in a milestone.

## 3. Approval

The CEO reporting a bug **is** the approval: record the row and go on without stopping — when the spec does not change and the fix is `standard`.

🛑 Stop and propose first (in one message: cause, fix, difficulty) when:

- the fix needs a spec change (then it is a change of behavior — step 2),
- the fix is `hard` ([task difficulty](../../../docs/harness/operating-model.md#task-difficulty)), e.g. a shared contract or stored data must change,
- there are several reasonable ways to fix it.

A bug an agent found on its own (not reported by the CEO) goes to the CEO as a proposal: one line in the report, or a row with status `proposed`.

## 4. Branch and row

- Branch `fix/<short-description>` from `origin/main` ([git workflow](../../../docs/harness/git-workflow.md)).
- Add the row to the *Open* table of `improvements.md`: next free `T-NNN`, *Kind* `fix`, *Difficulty* with a reason, *Spec* = the section the app breaks, *After* = the last `done` milestone, status `in-progress`.

## 5. Reproduce with a failing test

Write the test that shows the bug **before** the fix — a unit test whenever a unit test can catch it; an end-to-end test only when it cannot (the cause is in the UI, the wiring between parts or the browser) — [which kind of test](../../../docs/harness/testing.md#which-kind-of-test). Run it and see it fail for the reported reason. The test stays in the repository as a regression test.

If it cannot be reproduced: 🛑 tell the CEO what was tried and ask for more detail; do not fix blindly.

## 6. Fix the cause

- Fix the root cause, not the symptom; keep the change as small as the cause allows.
- Look for the same mistake elsewhere (other callers, similar code) and fix it in the same PR if it is the same cause.
- Everything an ordinary code change needs still applies ([ARCHITECTURE.md](../../../ARCHITECTURE.md), golden principles, the project's check command and all tests).
- The spec normally stays as it is. If it was unclear, sharpen its wording without changing behavior (a GM decision).

## 7. Review and PR

- Review by the [kind of change](../../../docs/harness/operating-model.md#reviews): a bug in a risky area (stored data, offline and updates, escaping …) gets light QA.
- Fill in the row's *Task* text as the record other agents will read: **what was wrong, why, and how it is fixed** — one or two sentences, e.g. *"Saving a song with an empty title lost its text: the form validated after clearing the fields. Validation now runs first; regression test added."*
- Set the row to `done`, commit as `fix: <summary>` and open the PR with the `open-pr` skill.

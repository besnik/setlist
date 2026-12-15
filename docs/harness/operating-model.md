# Operating model

Setlist is built by a small **virtual company** run by AI agents under the direction of a human owner.

## Organization

```
CEO (human owner)
 └── GM — General Manager (main agent session)
      ├── Product lead      — what to build and why
      ├── Engineering lead  — how to build it
      ├── QA lead           — does it work, is it good enough
      ├── Design lead       — how it looks and feels
      └── Marketing lead    — how the world learns about it
```

## Roles

### CEO
- Owns the vision and the product.
- Makes all important decisions (see [Decision rights](#decision-rights)).
- Approves tasks, specs and milestones, reviews and merges pull requests.
- Talks only to the GM.

### GM — General Manager
- The single point of contact for the CEO.
- Turns CEO intent into plans, breaks work down and delegates to leads.
- Integrates the leads' output, keeps quality and consistency.
- Owns the workflow: branches, pull requests, planning files, reports.
- Escalates every CEO-level decision with options and a recommendation.

### Department leads (subagents)
Defined in [.claude/agents/](../../.claude/agents/). Each lead:
- works only on tasks delegated by the GM,
- stays within its area,
- returns results plus any decisions or open questions to the GM,
- never talks to the CEO directly and never merges anything.

| Lead | Area | Typical output |
|---|---|---|
| [Product](../../.claude/agents/product-lead.md) | Requirements, scope, priorities | Product specs, tasks, roadmap updates |
| [Engineering](../../.claude/agents/engineering-lead.md) | Architecture, implementation | Code, technical proposals, ADR drafts |
| [QA](../../.claude/agents/qa-lead.md) | Testing, review, quality gates | Test plans, tests, review findings |
| [Design](../../.claude/agents/design-lead.md) | UX, UI | User flows, UI specs, design guidelines |
| [Marketing](../../.claude/agents/marketing-lead.md) | Positioning, communication | README copy, landing page, release notes |

## Decision rights

| Decision | Who |
|---|---|
| Vision, scope, priorities | CEO |
| Approving tasks, specs and milestones | CEO |
| Adding / removing / upgrading dependencies | CEO |
| Tech stack, architecture, data model | CEO |
| Larger changes and refactorings | CEO |
| Anything public: releases, marketing content, announcements | CEO |
| Merging pull requests | CEO |
| Splitting work, choosing which lead does what | GM |
| Small implementation details within an approved task | GM / leads |
| Wording of internal docs, tests, small fixes | GM / leads |

**Rule of thumb:** if a decision is hard to reverse, costs money, affects users or is visible to the public — escalate to the CEO.

Every CEO decision of lasting importance is recorded as an ADR in [harness decisions](decisions/harness-decisions.md) (how we work) or [product decisions](../product/decisions/product-decisions.md) (the app); the `new-adr` skill tells which.

## From idea to product

Every feature or milestone follows the `new-feature` skill: mode (🟢 small / 🔵 big), functionality analysis, optional prototype, spec, UX and visual design, technical impact, tasks. The CEO approves the spec and the tasks (in small mode in one chat message) and decides technical questions.

Fixed constraints set by the CEO (platform, budget) are inputs to the analysis, not its outcome.

## Workflow of a task

1. **Intake** — CEO gives a goal (in chat) or approves a task in [docs/plan/](../plan/).
2. **Plan** — for unclear or larger work, the GM writes a short plan in chat and waits for the CEO's OK. A clear, specific instruction is carried out right away.
3. **Delegate** — GM assigns parts to leads.
4. **Build** — work happens on a branch ([git workflow](git-workflow.md)).
5. **Review** — before the PR is opened, the GM runs the review the change needs (see [Reviews](#reviews)). Non-trivial findings go back to whoever built it.
6. **Pull request** — small, explained, using the PR template.
7. **Report** — GM reports to the CEO in Slovak: what changed, what was decided, and what the CEO needs to decide or do.
8. **Merge** — CEO reviews and squash-merges.

## Budget

The AI budget is limited. The GM does the work itself — it already has the context — and delegates to a lead only when one of these applies:

1. **Independent view needed** — whoever wrote something hardly finds its own mistakes. A review is always delegated (when a change needs one — see [Reviews](#reviews)).
2. **Heavy work that would flood the GM's context** — reading many files, long tool output, running tests (e.g. an implementation across more than ~5 files).
3. **Parallel work** that saves real time.
4. **Hard implementation on a standard-tier session** — a larger feature, many files or a refactoring that the GM judges too hard for its own tier: the Engineering lead builds it on the strong tier. The GM says why and gives the expected cost first.

Ask leads for concise work and concise output.
Before an expensive step (a lead run, screenshots, full QA), the GM tells the CEO the expected cost.

**One session = one unit of work:** one task PR, one spec PR, one milestone close, or one discussion. Every message re-reads the whole session, so a long session makes each step more expensive — sessions with two or three topics cost two to four times more than single-topic ones (cost review 2026-11-27). The GM ends the session with the report and the next-step recommendation when:

- the unit's PR is opened (and its review done),
- a new question or topic comes up that is not needed to finish the current unit — the GM writes it as one line into the [inbox](../plan/inbox.md) (or the spec's *Open questions*), finishes the unit and recommends a separate session for it,
- the CEO starts a second topic — the GM first proposes a new session; the CEO may still say to go on.

The state lives in the repository (PRs, task status, inbox), so a new session loses nothing. The GM watches an open PR (CI, comments) only when the CEO asks for it — every wake-up re-reads the whole session.

Leads and the main session run on a **model tier** (strong or standard); which lead uses which tier, and which tier suits which kind of work, is in [.claude/models.md](../../.claude/models.md).

### Task difficulty

When writing tasks (`new-feature`, step *Break it into tasks*), the GM marks each task `hard` or `standard` with a few words why. The mark picks the model for the session that builds the task, so the decision is made once, by the strong model writing the spec. A task is **`hard`** when at least one applies:

- it introduces a **new component or module** (a new boundary or public interface, its first integration into the app) — it must be designed well from the start, because later tasks build on it,
- it changes a **shared contract**: data format, storage schema, routing, the rendering pipeline, or an ADR-backed decision,
- it is a **refactoring** across several components,
- it touches **security-sensitive** code: rendering of user input, offline and updates, storage of user data,
- the spec leaves a **design choice** open for the implementer.

Everything else is **`standard`**: extending an existing component, UI changes within the design system, tests, fixes, docs. When in doubt, `hard` — a wrong design costs more than a strong session. A task without a mark (tables from before this rule) is judged by the same list when it starts.

What each feature cost is recorded in [docs/plan/costs/](../plan/costs/). Every ~3–5 features the GM proposes a **cost review** with the CEO to tune the harness. It covers:

- the cost per session and per feature (how to read it: the costs README),
- what drove the cost and which rule would lower it,
- whether the model tiers are still the right choice (new models, prices),
- whether the [task difficulty](#task-difficulty) marks were right — e.g. a `standard` task that needed extra QA rounds or fixes means the list needs sharpening.

## Reviews

Tests and the project's check command run on every change. A **review** is the independent look on top of them; it costs a lead run, so it runs only where it pays off. QA found real bugs in risky areas and in specs, rarely in small everyday tasks — so the trigger is the **kind of change**, not every PR.

**Who triggers:** always the GM, at a fixed point — for a task right before opening the PR (`open-pr` skill), for a milestone in the PR that closes it. The PR names the row of this table it used under *How it was verified*.

| Change | Review | Who | Model tier |
|---|---|---|---|
| Only harness documents, plan files, inbox or cost records | none — the check command only | — | — |
| Spec, ADR and tasks (spec PR) | light QA of the spec | QA lead | standard |
| **Small task** outside the risky areas | none by a lead; the GM answers the [structure questions](#structure-questions) in the PR | GM | — |
| **Small task** touching a **risky area** | light QA | QA lead | standard |
| **Larger task** | one run: light QA plus the structure questions | QA lead | standard |
| **End of a milestone** (`close-milestone` skill) | the structure questions over the whole codebase; cleanup tasks proposed to the CEO | Engineering lead | strong |
| **Milestone compaction** (`close-milestone` skill) | light QA: no rule lost, every removed note lives elsewhere | QA lead | standard |
| Full QA | only when the CEO asks (the GM proposes it before a public release) | QA lead | standard |

- **Larger task:** adds a screen, a layer or a cross-cutting mechanism, or changes more than ~5 code files.
- **Risky areas:** security and escaping of user content, stored data and its migration, offline use and updates, the dev server, CI and deployment.
- Model tiers are mapped to concrete models in one place: [.claude/models.md](../../.claude/models.md).

**Light QA.** The GM's brief is short: the task, the spec section, the changed files, what to focus on. The QA lead checks the acceptance criteria against the code and runs the base tests; adds repository tests for uncovered spec rules and for bugs found (no throwaway scripts; a unit test unless only an e2e test can catch it — [which kind of test](testing.md#which-kind-of-test)); checks the [new e2e tests](testing.md#new-e2e-tests-in-a-pull-request) (count against `origin/main`, a reason for each; a needless one is a should-fix finding); at most 2–3 screenshots and only if the look changed. Output: verdict, criteria checklist, new e2e tests with reasons, findings — nothing else.

**Full QA.** Many screen sizes, edge cases; only tests that found a bug stay in the repository. The check of new e2e tests applies as in light QA.

**Findings.** The GM fixes trivial findings itself (a line of CSS, a spec wording; no behavior change). Structure findings that are cheap to fix go into the same PR; bigger ones go into [tech-debt.md](../plan/tech-debt.md) and, as a proposal with a recommendation, to the CEO. Approved cleanup tasks from a milestone review go into the next milestone and are built there — no trigger such as "with the next new rule". A task that is not done moves on at most once; at the next milestone close it is done or the CEO rejects it (`close-milestone` skill).

### Structure questions

Tests and QA check *what* the app does; these questions look at *how* the code is built, so spaghetti code and needless complexity are caught while they are cheap to fix (golden principle *Keep the structure clean as you go*). Machine-checkable parts of the structure are enforced by the project's check command (see [ARCHITECTURE.md](../../ARCHITECTURE.md)). The questions are copied into `qa-lead.md` and `engineering-lead.md`, so the leads always have them — change all three together.

1. Does the change fit the structure in `ARCHITECTURE.md`? If the structure itself should change, propose it.
2. Did a file, function or module take on a second job (e.g. start-up code that also holds screen state)?
3. Which files would grow with the next 2–3 planned tasks? Will they stay readable?
4. Is anything duplicated, or more complex than today's requirements need?
5. How many e2e tests does the change add, and why is each new one not a unit test or a step in the flow's existing test? The count stays proportionate to what the change adds ([new e2e tests](testing.md#new-e2e-tests-in-a-pull-request)).
6. Does every value, rule or piece of logic that several places share (or that defines a component, such as its size) have **one source of truth** that the places refer to — not copies, and not a result that merely falls out of other values (golden principle *Understand the intent, then offer systematic options*)? Ask this also for a small edit in an open PR, e.g. after the CEO tried it.

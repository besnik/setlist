# Product decisions

Important decisions are recorded here as short **ADRs** (Architecture Decision Records), so we always know *what* was decided, *why*, and *what else* was considered.

## Which folder?

Ask: **does it change how we work, or how the app is built and what it does?**

- How we work (the virtual company, its rules, skills, workflow) → `Area: harness`, [docs/harness/decisions/](../../harness/decisions/harness-decisions.md).
- How the app is built and what it does (stack, architecture, formats, behavior) → `Area: product`, [docs/product/decisions/](product-decisions.md).
- A decision that touches both areas → **two ADRs**, one in each folder, linking each other.
- Unclear → ask the CEO.

ADR numbers are shared across both folders (one sequence); the `Area` field in the ADR must match its folder.

## When to write one

- Every decision that belongs to the CEO (see [operating model](../../harness/operating-model.md#decision-rights)) and has lasting impact on the app: tech stack, dependencies, architecture, data model, formats.
- Not needed for small implementation details.

## How

1. Copy [adr-template.md](../../adr-template.md) to `NNNN-short-title.md` in this folder (next free number across **both** decision folders) and set `Area: product`.
2. Fill it in with status `proposed` and open it in a pull request.
3. When the CEO decides, set the status to `accepted` or `rejected`.
4. ADRs are never deleted. If a decision changes, write a new ADR and mark the old one `superseded by NNNN`.
5. Add a row to the index below.

Decisions of the other area: [harness-decisions.md](../../harness/decisions/harness-decisions.md).

## Index

| # | Title | Status |
|---|---|---|
| [0004](../../product/decisions/0004-tech-stack-and-architecture.md) | Tech stack and architecture of the app | accepted |
| [0005](../../product/decisions/0005-dev-tooling-tests-and-deployment.md) | Development tooling, tests, CI and deployment | accepted |
| [0006](../../product/decisions/0006-screens-views-and-components.md) | Screens, views and components in the UI layer | accepted |
| [0007](../../product/decisions/0007-error-handling-and-logging.md) | Error handling and logging | accepted |
| [0008](../../product/decisions/0008-song-format.md) | Song format | accepted |
| [0009](../../product/decisions/0009-song-storage.md) | Song storage on the device (IndexedDB) | accepted |
| [0010](../../product/decisions/0010-setlist-file.md) | The Setlist file (import and export format) | accepted |

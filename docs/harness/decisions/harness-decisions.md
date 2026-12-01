# Harness decisions

Important decisions are recorded here as short **ADRs** (Architecture Decision Records), so we always know *what* was decided, *why*, and *what else* was considered.

## Which folder?

Ask: **does it change how we work, or how the app is built and what it does?**

- How we work (the virtual company, its rules, skills, workflow) → `Area: harness`, [docs/harness/decisions/](harness-decisions.md).
- How the app is built and what it does (stack, architecture, formats, behavior) → `Area: product`, [docs/product/decisions/](../../product/decisions/product-decisions.md).
- A decision that touches both areas → **two ADRs**, one in each folder, linking each other.
- Unclear → ask the CEO.

Each folder has its own numbering and prefix: `H-NNNN` here (harness ADRs). Numbers are never reused. The prefix of the file name and the `Area` field must match the folder.

## When to write one

- Every decision that belongs to the CEO (see [operating model](../operating-model.md#decision-rights)) and changes how we work: roles, rules, workflow, skills, harness tooling.
- Not needed for small implementation details.

## How

1. Copy [adr-template.md](../../adr-template.md) to `H-NNNN-short-title.md` in this folder (next free number: the highest `H-` number in this folder + 1) and set `Area: harness`.
2. Fill it in with status `proposed` and open it in a pull request.
3. When the CEO decides, set the status to `accepted` or `rejected`.
4. ADRs are never deleted. If a decision changes, write a new ADR and mark the old one `superseded by H-NNNN`.
5. Add a row to the index below.

Decisions of the other area: [product-decisions.md](../../product/decisions/product-decisions.md).

## Index

| # | Title | Status |
|---|---|---|
| [H-0001](H-0001-agentic-operating-model.md) | Agentic operating model and repository harness | accepted (planning part superseded by H-0002) |
| [H-0002](H-0002-knowledge-base-and-planning.md) | Repository knowledge base and lightweight planning | accepted |
| [H-0003](H-0003-throwaway-prototypes.md) | Throwaway prototypes outside the harness | accepted |
| [H-0004](H-0004-docs-split-product-and-harness.md) | Documentation split into product and harness | accepted |

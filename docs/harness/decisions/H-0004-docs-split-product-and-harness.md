# H-0004. Documentation split into product and harness

- **Status:** accepted
- **Date:** 2026-12-01
- **Decided by:** CEO (approved the proposal in chat)
- **Area:** harness

## Context

`docs/` mixed two kinds of documents: those describing the app (specs, design, technical decisions) and those describing how the virtual company works (operating model, git workflow, golden principles, testing, CEO guide, decisions about the company). The decision records were one list, so it was unclear which ones are about the product and which about the way we work. User documentation will later live outside `docs/`.

## Options considered

1. **Keep one flat `docs/`** — no work, but the mix grows with the project.
2. **Split by audience into `product/`, `plan/`, `harness/`** — each folder has one purpose; decisions are split by area.

## Decision

Option 2:

- `docs/product/` — `specs/`, `design/`, `decisions/` (index `product-decisions.md`, ADRs P-0004 to P-0010).
- `docs/plan/` — unchanged.
- `docs/harness/` — operating model, git workflow, golden principles, testing, CEO guide, `decisions/` (index `harness-decisions.md`, ADRs H-0001 to H-0003 and this one).
- Each decision folder has its own numbering with a prefix: harness `H-NNNN`, product `P-NNNN`. The numbers keep their original digits (hence product starts at P-0004), and every ADR has an `Area` field (`harness` | `product`) that equals its folder. The test: *does it change how we work, or how the app is built and what it does?* A decision touching both areas is two ADRs; unclear → ask the CEO.
- The project check enforces: prefix and Area = folder, ADRs only in the two folders, every ADR in the index of its folder, unique numbers per prefix.
- The ADR template is `docs/adr-template.md`, shared by both areas.

## Consequences

Links to moved files changed in one PR. Because comments in `app/` pointed to the old paths, `VERSION` in `app/sw.js` was bumped (the check's version rule). User documentation, when written, goes outside `docs/`.

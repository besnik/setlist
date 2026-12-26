# Product decisions

Important decisions are recorded here as short **ADRs** (Architecture Decision Records), so we always know *what* was decided, *why*, and *what else* was considered.

## Which folder?

Ask: **does it change how we work, or how the app is built and what it does?**

- How we work (the virtual company, its rules, skills, workflow) → `Area: harness`, [docs/harness/decisions/](../../harness/decisions/harness-decisions.md).
- How the app is built and what it does (stack, architecture, formats, behavior) → `Area: product`, [docs/product/decisions/](product-decisions.md).
- A decision that touches both areas → **two ADRs**, one in each folder, linking each other.
- Unclear → ask the CEO.

Each folder has its own numbering and prefix: `P-NNNN` here (product ADRs). Numbers are never reused. The prefix of the file name and the `Area` field must match the folder.

## When to write one

- Every decision that belongs to the CEO (see [operating model](../../harness/operating-model.md#decision-rights)) and has lasting impact on the app: tech stack, dependencies, architecture, data model, formats.
- Not needed for small implementation details.

## How

1. Copy [adr-template.md](../../adr-template.md) to `P-NNNN-short-title.md` in this folder (next free number: the highest `P-` number in this folder + 1) and set `Area: product`.
2. Fill it in with status `proposed` and open it in a pull request.
3. When the CEO decides, set the status to `accepted` or `rejected`.
4. ADRs are never deleted. If a decision changes, write a new ADR and mark the old one `superseded by P-NNNN`.
5. Add a row to the index below.

Decisions of the other area: [harness-decisions.md](../../harness/decisions/harness-decisions.md).

## Index

| # | Title | Status |
|---|---|---|
| [P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) | Tech stack and architecture of the app | accepted |
| [P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md) | Development tooling, tests, CI and deployment | accepted |
| [P-0006](../../product/decisions/P-0006-screens-views-and-components.md) | Screens, views and components in the UI layer | accepted |
| [P-0007](../../product/decisions/P-0007-error-handling-and-logging.md) | Error handling and logging | accepted |
| [P-0008](../../product/decisions/P-0008-song-format.md) | Song format | accepted |
| [P-0009](../../product/decisions/P-0009-song-storage.md) | Song storage on the device (IndexedDB) | accepted |
| [P-0010](../../product/decisions/P-0010-setlist-file.md) | The Setlist file (import and export format) | accepted |
| [P-0011](../../product/decisions/P-0011-embedded-video.md) | Embedded video of a song (YouTube, after a tap) | accepted |
| [P-0012](../../product/decisions/P-0012-no-screen-reader-support.md) | No screen reader support | accepted |
| [P-0013](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md) | Previews of branches and prod on Cloudflare Workers | accepted |
| [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md) | Sync with the user's own cloud | accepted |
| [P-0015](../../product/decisions/P-0015-data-versions-and-their-names.md) | Three data versions and their names (`dbVersion`, `jsonVersion`, `syncVersion`) | accepted |
| [P-0016](../../product/decisions/P-0016-live-room-server.md) | A server of ours for the live room (Durable Objects in the Worker `setlist`) | accepted |
| [P-0017](../../product/decisions/P-0017-translation-of-the-app.md) | Translation of the app (own module, one dictionary per language) | accepted |
| [P-0018](../../product/decisions/P-0018-usage-statistics.md) | Usage statistics (Cloudflare Web Analytics on the landing page, the app's openings counted by the server) | accepted |

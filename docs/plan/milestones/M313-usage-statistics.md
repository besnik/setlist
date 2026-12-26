# M313 — Usage statistics

- **Status:** in-progress
- **Phase 3** (Facebook group; [roadmap](../roadmap.md#phases)): done before the app is shared there, because missed numbers cannot be filled in later.
- **Spec:** [usage-statistics.md](../../product/specs/usage-statistics.md).
- **ADR:** [P-0018](../../product/decisions/P-0018-usage-statistics.md).

## Goal

The CEO sees how much the app is opened, from which countries and on which devices, and where the visitors of the landing page come from — for free, without cookies and without recognizing anybody.

## Scope decisions

- Counting openings is enough for now; the number of people is not needed (CEO, 2026-12-26).
- Cloudflare instead of Google Analytics; no third-party script in the app (CEO, 2026-12-26).
- The counter is a part of its own in the Worker `setlist`, with three months of history (CEO, 2026-12-26).

## Tasks

Approved by the merge of the spec PR [#427](https://github.com/besnik/setlist/pull/427). T-292 and T-293 do not depend on each other. T-294 comes after both.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-292 | **The server counts openings of the app**: `sw.js` goes through the Worker, which writes the country, device, system and browser to Analytics Engine (`worker/src/app-opening.js`, `device.js`); the privacy text in four languages. Unit tests of `device.js`; unit tests with a stub that `sw.js` is served the same, also when the counting fails; a runtime test of the configuration. One QA run with the structure questions (new mechanism; updates, deployment) | hard — new module on the path of the app's updates | [Openings of the app](../../product/specs/usage-statistics.md#openings-of-the-app-t-292) | done | [#428](https://github.com/besnik/setlist/pull/428) |
| T-293 | **Cloudflare Web Analytics on the landing page**, in its four languages. First try whether a `workers.dev` address is accepted and check in a browser that nothing is stored. Two pull requests: the privacy text here, merged first, then the script in `halite-studios` | standard — one script tag and one sentence | [Visits of the landing page](../../product/specs/usage-statistics.md#visits-of-the-landing-page-t-293) | done | [#429](https://github.com/besnik/setlist/pull/429), [halite-studios#19](https://github.com/besnik/halite-studios/pull/19) |
| T-294 | **Skill `usage-stats`**: on request shows the numbers in chat, or as a private page with charts. Added to `AGENTS.md` and the CEO guide | standard — a skill in the pattern of `live-room-admin` | [Looking at the numbers](../../product/specs/usage-statistics.md#looking-at-the-numbers-t-294) | done | [#PRNUM](https://github.com/besnik/setlist/pull/PRNUM) |

# M313 — Usage statistics

- **Status:** done — spec PR [#427](https://github.com/besnik/setlist/pull/427), approved by the CEO; tasks done 2026-12-26. **Phase 3** ([roadmap](../roadmap.md#phases)): done before the app is shared in the Facebook group, because missed numbers cannot be filled in later.
- **Spec:** [usage-statistics.md](../../product/specs/usage-statistics.md).
- **ADR:** [P-0018](../../product/decisions/P-0018-usage-statistics.md).

## Goal

The CEO sees how much the app is opened, from which countries and on which devices, and where the visitors of the landing page come from — for free, without cookies and without recognizing anybody.

## Try it

Write "Ukáž štatistiky." in a session on this repository, or look in Cloudflare: [Usage statistics](../../harness/ceo-guide.md#usage-statistics) in the CEO guide.

## Key decisions

Not recorded elsewhere (the rest is in the spec and the ADR):

- Counting openings is enough for now; the number of people is not needed (CEO, 2026-12-26).
- Closed without an opening seen from an iPhone and without a visit of the landing page by a person; both are in the [inbox](../inbox.md) (GM, 2026-12-26).

## Architecture review

Engineering lead, 2026-12-26: the structure is sound — two small modules apart from the live room and one route in the router. Four cheap fixes in the close PR, texts and comments only: the order of the stored columns is marked as fixed where it is written, the two ways to count are explained, browsers inside other apps are named in the spec, stale wording. No cleanup task, no new tech debt.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-292 | **The server counts openings of the app**: `sw.js` goes through the Worker, which writes the country, device, system and browser to Analytics Engine; the privacy text in four languages. Unit tests, also that `sw.js` is served the same when the counting fails, and a runtime test of the configuration. One QA run; confirmed on prod with openings from Android and a desktop browser | hard — new module on the path of the app's updates | [Openings of the app](../../product/specs/usage-statistics.md#openings-of-the-app-t-292) | done | [#428](https://github.com/besnik/setlist/pull/428) |
| T-293 | **Cloudflare Web Analytics on the landing page**, in its four languages, with the privacy text. A `workers.dev` address is accepted. Checked in a browser: the script stores nothing; a test visit on prod was counted | standard — one script tag and one sentence | [Visits of the landing page](../../product/specs/usage-statistics.md#visits-of-the-landing-page-t-293) | done | [#429](https://github.com/besnik/setlist/pull/429), [halite-studios#19](https://github.com/besnik/halite-studios/pull/19) |
| T-294 | **Skill `usage-stats`**: on request shows the numbers in chat, or as a private page with charts (the page was not tried yet: there was nothing to draw). Its queries were run on prod. Then the CEO guide got the places and queries for Cloudflare's own charts, which the CEO set up | standard — a skill in the pattern of `live-room-admin` | [Looking at the numbers](../../product/specs/usage-statistics.md#looking-at-the-numbers-t-294) | done | [#430](https://github.com/besnik/setlist/pull/430), [#431](https://github.com/besnik/setlist/pull/431), [#432](https://github.com/besnik/setlist/pull/432) |

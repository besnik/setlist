# M210 — Sample content

- **Status:** done — started and closed 2026-12-18. **Phase 2** (friends, solo players; [roadmap](../roadmap.md#phases)).
- **Spec:** [songs.md — Sample songs](../../product/specs/songs.md#sample-songs), [setlists.md — Sample setlist](../../product/specs/setlists.md#sample-setlist).
- **ADR:** none: the samples are content that the app already writes on the first start.

## Goal

A friend who opens the app for the first time finds songs to play in their language, not an empty or English-only app — and the app never puts the owner into conflict with copyright.

**Try it:** open the app in a new browser profile (or *Reset data…* in Settings): the Songs screen lists 11 songs with the tags `English`, `Slovak` and `Czech`, and the Setlists screen shows "Sample setlist" and "Campfire evening".

## Scope

- **Sample songs** grow from 7 to 11: *Shenandoah* and *Oh! Susanna* (English), *Teče voda, teče* and *Narodil se Kristus Pán* (Czech) — 6 English, 3 Slovak, 2 Czech.
- **Sample setlists:** "Sample setlist" as it was, and "Campfire evening".
- Only a new install and *Reset data…* write the new samples (the existing rule, *Saved on the device*).
- Moved out (CEO, 2026-12-18): the **content strategy** to [M213](M213-terms-and-privacy.md); the **analysis of a private importer** of chord websites back to the [inbox](../inbox.md), as work for the CEO's private scripts repository.

## Key decisions

- Samples, not an optional starter pack (CEO, 2026-12-18): one set of songs, no second mechanism, no *Add starter songs* action; the plan of spec PR #284 was dropped.
- Only songs whose words, melody and translation are all free (folk, or every author dead more than 70 years); when in doubt, out (CEO, 2026-12-18). The reasoning per song is in the spec.
- No migration for devices that already hold the samples (CEO, 2026-12-18: no users yet), and no further rights check of the four new songs (CEO, 2026-12-18).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-183 | Chose the four new songs and the second setlist and wrote them into the spec, with their keys, formats, notation and tags. | standard — content and docs, no code | [songs.md — Sample songs](../../product/specs/songs.md#sample-songs) | done | [#285](https://github.com/besnik/setlist/pull/285) |
| T-184 | Wrote the four songs (each from at least two sources) into `data/sample-songs.js` and "Campfire evening" into `data/sample-setlists.js`, with their tags. The tests that count or list the samples were updated, and a unit test checks the second setlist. | standard — content in an existing structure | [songs.md — Sample songs](../../product/specs/songs.md#sample-songs), [Song tags](../../product/specs/songs.md#song-tags-m203), [setlists.md — Sample setlist](../../product/specs/setlists.md#sample-setlist) | done | [#286](https://github.com/besnik/setlist/pull/286) |
| T-185 | *Add starter songs* action — dropped (CEO, 2026-12-18): no starter pack. | — | — | rejected | — |

## Architecture review

Done by the GM over what changed since the M204 close review (#283, the same day): only the sample data, the service worker `VERSION` and tests changed. The structure fits `ARCHITECTURE.md`; two docs said "the sample setlist" and were fixed. One finding: the number of sample songs and the sample lists are written out in about 30 e2e test files, so growing the samples touched 40 test files — recorded in [tech-debt.md](../tech-debt.md); no cleanup task (CEO to decide).

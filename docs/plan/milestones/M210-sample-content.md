# M210 — Sample content

- **Status:** in progress — started 2026-12-18; the list of songs is T-183, the code is T-184. **Phase 2** (friends, solo players; [roadmap](../roadmap.md#phases)).
- **Spec:** [songs.md — Sample songs](../../product/specs/songs.md#sample-songs), [setlists.md — Sample setlist](../../product/specs/setlists.md#sample-setlist).
- **ADR:** none: the samples are content that the app already writes on the first start.

## Goal

A friend who opens the app for the first time finds songs to play in their language, not an empty or English-only app — and the app never puts the owner into conflict with copyright.

## Scope

Changed by the CEO (2026-12-18): no separate starter pack and no *Add starter songs* action; the **sample songs themselves** grow from 7 to 11 and the sample setlist becomes two.

- **Sample songs:** the four English and three Slovak songs stay; added *Shenandoah* and *Oh! Susanna* (English) and *Teče voda, teče* and *Narodil se Kristus Pán* (Czech). Result: 6 English, 3 Slovak, 2 Czech, all free of copyright or any other legal limit (folk, or every author dead more than 70 years; when in doubt, out).
- **Sample setlists:** "Sample setlist" as it is, and "Campfire evening".
- Only a new install and *Reset data…* write the new samples; devices that already hold the samples do not get them by themselves (the existing rule, *Saved on the device*).
- Moved out (CEO, 2026-12-18): the **content strategy** (how users get their own songs, what the public app and the community may do) to [M213](M213-terms-and-privacy.md); the **analysis of a private importer** of chord websites back to the [inbox](../inbox.md), as work for the CEO's private scripts repository.

## Key decisions

- Samples, not an optional pack (CEO, 2026-12-18): one set of songs, no second mechanism, no new action; the "Add starter songs" plan (spec PR #284) is dropped.
- Only songs whose words, melody and translation are all free (folk, or every author dead more than 70 years); when in doubt, out (CEO, 2026-12-18).
- No migration for devices that already hold the samples (CEO, 2026-12-18: no users yet), and no further rights check of the four new songs (CEO, 2026-12-18); the reasoning below stands as it is.
- Rights reasoning of the new songs: *Shenandoah*, *Teče voda, teče* and *Narodil se Kristus Pán* are folk or anonymous old songs; *Oh! Susanna* is by Stephen Foster (died 1864).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-183 | Songs of the samples: choose the new songs and the second setlist, write the list into the spec | standard — content and docs, no code | [songs.md — Sample songs](../../product/specs/songs.md#sample-songs) | done | [#285](https://github.com/besnik/setlist/pull/285) |
| T-184 | Write the four new sample songs (each from at least two sources) into `data/sample-songs.js`, the second setlist into `data/sample-setlists.js`, with their tags; update the tests that count the samples; raise the service worker `VERSION` | standard — content in an existing structure | [songs.md — Sample songs](../../product/specs/songs.md#sample-songs), [Song tags](../../product/specs/songs.md#song-tags-m203), [setlists.md — Sample setlist](../../product/specs/setlists.md#sample-setlist) | done | [#286](https://github.com/besnik/setlist/pull/286) |
| T-185 | *Add starter songs* action | — | dropped (CEO, 2026-12-18): no starter pack | rejected | — |

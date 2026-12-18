# Starter content

- **Status:** draft

## Purpose

A friend who opens the app for the first time has the seven sample songs ([songs.md — Sample songs](songs.md#sample-songs)) and, one tap away, a **starter pack**: a set of free songs (folk songs, carols, old traditional songs) to play from at once, so the app is useful before the user brings in songs of their own. The pack never puts the owner into conflict with copyright or any other law. Scope and the CEO's agreements: [M210](../../plan/milestones/M210-starter-content.md).

## Behavior

### The starter pack *(M210)*

- Rule: the starter pack is a fixed set of songs, delivered with the app as one Setlist file ([import-export.md — The Setlist file](import-export.md#the-setlist-file), [ADR P-0010](../decisions/P-0010-setlist-file.md)). It holds songs and two sample setlists made of them, nothing else: no videos, no source line (CEO, 2026-12-18).
- Rule: the pack is static: it changes only with a release of the app. The app never fetches it from anywhere but its own address, never updates songs already added from it, and never adds it by itself.
- Rule: the list of songs, their keys, formats, notations and tags is defined in *Songs of the pack* (task T-183, approved by the CEO before the songs are written).
- Rule: the pack does not hold the sample songs (they are on the device from the first start already).
- Rule: the pack has **two setlists**, each of some of its songs in an order for playing (names and songs in T-183). Their names differ from the app's "Sample setlist" ([setlists.md — Sample setlist](setlists.md#sample-setlist)) and from each other; a setlist holds only songs of the pack.
- Rule: every song and setlist has a fixed id that starts with `starter-` (e.g. `starter-kopala-studienku`), and is saved as added (created) and last edited (changed) at the fixed old time of the samples, 1 January 2000 ([sync.md — Reset data and samples](sync.md#reset-data-and-samples)). So the pack added on two devices gives the same records on both: a sync finds them identical and makes no conflict and no copy. Every other case follows the general rules of sync ([sync.md — Merge](sync.md#merge)); e.g. a starter song edited on one device and added fresh on another is a conflict the user decides, and nothing is lost.
- Rule: the pack is small, so the songbook does not fill up with songs the user did not choose (CEO, 2026-12-18): **12 songs — 6 English, 3 Slovak and 3 Czech**; English leads, as the app is in English (the exact list in T-183). The songs and setlists are deleted one by one as any others; there is no action to remove the pack. The file is at most 50 KB.
- Rule: no two songs of the pack have the same name (title and artist, as the import compares them), and none has the name of a sample song, so a fresh add never asks a question.

### What may be in the pack

- Rule: a song may be in the pack only when no copyright or other right of anyone limits it (CEO, 2026-12-18) — each of its parts, the words, the melody and any translation:
  - a folk song (author unknown, passed down by tradition), or
  - a part whose every author died more than 70 years ago (the term of the Slovak Copyright Act and the EU), counted to the end of the year of the death; a translation counts as a part of its own: the Slovak words of a foreign carol are free only when their translator died more than 70 years ago or is unknown and old.
- Rule: no song is copied from one songbook or one website: the words and the chords are written from at least two public sources, checked against each other (as the Slovak sample songs, [songs.md — Sample songs](songs.md#sample-songs)). The chords are a plain accompaniment in a common key, not a copy of one published arrangement.
- Rule: given a song's rights are not clear (an author who may have died less than 70 years ago, a version that may be a modern arrangement, a translation by an unknown modern translator), then it is left out. When in doubt, out.
- Rule: the artist of a folk song is `Traditional`; of a song with known authors, their names (e.g. `Franz X. Gruber, Joseph Mohr`).
- Rule: the songs follow the song format ([songs.md — Song format](songs.md#song-format-m004)) and read without unreadable chords ([songs.md — Chords the app cannot read](songs.md#song-view-m003)).

### Songs of the pack *(T-183)*

Written by task T-183; the CEO approves it by merging the PR (2026-12-18). Twelve songs, in the format of the sample songs ([songs.md — Sample songs](songs.md#sample-songs)): English songs `plain`, `international`; Slovak and Czech songs `chordpro`, `german` (verses and chorus as sections). The key is the proposal for a plain accompaniment on the guitar; T-184 may move it when the two sources agree on another one (then this table changes in the same PR).

| # | Id (after `starter-`) | Song | Artist | Lang. | Key | Format | Notation | Tags |
|---|---|---|---|---|---|---|---|---|
| 1 | `oh-susanna` | *Oh! Susanna* | Stephen Foster | English | G | `plain` | `international` | English, campfire |
| 2 | `scarborough-fair` | *Scarborough Fair* | Traditional | English | Em | `plain` | `international` | English, folk |
| 3 | `swing-low` | *Swing Low, Sweet Chariot* | Traditional | English | D | `plain` | `international` | English, spiritual |
| 4 | `auld-lang-syne` | *Auld Lang Syne* | Robert Burns | English | C | `plain` | `international` | English, New Year |
| 5 | `danny-boy` | *Danny Boy* | Frederic Weatherly | English | D | `plain` | `international` | English, ballad |
| 6 | `jingle-bells` | *Jingle Bells* | James Lord Pierpont | English | G | `chordpro` | `international` | English, Christmas |
| 7 | `kopala-studienku` | *Kopala studienku* | Traditional | Slovak | Am | `chordpro` | `german` | Slovak, folk |
| 8 | `horela-lipka` | *Horela lipka* | Traditional | Slovak | Am | `chordpro` | `german` | Slovak, folk |
| 9 | `nesiem-vam-noviny` | *Nesiem vám noviny* | Traditional | Slovak | C | `chordpro` | `german` | Slovak, Christmas |
| 10 | `tece-voda-tece` | *Teče voda, teče* | Traditional | Czech | Am | `chordpro` | `german` | Czech, folk |
| 11 | `ach-synku-synku` | *Ach, synku, synku* | Traditional | Czech | Em | `chordpro` | `german` | Czech, folk |
| 12 | `narodil-se-kristus-pan` | *Narodil se Kristus Pán* | Traditional | Czech | C | `chordpro` | `german` | Czech, Christmas |

**Setlists** (ids `starter-setlist-…`; each holds songs of the pack only):

| Setlist | Id | Songs in order |
|---|---|---|
| Campfire evening | `starter-setlist-campfire` | 1 *Oh! Susanna*, 7 *Kopala studienku*, 2 *Scarborough Fair*, 10 *Teče voda, teče*, 3 *Swing Low, Sweet Chariot*, 8 *Horela lipka*, 11 *Ach, synku, synku*, 5 *Danny Boy*, 4 *Auld Lang Syne* |
| Christmas carols | `starter-setlist-christmas` | 6 *Jingle Bells*, 9 *Nesiem vám noviny*, 12 *Narodil se Kristus Pán* |

**Why each song is free** (rule: *What may be in the pack*; the dates are from public encyclopedias and library catalogues and are to be checked again against the sources of T-184):

| Song | Words | Melody | Reason |
|---|---|---|---|
| *Oh! Susanna* | Stephen Foster (died 1864) | the same | author died more than 70 years ago |
| *Scarborough Fair* | traditional English ballad | traditional | folk; the modern counter-melody ("Canticle") and any recent arrangement are not used |
| *Swing Low, Sweet Chariot* | spiritual attributed to Wallace Willis (died about 1883) | the same | folk spiritual; only the plain traditional words, no choral arrangement |
| *Auld Lang Syne* | Robert Burns (died 1796) | traditional Scottish tune | author died long ago; the tune is folk |
| *Danny Boy* | Frederic Weatherly (died 1929) | *Londonderry Air*, collected 1851 | words: author died more than 70 years ago; tune: traditional |
| *Jingle Bells* | James Lord Pierpont (died 1893) | the same | author died more than 70 years ago |
| *Kopala studienku*, *Horela lipka* | folk | folk | folk songs, author unknown |
| *Nesiem vám noviny* | old carol | old carol | Slovak form of an old Czech and Slovak carol, anonymous, centuries old |
| *Teče voda, teče*, *Ach, synku, synku* | folk | folk | Moravian and Bohemian folk songs, author unknown |
| *Narodil se Kristus Pán* | old carol | old carol | Czech carol of the 14th–15th century, anonymous |

- Rule: the songs are written in versions that are plain folk or old texts; no verse of a modern lyricist, no modern translation and no modern arrangement is used. Given a source shows an author who may have died less than 70 years ago for a verse (as often with Slovak and Czech songbooks), then that verse is left out of the song (*when in doubt, out*), or the song is swapped for another free one by a change of this list.
- Rule: no title and artist equals a sample song ([songs.md — Sample songs](songs.md#sample-songs)); *Tichá noc* is the sample, so the pack has no *Silent Night*.
- Rule: tags follow [songs.md — Song tags](songs.md#song-tags-m203): the language and `folk` and `Christmas` as the samples have them, so the tag filter works across samples and pack.

### Add starter songs *(M210)*

- Rule: the user adds the pack by one action, **Add starter songs** (where it sits: an open UX question, see *UX and visual design*).
- Rule: the action imports the pack exactly as **Import file** imports a Setlist file the user chose ([import-export.md — Import](import-export.md#import)): the same checks, the same matching of songs (*Is it the same song?*), the same conflict question and the same result message. Only the file chooser is left out.
- Rule: given the pack was added before and its songs are unchanged, when the user adds it again, then nothing is added and the result reads "Nothing to import" with "Already on this device: 12 songs, 2 setlists." (case A of the import).
- Rule: given the user edited a starter song, when the pack is added again, then that song is a conflict (case B) and the user chooses as in any import (Keep both, Replace mine, Skip, Cancel); *Replace mine* gives the song back the pack's text with the time of its last edit now, as any *Replace mine*.
- Rule: given the user changed a starter setlist, when the pack is added again, then it is a conflict as a song is (the same id, other content).
- Rule: given the user deleted a starter song or setlist, when the pack is added again, then it comes back (as any import of a deleted song; [sync.md — Other features with sync](sync.md#other-features-with-sync)).
- Rule: the added songs are ordinary songs: they can be edited and deleted, they have their tags in the tag filter, and they (and the two setlists) go into backups, exports and sync as any song.
- Rule: the action works offline: the pack is kept with the app for offline use ([install-offline.md](install-offline.md)), as the app's other files. Given the pack cannot be read (a damaged install), then a message shows, titled "Add starter songs": "Could not read the starter songs." with one button, Close; nothing is saved.
- Rule: *Reset data…* ([settings.md](settings.md#reset-data-m009)) removes the starter songs and setlists as any others and brings back the samples only; the user adds the pack again when wanted.

## UX and visual design

Open UX question, answered by a prototype of 2–3 variants in the session of T-185 (*new-feature* step 3b): where **Add starter songs** sits. Candidates:

- an item of the More menu of the Songs screen, next to Import file ([import-export.md — The More menu](import-export.md#the-more-menu)),
- a button on the Songs screen while the library holds only the samples (or nothing), e.g. below the list,
- an item in the Data section of Settings.

The chosen look, its texts and its self-check go here and into the specs it touches in the PR of T-185.

## Notes for Design / Engineering

- **Where the code goes:**
  - The pack: one Setlist file, `app/assets/starter-songs.json` (T-184). Static content, no code. It is the same file format as an export, so the import reads it unchanged.
  - A unit test (T-184) reads the file and checks it as the import does (`library-file.js` / `library-file-records.js`): a valid Setlist file, no damaged song or setlist, exactly two setlists of songs of the pack with names other than "Sample setlist", every id `starter-…` and unique, the times 1 January 2000, the size and count limits, no two songs with the same name and none with the name of a sample song, no unreadable chord (`unreadable-chords.js`), tags cleaned (`song-tags.js`). The list of titles in the spec and the file match.
  - The action (T-185): `import-flow.js` gets a second entry point that starts the existing import with a file text it was given instead of the chooser; it reads the pack with `fetch` from the app's own address. The menu or button goes where the prototype decides; its screen module only calls the entry point. No new module is expected.
  - Offline: `sw.js` keeps `starter-songs.json` with the app's other files (one more line in its list of files); the existing build test (`tests/tools/build.test.js`) checks that every file of that list exists, and `tests/app/e2e/offline.spec.js` the offline start.
- **Sync:** fixed ids and the samples' fixed time make the same starter song on two devices one record (identical on both sides, nothing to merge). No new sync rule: the untouched-sample exception of the first sync stays for samples only; other cases (an edit on one device, a delete on one and a fresh add on another) fall out of the general rules (no users yet, so no special handling).
- **No ADR and no dependency:** the pack is content in the existing file format; the rule on rights lives in this spec.
- **Not legal advice:** the rights rule is the agents' reading of the Slovak Copyright Act (70 years after the author's death) and is applied strictly (*when in doubt, out*).

## Out of scope

- Videos, sources or links in the pack; more than two setlists.
- Songs whose rights are not clear, songs by living authors (also the CEO's own songs, CEO 2026-12-18: only songs with no problem of copyright or another law), modern arrangements and modern translations.
- Downloading songs from other websites; a private importer of single songs (the CEO's private scripts repository, [inbox](../../plan/inbox.md)).
- An action to remove the pack at once (CEO, 2026-12-18: delete as any song).
- Several packs to choose from (e.g. by language), updates of a pack already added, adding the pack at the first start by itself.
- Changing the seven sample songs.
- The content strategy for songs users bring in themselves and what the public app and the community may do: in [M213](../../plan/milestones/M213-terms-and-privacy.md).

## Open questions

None.

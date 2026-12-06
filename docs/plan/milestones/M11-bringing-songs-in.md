# M11 — Bringing songs in

- **Status:** not started — outline agreed in chat with the CEO (2026-12-06). Planned to be built before [M10](M10-chord-notation.md); the number is only an ID. The sections of `songs.md` and `import-export.md` are written in a spec PR when the milestone starts; the tasks below are proposed until the CEO approves that PR.

## Goal

Make creating a new song easy. Songs come mostly from outside the app (a website, a photo, a PDF), and the CEO gets them into a ChordPro text, usually with an AI chat or the private scripts. The New song form guides the user through two steps and fills in the fields from the text, so a song gets from a website to the songbook in a few taps on a phone.

## Try it

Tap **+** on the Songs screen: the New song form opens with a block at the top. Step 1, *Prepare the song*: no song text yet? Tap **AI prompt**, copy the prompt, paste it into an AI chat with a photo or a text of the song and copy the answer. Step 2, **Paste from clipboard**, with a small grey hint that the text is pasted and the fields are filled in: the Title, Artist, Key, Notation and Source are filled from the header of the text, the Format is ChordPro and the whole text is in the Text field. Check it, tap Save. Pasting the same text by hand into an empty Text field does the same.

## Scope

- **Start block of the New song form** (CEO, 2026-12-06): the logical path is **+ → New song**, and the form begins with two steps, in this order: 1. *Prepare the song* with a link or button that opens the **AI prompt** window; 2. **Paste from clipboard** with a small grey hint (the text is pasted and the form fields are filled in). The form is the one place where a song is created; Paste from clipboard is not on the Songs screen, not behind **+** and not in its More menu.
- **AI prompt window:** a ready-made prompt the user copies into an AI chat together with a photo, a screenshot, a PDF or a text of a song, to get ChordPro back (with the header below). A popup like the app's other popups, with a **Copy to clipboard** button. Whether the More menu keeps an item for it is decided in the spec.
- **Header of a ChordPro text** (a shared contract with the private scripts): `{title}` → Title, `{artist}` → Artist, `{key}` → Key, `{x_notation: german | international | unknown}` → Notation, `{x_source: <website name>}` → Source (plain text, no link, ADR P-0008). The directives stay in the text and are not shown. ChordPro reserves `x_` for custom directives.
- **Autofill:** a ChordPro text pasted into the Text field, or by Paste from clipboard, fills the **empty** fields from the header and selects the format (a chord name in square brackets, e.g. `[G]`, `[Am7]`, not `[Verse 1]`, means ChordPro); a field the user has filled in is never overwritten, and a format chosen by hand never changes. One recognizer serves both ways in.
- **Errors:** an empty clipboard, a refused permission or a browser without the clipboard API shows a short message and leaves the form as it is.

## Key decisions

- The New song form is the hub; no entry on the Songs screen (CEO, 2026-12-06).
- AI first, then paste (CEO, 2026-12-06): the user prepares the song, then brings it in.
- **No converter in the app** (CEO, 2026-12-06): the app does not turn "chords over lyrics" into ChordPro, and it does not fetch songs from websites. Today the songs are meant to arrive as ChordPro, made by an AI or by the private scripts; plain text is only an emergency format. Converting and fetching data belong in the CEO's private repository (golden principle *The app shows and plays*); the app only reads their output.
- The `x_` header is a contract between the app and the private scripts; changing it changes both.

## Tasks

Proposed with this outline (CEO, 2026-12-06); approved with the spec PR. Order: each task in its own session and PR. T-092 and T-094 were moved here from [improvements.md](../improvements.md); the autofill task covers the inbox ideas *Autofill of the song form from a ChordPro text*, *Detect the format of a text pasted into the empty Text field* (was T-078) and *Prompt for the user's own AI*.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-096 | Reader of the ChordPro header: a pure module in `domain/` that reads `{title}`, `{artist}`, `{key}`, `{x_notation}` and `{x_source}` from a text and returns the fields, and detects the format (a chord name in square brackets, reusing the chord recognizer of `domain/chords.js`). Unknown values and text without a header give no field. Unit tests, with the contract of the `x_` directives written in the spec | hard — a shared contract with the private scripts and the base of the next tasks | [Song form](../../product/specs/songs.md#manage-songs-m5), [Import and export](../../product/specs/import-export.md) | proposed | — |
| T-097 | Autofill of the song form: a text pasted into the empty Text field fills the empty fields (Title, Artist, Key, Notation, Source) and selects the format through the reader of T-096; never overwrites a field the user has filled in or a format chosen by hand. To decide in the spec: when it runs (on paste only, or on every change), what happens with a pasted text over a non-empty Text, and how the user sees and undoes a filled field | hard — open design choice (when it runs, how it is undone) | [Song form](../../product/specs/songs.md#manage-songs-m5) | proposed | — |
| T-092 | Start block of the New song form, step 2 — **Paste from clipboard**: the button reads the clipboard after the user's tap (`navigator.clipboard.readText()`; iPhone shows its Paste bubble, Android may ask once) and does what T-097 does for a pasted text; a small grey hint under the button says the text is pasted and the fields are filled in. An empty clipboard, a refused permission or a browser without the API shows a short message and leaves the form. Not in this task: a Web Share Target (Android only; on iPhone a home-screen app has its own storage), a link that carries a song, a button on the Songs screen | hard — a browser permission that behaves differently on iPhone and Android, and the first part of the start block | [Song form](../../product/specs/songs.md#manage-songs-m5) | proposed | — |
| T-094 | Start block of the New song form, step 1 — **AI prompt**: a link or button at the top of the block (*Prepare the song — don't have it? Use the AI prompt*) opens a popup like the app's other popups with a ready-made prompt and a **Copy to clipboard** button. The prompt asks an AI to turn a photo, a screenshot, a PDF or a text of a song into ChordPro with the header of this milestone, keeping the lyrics exact and not inventing chords. To decide in the spec: the wording (English only?), whether the More menu keeps an item **AI prompt for conversion…**, whether the block also shows when editing a song, and what happens when copying fails | hard — open design choice (the prompt text and its entry points) and a browser clipboard permission | [The More menu](../../product/specs/import-export.md#the-more-menu), [Song form](../../product/specs/songs.md#manage-songs-m5) | proposed | — |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- A converter of "chords over lyrics" to ChordPro, and any fetching of songs from websites: the private scripts repository, not the app.
- A Web Share Target, a link that carries a song, `.cho` and `.txt` files for other apps.
- A starter pack of songs and the content strategy (inbox).
- Two columns on a wide screen (T-093) and the embedded video (T-095): [improvements.md](../improvements.md).

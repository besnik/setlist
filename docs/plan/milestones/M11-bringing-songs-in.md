# M11 — Bringing songs in

- **Status:** in-progress — outline agreed in chat with the CEO (2026-12-06); spec written and tasks approved with the spec PR (2026-12-07). Built before [M10](M10-chord-notation.md); the number is only an ID.
- **Spec:** [songs.md — Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m11) and its [start block design](../../product/specs/songs.md#start-block-of-the-new-song-form-m11). **Contract** with whoever makes the songs (an AI chat, the private scripts): [ChordPro for Setlist](../../product/chordpro-contract.md).

## Goal

Make creating a new song easy. Songs come mostly from outside the app (a website, a photo, a PDF), and the CEO gets them into a ChordPro text, usually with an AI chat or the private scripts. The New song form guides the user through two steps and fills in the fields from the text, so a song gets from a website to the songbook in a few taps on a phone.

## Try it

Tap **+** on the Songs screen: the New song form opens with a block at the top. Step 1, *Prepare the song*: no song text yet? Tap **AI prompt**, copy the prompt, paste it into an AI chat with a photo or a text of the song and copy the answer. Step 2, **Paste from clipboard**, with a small grey hint that the text is pasted and the fields are filled in: the Title, Artist, Key, Notation and Source are filled from the header of the text, the Format is ChordPro and the whole text is in the Text field. Check it, tap Save. Pasting the same text by hand into an empty Text field does the same.

## Scope

- **Start block of the New song form** (CEO, 2026-12-06): the logical path is **+ → New song**, and the form begins with two steps, in this order: 1. *Prepare the song* with a link or button that opens the **AI prompt** window; 2. **Paste from clipboard** with a small grey hint (the text is pasted and the form fields are filled in). The form is the one place where a song is created; Paste from clipboard is not on the Songs screen, not behind **+** and not in its More menu.
- **AI prompt window:** a ready-made prompt the user copies into an AI chat together with a photo, a screenshot, a PDF or a text of a song, to get ChordPro back (with the header below). A popup like the app's other popups, with a **Copy to clipboard** button. Not in a More menu (CEO, 2026-12-07).
- **Header of a ChordPro text** (a shared contract with the private scripts): `{title}` → Title, `{artist}` → Artist, `{key}` → Key, `{x_notation: german | international | unknown}` → Notation, `{x_source: <website name>}` → Source (plain text, no link, ADR P-0008). The directives stay in the text and are not shown. ChordPro reserves `x_` for custom directives.
- **Autofill:** a ChordPro text pasted as the whole text of the Text field (into an empty field or over all of its text), or by Paste from clipboard, fills the empty fields (and those autofill filled before) from the header and selects the format (a chord name in square brackets, e.g. `[G]`, `[Am7]`, not `[Verse 1]`, means ChordPro); a field the user has filled in is never overwritten, and a format or notation chosen by hand never changes. It runs on the paste only (CEO, 2026-12-07). One recognizer serves both ways in.
- **Errors:** an empty clipboard, a refused permission or a browser without the clipboard API shows a short message and leaves the form as it is.

## Key decisions

- The New song form is the hub; no entry on the Songs screen (CEO, 2026-12-06).
- AI first, then paste (CEO, 2026-12-06): the user prepares the song, then brings it in.
- **No converter in the app** (CEO, 2026-12-06): the app does not turn "chords over lyrics" into ChordPro, and it does not fetch songs from websites. Today the songs are meant to arrive as ChordPro, made by an AI or by the private scripts; plain text is only an emergency format. Converting and fetching data belong in the CEO's private repository (golden principle *The app shows and plays*); the app only reads their output.
- The `x_` header is a contract between the app and the private scripts; changing it changes both. It is written down as a document of its own, [ChordPro for Setlist](../../product/chordpro-contract.md), with the matrix *directive → New song form field → what the app does*, the body the app shows and the AI prompt, so an agent of the private scripts repository can read it alone (CEO, 2026-12-07). The repository is public: the agent reads it from GitHub.
- Autofill runs on a paste that becomes the whole text of the Text field (into an empty field, over all of its text, or Paste from clipboard), not on every change; a new such paste refreshes the fields autofill filled, never those the user typed; no separate undo (CEO, 2026-12-07).
- The start block is only in the New song form: not in the edit form, not in a More menu (CEO, 2026-12-07).
- Decided by the GM in the spec: the AI prompt is in English only; a source filled from `{x_source}` sets the date of import; Paste from clipboard over a text asks *Replace the text?*; `{t}` is read as the title; `{x_video}` and other directives are not read.

## Tasks

Proposed with the outline (CEO, 2026-12-06); approved with the spec PR (2026-12-07). Order: each task in its own session and PR. T-092 and T-094 were moved here from [improvements.md](../improvements.md); the autofill task covers the inbox ideas *Autofill of the song form from a ChordPro text*, *Detect the format of a text pasted into the empty Text field* (was T-078) and *Prompt for the user's own AI*.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-096 | Reader of the ChordPro header: `domain/song-header.js` (new, pure) — `readSongHeader(text)` reads `{title}` / `{t}`, `{artist}`, `{key}`, `{x_notation}` and `{x_source}` (first occurrence, letter case of the name ignored, empty values and unknown notations give no field) and `detectFormat(text)` returns `chordpro` for a chord in square brackets or a header directive; reuses the directive pattern of `domain/chordpro.js` (exported) and `isChord` of `domain/chord-name.js`. Unit tests with every rule of *Header of a ChordPro text* and the example of the contract. No UI yet | hard — a shared contract with the private scripts and the base of the next tasks | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m11), [ChordPro for Setlist](../../product/chordpro-contract.md) | approved | — |
| T-097 | Autofill of the song form (after T-096): `domain/song-autofill.js` (new, pure) decides which fields change — empty ones and those autofill filled before, never one typed by the user or a format or notation chosen by hand; a paste that becomes the whole text of the Text field of the **New song** form runs it (also `insertFromPaste` / `insertFromDrop` input events); the muted status line ("Text pasted. Filled in: …" / "Nothing to fill in.", polite live region); the date of import at Save when Source came from autofill; nothing in the edit form. This task builds `ui/components/start-block.js` (new, pure) with the card and its status line only; T-092 and T-094 add their steps to it. Unit tests of every rule of *Autofill*; e2e: paste the contract's example into the empty Text, a typed Title kept, a format chosen by hand kept, a second text pasted over the whole first one refreshing autofilled fields, a paste into a part of the text filling nothing, Cancel asking *Discard changes?*, Unsaved changes, the date of import, 320 px | hard — an open design choice settled in the spec, and the state of the form (filled by the app vs. typed) | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m11) | approved | — |
| T-092 | Start block, step 2 — **Paste from clipboard** (after T-097): step 2 in the card of T-097, and step 1 as its text without the button (T-094 adds it); the button reads `navigator.clipboard.readText()` only on the tap and does what T-097 does for a paste; *Replace the text?* when Text is not empty; the messages for an empty clipboard and a refused or missing API in the status line. New files in the service worker's `FILES`, `VERSION` bumped. E2e (Chromium with clipboard permissions): paste into an empty form, Replace and Cancel, empty clipboard, refused permission and missing API (by replacing `navigator.clipboard`), 320 px; iPhone and Android checked by the CEO on a device. Not in this task: a Web Share Target, a link that carries a song, a button on the Songs screen | hard — a browser permission that behaves differently on iPhone and Android, a new component | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m11), [Start block (design)](../../product/specs/songs.md#start-block-of-the-new-song-form-m11) | approved | — |
| T-094 | Start block, step 1 — **AI prompt** (after T-092): the link-styled *AI prompt* button opens `ui/components/ai-prompt-dialog.js` (new, pure) — the instruction, the prompt in a read-only box, Close and **Copy to clipboard** (`writeText` on the tap, "Copied" for 2 s, the failure message with the prompt selected). The prompt text in one module (e.g. `domain/ai-prompt.js`), English only; a unit test checks it equals the code block of *The AI prompt* in the contract. Not in a More menu, not in the edit form. E2e: open, copy (Chromium permission), copy failure, Escape and Back, focus back on the button, 320 px | standard — the dialog and the clipboard pattern exist after T-092; the wording is settled in the contract | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m11), [Start block (design)](../../product/specs/songs.md#start-block-of-the-new-song-form-m11), [ChordPro for Setlist](../../product/chordpro-contract.md) | approved | — |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- A converter of "chords over lyrics" to ChordPro, and any fetching of songs from websites: the private scripts repository, not the app.
- A Web Share Target, a link that carries a song, `.cho` and `.txt` files for other apps.
- A starter pack of songs and the content strategy (inbox).
- Two columns on a wide screen (T-093) and the embedded video (T-095): [improvements.md](../improvements.md).

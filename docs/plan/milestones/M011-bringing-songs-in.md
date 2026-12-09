# M011 — Bringing songs in

- **Status:** done — outline agreed in chat with the CEO (2026-12-06); spec and tasks approved with the spec PR [#158](https://github.com/besnik/setlist/pull/158) (2026-12-07); T-096, T-097, T-092 and T-094 done. Built before [M010](M010-chord-notation.md); the number is only an ID.
- **Spec:** [songs.md — Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m011) and its [start block design](../../product/specs/songs.md#start-block-of-the-new-song-form-m011). **Contract** with whoever makes the songs (an AI chat, the private scripts): [ChordPro for Setlist](../../product/chordpro-contract.md).

## Goal

Make creating a new song easy. Songs come mostly from outside the app (a website, a photo, a PDF), and the CEO gets them into a ChordPro text, usually with an AI chat or the private scripts. The New song form guides the user through two steps and fills in the fields from the text, so a song gets from a website to the songbook in a few taps on a phone.

## Try it

Tap **+** on the Songs screen: the New song form opens with a big *Paste a song* area at the top. No ChordPro text yet? Tap **No ChordPro yet? Use the AI prompt**, copy the prompt, paste it into an AI chat with a photo or a text of the song and copy the answer. Then tap **Paste from clipboard**: the area shrinks to one line "Text pasted. Filled in: …" with **Undo paste**; the Title, Artist, Key, Notation and Source are filled from the header of the text, the Format is ChordPro and the whole text is in the Text field. Check it, tap Save. Pasting the same text by hand into the empty Text field does the same.

## Scope

Spec: [songs.md — Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m011); contract: [ChordPro for Setlist](../../product/chordpro-contract.md). No ADR, no new dependency; the stored data and the Setlist file do not change.

- **Start block** of the New song form: the *Paste a song* area (**Paste from clipboard**, the **AI prompt** link), after a paste a result line with the status and **Undo paste**.
- **Header of a ChordPro text** (`{title}`, `{artist}`, `{key}`, `{x_notation}`, `{x_source}`) — a contract with the private scripts.
- **Autofill:** a ChordPro text pasted as the whole text fills the empty fields and selects the format; never a field typed or chosen by hand.
- **Paste from clipboard** and the **AI prompt** window with **Copy to clipboard**; errors give a calm message and change nothing.

## Key decisions

- The New song form is the hub; no entry on the Songs screen (CEO, 2026-12-06).
- AI first, then paste (CEO, 2026-12-06): the user prepares the song, then brings it in.
- **No converter in the app** (CEO, 2026-12-06): the app does not turn "chords over lyrics" into ChordPro, and it does not fetch songs from websites. Today the songs are meant to arrive as ChordPro, made by an AI or by the private scripts; plain text is only an emergency format. Converting and fetching data belong in the CEO's private repository (golden principle *The app shows and plays*); the app only reads their output.
- The `x_` header is a contract between the app and the private scripts; changing it changes both. It is written down as a document of its own, [ChordPro for Setlist](../../product/chordpro-contract.md), with the matrix *directive → New song form field → what the app does*, the body the app shows and the AI prompt, so an agent of the private scripts repository can read it alone (CEO, 2026-12-07). The repository is public: the agent reads it from GitHub.
- Autofill runs on a paste that becomes the whole text of the Text field (into an empty field, over all of its text, or Paste from clipboard), not on every change; a new such paste refreshes the fields autofill filled, never those the user typed; no separate undo (CEO, 2026-12-07).
- The start block is only in the New song form: not in the edit form, not in a More menu (CEO, 2026-12-07).
- The look of the start block is variant C of a clickable prototype (CEO, 2026-12-07): an empty form opens with a big *Paste a song* area (accent *Paste from clipboard*, the AI prompt as a link below it, "or fill in the song by hand"); after a paste it shrinks to a result line with the status and **Undo paste**. Rejected: a card with two numbered steps (A) and a compact row of two buttons (B). Lesson for the harness (CEO): such a prototype belongs to the session of the task that builds the UI, when that suits, not to the planning session.
- Decided by the GM in the spec (confirmed with the spec PR): the AI prompt is in English only; a source filled from `{x_source}` sets the date of import; Paste from clipboard over a text asks *Replace the text?*; `{t}` is read as the title; `{x_video}` and other directives are not read.

## Tasks

Approved with the spec PR (CEO, 2026-12-07); each task in its own session and PR. T-092 and T-094 were moved here from [improvements.md](../improvements.md); T-097 covers the inbox ideas *Autofill of the song form from a ChordPro text*, *Detect the format of a text pasted into the empty Text field* (was T-078) and *Prompt for the user's own AI*.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-096 | Reader of the ChordPro header: `domain/song-header.js` reads the header fields and detects the format, reusing the one directive rule and the one chord pattern. Unit tests with every rule of *Header of a ChordPro text* and the contract's example | hard — a shared contract with the private scripts and the base of the next tasks | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m011), [ChordPro for Setlist](../../product/chordpro-contract.md) | done | [#160](https://github.com/besnik/setlist/pull/160) |
| T-097 | Autofill of the New song form: `domain/song-autofill.js` decides which fields a paste fills (never one changed by hand); the start block with both states, the "from text" marks, Undo paste and the date of import from an autofilled source. Unit tests of every rule of *Autofill*; e2e of pastes, a kept typed field, Undo paste, Discard changes and 320 px | hard — an open design choice settled in the spec, and the state of the form (filled by the app vs. typed) | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m011) | done | [#161](https://github.com/besnik/setlist/pull/161) |
| T-092 | **Paste from clipboard** and **Paste again**: the clipboard read only on the tap, *Replace the text?* over a text, calm messages for an empty clipboard and a refused or missing API. E2e in Chromium with clipboard permissions and a replaced `navigator.clipboard`; iPhone and Android checked by the CEO on a device | hard — a browser permission that behaves differently on iPhone and Android, a new component | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m011), [Start block (design)](../../product/specs/songs.md#start-block-of-the-new-song-form-m011) | done | [#162](https://github.com/besnik/setlist/pull/162) |
| T-094 | **AI prompt** window: the contract's prompt in a read-only box, Copy to clipboard ("Copied", a failure message with the prompt selected); the prompt in `domain/ai-prompt.js`, a unit test keeps it equal to the contract. E2e of open, copy, copy failure, Escape, Back, focus and 320 px | standard — the dialog and the clipboard pattern exist after T-092; the wording is settled in the contract | [Bringing songs in](../../product/specs/songs.md#bringing-songs-in-m011), [Start block (design)](../../product/specs/songs.md#start-block-of-the-new-song-form-m011), [ChordPro for Setlist](../../product/chordpro-contract.md) | done | [#163](https://github.com/besnik/setlist/pull/163) |

## End-of-milestone architecture check

Engineering lead, 2026-12-07: the structure holds — the new domain modules are pure and reuse the one directive rule and the one chord pattern; the wiring is in `ui/song-start.js` and `ui/ai-prompt.js`. No new tech debt. `ARCHITECTURE.md` got the missing modules (`ai-prompt.js`, and from earlier work `youtube.js`, `unreadable-chords.js`, `ui/unreadable.js`) and the clipboard rules in the close PR. One small cleanup (`song-header.js` reuses `NOTATIONS` of `songs.js`) goes into T-088 of M010, and T-089 says whether German spelled names change the format detection of a paste. To watch: `ui/song-start.js` (~260 lines) and `styles/song-form-screen.css` — split them with the next new way into the form.

## Out of scope

- A converter of "chords over lyrics" to ChordPro, and any fetching of songs from websites: the private scripts repository, not the app.
- A Web Share Target, a link that carries a song, `.cho` and `.txt` files for other apps.
- A starter pack of songs and the content strategy (inbox).

# ChordPro for Setlist — the song contract

- **Contract version:** 3 (M202, 2026-12: more chord shapes, labelled sections, the bridge, tab and grid blocks, and `{meta: …}` in the header are read)
- **Status:** approved (the CEO, with the M011 spec)

This document says which ChordPro text Setlist reads and what it does with each part. It is written for **anyone who makes songs for Setlist**: a person, an AI chat with the [AI prompt](#the-ai-prompt), or a script — above all the owner's private scripts that turn a song from a website, a photo or a PDF into ChordPro. It is self-contained: read it without the rest of this repository.

It lives in the public repository [besnik/setlist](https://github.com/besnik/setlist) at `docs/product/chordpro-contract.md`; read the latest version at https://raw.githubusercontent.com/besnik/setlist/main/docs/product/chordpro-contract.md. The rules of the app itself are in the product spec [songs.md](https://github.com/besnik/setlist/blob/main/docs/product/specs/songs.md) (*Song format*, *Bringing songs in*). Where this document and the spec disagree, the spec is right and this document is fixed.

## In short

- One song per text, UTF-8, lines end with `\n`.
- A **header** at the top: `{title}`, `{artist}`, `{key}`, `{x_notation}`, `{x_source}` — one directive per line. When the text is pasted into the **New song** form of Setlist, the header fills in the form fields.
- Then the **body**: lyrics with chords in square brackets right before their syllable (`[G]Amazing [C]grace`), verses and the chorus marked with directives.
- The whole text, header included, is saved as the song's text, exactly as written. Header directives are not shown on screen.

## Header: directive → New song form

The matrix of the song form. *Required* is what the contract asks of a generated song; the app itself fills nothing for a missing directive (the field stays empty or keeps its default).

| Directive | Required | Value | Form field | What the app does with it |
|---|---|---|---|---|
| `{title: …}` (short `{t: …}`) | yes | the song's title, at most 200 characters | **Title** | Fills Title. The song list is sorted and searched by it. |
| `{artist: …}` | when known | the artist or band, at most 200 characters | **Artist** | Fills Artist. Searched; shown under the title. A song without it shows "Unknown artist". |
| `{key: …}` | when known | the key, e.g. `G`, `Am`, `H`, `F#m`; at most 20 characters; written in the song's notation (`H` in a `german` song) | **Key** | Fills Key. Shown as the key chip; the starting point of transposing. |
| `{x_notation: …}` | yes | exactly `german`, `international` or `unknown` (letter case ignored) | **Notation** | Selects the Notation. Tells the app what `B` means: `german` — `H` is B, `B` is B flat (Slovak, Czech, German songbooks); `international` — `B` is B, `Bb` is B flat; `unknown` — nobody knows, chords are shown as written and not transposed. Any other value is ignored (the form keeps its default, `german`). |
| `{x_source: …}` | when from a website | the name of the website: the domain with its ending, e.g. `akordy.sk`, `supermusic.cz`; at most 100 characters; **no link** (no `https://`, no path) | **Source** | Fills Source and sets the date of import to the day the song is saved. Shown at the end of the song as "Source: akordy.sk", never as a link. Leave it out for a photo, a book or a song written by hand. |
| — (no directive) | — | — | **Format** | Selected by the app: `ChordPro` when the text has a chord in square brackets (`[G]`, `[Am7]`, not `[Verse 1]`) or a header directive of this table. A text that follows this contract is always ChordPro. |
| — (none on purpose) | — | — | **Text** | The whole pasted text, header included, exactly as written. |
| — (none on purpose) | — | — | **Video** | Not in ChordPro: the user adds a YouTube link in the app (decision of the owner, 2026-12-06). Do not write `{x_video}`. |
| — (none on purpose) | — | — | **Transposition** | Not in ChordPro: set in the app while playing. Write the chords as in the original; do not transpose. |

Rules of the header:

- A directive is a line of its own: `{name: value}`; spaces around the name and the value are ignored; the name ignores letter case (`{Title: …}` works).
- The **first** occurrence of a directive counts; a later one is ignored. Put the header at the top.
- `{meta: <name> <value>}` (ChordPro 6) counts as `{<name>: <value>}`, e.g. `{meta: artist Robert}` fills Artist; the first directive of a field counts, whichever form it has. `{meta}` with another name is ignored. Write the plain form; `{meta}` is only read.
- An empty value (`{key:}`) counts as missing.
- A value longer than its maximum still fills the field; the form then asks the user to shorten it before saving. Keep within the maximums.
- `x_` is the prefix ChordPro reserves for custom directives, so other ChordPro programs ignore `{x_notation}` and `{x_source}`.

## Body: what Setlist shows

Setlist reads a subset of [ChordPro](https://www.chordpro.org).

| Write | Meaning | Shown as |
|---|---|---|
| `[G]`, `[F#m7]`, `[H7]`, `[C/G]`, `[(D)]`; also `[CM7]`, `[A-7]`, `[C°]`, `[Cø7]`, `[C6/9]`, `[Cm7(b5)]`, `[B♭]`, `[Cm7-5]`, `[C^7]`, `[G7alt]` | a chord, right before the syllable it is played on: `Ama[C]zing` | the chord above its syllable, as written |
| `[N.C.]`, `[x2]`, `[%]` | no chord, a repeat | above the text, as written (not counted as a chord when the app selects the format) |
| `[G] [C] [D]` on a line of its own | an instrumental line | the chords in one row |
| `{start_of_verse}` … `{end_of_verse}` (short `{sov}` … `{eov}`) | a verse | numbered `1.`, `2.` … in the margin |
| `{start_of_chorus}` … `{end_of_chorus}` (short `{soc}` … `{eoc}`) | the chorus | `R:` in the margin |
| `{sov: 3a}`, `{soc: Ref.}`; also ChordPro 6 `{start_of_verse: label="Verse 1"}`, `{start_of_chorus label="Chorus"}` | a section with its own mark (its `label`) | the mark as written; other attributes are ignored |
| `{start_of_bridge}` … `{end_of_bridge}` (short `{sob}` … `{eob}`), `{sob: B}` | a bridge | in the margin, without a mark of its own unless it has a value; not numbered |
| `{chorus}` | "sing the chorus here" | only the mark `R:` on a line, not the chorus again |
| `{comment: Capo 2}` (short `{c: …}`); also `{comment_italic}` (`{ci}`) and `{comment_box}` (`{cb}`) | a note for the player: capo, repeats, tempo | a muted line (also for `{ci}` and `{cb}`: no italics, no box) |
| an empty line | a gap between verses | an empty line |
| `# …` at the start of a line | a note for the writer | not shown |
| `{start_of_tab}` … `{end_of_tab}` (short `{sot}` … `{eot}`), `{start_of_grid}` … `{end_of_grid}` (short `{sog}` … `{eog}`) | guitar tablature or a grid of chords | its lines exactly as written, in the monospaced font; nothing in it is read or transposed; a value is shown as a muted line above it |
| any other directive (`{subtitle}`, `{capo}`, …) | — | kept in the text, not shown |

Rules of the body:

- **Chords as in the original.** Do not transpose, simplify, "fix" or add chords; `H` stays `H`, `Ami` stays `Ami`. A song without chords in the original has no chords.
- **Lyrics as in the original.** Same language, spelling and diacritics; do not translate, correct or complete them.
- Sections do not nest. A section ends at its end directive, at the start of the next section, or with the song.
- The app shows a chord it cannot read (e.g. `CΔ7`, `Ch7`) with a warning; it is still kept.
- Use no other features (chord diagrams, several songs in one text): they are kept but not shown. Tabs and grids are shown as written, but never drawn or read.

## Limits

| What | Maximum |
|---|---|
| Title, Artist | 200 characters each |
| Key | 20 characters |
| Source | 100 characters |
| The whole text | 50 000 characters |

A character is a UTF-16 code unit (an emoji counts as 2).

## Example

```
{title: Amazing Grace}
{artist: Traditional}
{key: G}
{x_notation: international}
{x_source: example.org}

{start_of_verse}
[G]Amazing [G7]grace, how [C]sweet the [G]sound
That saved a wretch like [D]me
{end_of_verse}

{start_of_chorus}
[G]I once was lost, but [C]now am [G]found
{end_of_chorus}

{comment: Repeat 2×}
{chorus}
```

Pasted into the New song form, it fills Title *Amazing Grace*, Artist *Traditional*, Key *G*, Notation *International*, Source *example.org*, Format *ChordPro*, and the whole text into Text.

## Two ways into the app

1. **Paste:** copy the ChordPro text, tap **+** on the Songs screen and **Paste from clipboard** in the New song form (or paste into its empty Text field). One song at a time. This contract.
2. **Import a file:** a Setlist file (`.json`) with many songs, imported with *Import file*. Its format is [ADR P-0010](https://github.com/besnik/setlist/blob/main/docs/product/decisions/P-0010-setlist-file.md): the title, artist, key, notation, source and date of import are separate fields of each song there, and the header of the text is **not** read on import. A script that writes such a file fills those fields itself, with the same values as this table.

## The AI prompt

The New song form offers this prompt (*AI prompt*) to copy into an AI chat together with a photo, a screenshot, a PDF or the text of a song. It is the contract in words. The app holds the same text; a change of one is a change of the other, in the same pull request.

```
Convert the song in the attached photo, screenshot, PDF or text into ChordPro for the Setlist app.

Header — start with these lines, one per line; leave out a line whose value you do not know:
{title: <song title>}
{artist: <artist or band>}
{key: <key, e.g. Am — written like the chords of the song>}
{x_notation: <german, international or unknown>}
{x_source: <website name, e.g. akordy.sk>}

- x_notation: german when the song writes B natural as H (H, H7, Hm); international when it writes B natural as B and B flat as Bb; unknown when you cannot tell.
- x_source: only the domain of the website the song comes from, without https:// and without a path. Leave it out for a photo, a book or a PDF.

Body:
- Put every chord in square brackets right before the syllable it is played on: [G]Amazing [C]grace.
- Write the chords exactly as in the original (H stays H, Ami stays Ami). Do not transpose, simplify or add chords. If the original has no chords, write none.
- Copy the lyrics exactly: the same language, spelling and diacritics. Do not translate, correct or complete them.
- Mark verses with {start_of_verse} and {end_of_verse}, the chorus with {start_of_chorus} and {end_of_chorus}. Where the original only says to repeat the chorus (e.g. "Chorus", "R:", "Ref."), write {chorus}.
- Put notes such as "Capo 2" or "Repeat 2×" into {comment: …}.
- Use no other directives.

Answer with the ChordPro text only, in one code block, without any explanation.
```

## Changing the contract

The header is shared by the app and the scripts that make songs for it: changing a directive changes both. A change raises the contract version at the top, updates this document, the spec and the AI prompt in one pull request of this repository, and is then followed in the scripts.

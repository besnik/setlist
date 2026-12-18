# Songs

- **Status:** draft

<!-- Based on the CEO's prototype — see docs/product/design/prototype-reference.md. -->

## Purpose

The songbook: all the musician's songs with lyrics and chords in one place, quick to find and easy to read while playing.

## Behavior

### Song list

- Rule: the Songs screen lists all songs, sorted by title alphabetically, ignoring letter case; accented letters sort together with their base letter (`Čaj` between `Cabaret` and `Cesta`).
- Rule: each row shows the song title, the artist (or "Unknown artist" when empty) and, when the song has a key, the key as a small chip (e.g. `Am`).
- Rule: a long title or artist is shortened with an ellipsis on one line; the page never scrolls horizontally.
- Rule: the heading shows the number of songs, e.g. "4 songs" (singular "1 song").
- Rule *(T-150)*: given a search text, then the count reads how many songs match of all, e.g. "3 of 42"; clearing the field shows the total again ("42 songs").
- Rule: given the first start of the app, when the Songs screen opens, then it shows the sample songs (see *Sample songs*).
- Rule: tapping a row opens the song in the *Song view* (M003).
- Rule: the Songs screen has an Add button (+) that opens the song form (see *Manage songs*, M005).
- Rule: the Songs screen has no Play button; only a setlist is played (see [play-mode.md](play-mode.md#start-m007); CEO, 2026-11-30).

### Search

- Rule: a search field sits above the list. When the user types, the list is filtered immediately, without a submit button.
- Rule: a song matches when its title, its artist or *(M203)* one of its tags contains the typed text, ignoring letter case and accents (`piesen` finds `Pieseň`). Leading and trailing spaces are ignored. The key is not searched (CEO, 2026-11-30): it is one or two letters, so `G` would find every song with a `g` in its title; a filter by key may come later, as its own control.
- Rule: given a search with no match, then the list area shows "No songs match “<text>”" (the typed text without the spaces around it), the line "Search looks in titles, artists and tags." (M203; before: "titles and artists") and a Clear search button *(T-150)*; with a tag filter on, see *Song tags*. Clear search, or clearing the field, shows all songs again; Clear search puts the focus in the empty field.
- Rule *(T-150)*: in the rows of a search, the first place where the text matches the title and the artist is underlined (ignoring letter case and accents, as the search does).
- Rule: the search text is kept while the app stays open; it is not remembered after a restart.

### Sample songs

- Rule: the app contains seven public-domain sample songs with chords:

  | Song | Artist | Key | Format | Notation |
  |---|---|---|---|---|
  | *Amazing Grace* | Traditional | G | `plain` | `international` |
  | *House of the Rising Sun* | Traditional | Am | `plain` | `international` |
  | *Greensleeves* | Traditional | Em | `plain` | `international` |
  | *When the Saints Go Marching In* | Traditional | C | `plain` | `international` |
  | *A od Prešova* (Slovak folk song) | Traditional | as found in the sources | `chordpro` | `german` |
  | *Tichá noc* (Slovak words of *Silent Night*) | Franz X. Gruber, Joseph Mohr | as found in the sources | `plain` | `german` |
  | *Tancuj, tancuj, vykrúcaj* (Slovak folk song) | Traditional | as found in the sources | `chordpro`, numbered verses and its refrain as the chorus | `german` |

- Rule: the four English songs stay as they are (`plain`); the sample songs are a collection that grows over time.
- Rule: the three Slovak songs are written from at least two public sources each, checked against each other, and only in a version that is free to use (a folk song, or words whose author died more than 70 years ago or is unknown and old). The sample songs have no source (CEO, 2026-11-27, for *A od Prešova*), so the source line is tested with test songs.
- Rule: the sample songs are saved as songs on the very first start; from then on they are ordinary songs that can be edited and deleted (see *Manage songs*).

### Song view *(M003)*

A stage screen: one song full screen, read while playing. The controls follow the *one tap on stage* principle (see [design guidelines](../design/guidelines.md#principles)).

**Open and close**

- Rule: given the Songs screen, when the user taps a song row, then the Song view of that song opens, scrolled to the top.
- Rule: every song has its own address, `#/song/<song id>` (e.g. `…/app/#/song/sample-amazing-grace`). Given that address is opened or reloaded, then the Song view of that song shows.
- Rule: given an address with a song id that does not exist, then the Songs screen shows and the address becomes the Songs screen address (`…/app/`).
- Rule: the user closes the Song view with one tap on the close button (×), with the browser's Back button, with the Android back gesture, or with the Escape key on a keyboard (in full screen: a second Escape, see *Full screen*). All of them return to the Songs screen.
- Rule: given the Songs screen had a search text and was scrolled, when the user closes the Song view, then the Songs screen shows the same search text, the same filtered list and the same scroll position.
- Rule: given the Song view was opened directly by its address (no Songs screen before it), when the user taps ×, then the Songs screen shows (the app does not leave to the previous website).
- Rule *(M006)*: opened from any screen of the app, closing goes back to it, with its scroll position; opened directly by its address, × and Escape show the Songs screen. (A setlist's song opens in play mode, see [play-mode.md](play-mode.md).)
- Rule *(M006)*: the Song view has an Add to setlist button in the song header, at the end of the artist row after the key (T-151; see [setlists.md](setlists.md#add-to-setlist-from-a-song)).
- Rule *(M008)*: the Song view has a More button (⋯), last in the stage top bar (T-151), with *Export song*, *Print song* (M101) and *Full screen* (T-157) ([import-export.md](import-export.md#the-more-menu)).

**Content**

- Rule: the Song view shows the title, the artist ("Unknown artist" when empty), the key as a key chip (left out when the song has no key) and the song text.
- Rule: the song text keeps its lines and spaces as written, so a chord stays above the word it belongs to.
- Rule: a long line wraps onto the next line; the page never scrolls horizontally. How chords behave when a line wraps depends on the song's format (see *Song format*).
- Rule: a long title wraps; it is never shortened on the stage screen.
- Rule: the close button and the font size buttons stay visible at the top of the screen while the song text scrolls (except in full screen, see *Full screen*).

**Chord lines** (the `plain` format, see *Song format*)

- Rule: chord lines are shown bold in the chord color; all other lines are shown as lyrics.
- Rule: a line is a chord line when it contains at least one chord and every word on it is a chord or a bar mark. Words are separated by one or more spaces or tabs; a non-breaking space and the other Unicode spaces (as copied from a web page) count as spaces *(M202)*. Spaces at the start and end of the line are ignored. An empty line, or a line of only spaces, is not a chord line.
- Rule *(M202)*: a chord line may start with one **label**: a whole number followed by `.` (`1.`, `12.`), or one of these names, letter case ignored, optionally with a number right after it (`R1`, `Verse 2` is two words and not a label), and ending with `:` or `.:` or `.` — `R`, `Ref`, `Refr`, `Refrén`, `Refrain`, `Chorus`, `Verse`, `Sloka`, `Intro`, `Outro`, `Solo`, `Bridge`, `Mezihra`, `Medzihra`, `Předehra`, `Predohra`, `Dohra`, `Coda`, `Interlude`, `Instr` (e.g. `R:`, `Ref.:`, `Ref.`, `Intro:`, `Solo:`, `R2:`). The label is shown as written, like a bar mark: it is never moved, converted or marked as unreadable. Examples: `R: G C` and `1. G C` are chord lines; `Note: A` and `Sing: E` are lyric lines (not a label); `G R: C` is a lyric line (only the first word can be a label); `Intro:`, `R: |`, `1. x2` and `Intro: N.C.` are lyric lines (a label needs at least one chord after it). Accepted false positive: a lyric line `1. A` is a chord line, as a line `A` is.
- Rule: a chord is, in this order: a root `A`–`H` (`H` is the Central European name of B; `B` is also accepted); optionally `#` or `b` (or a German spelled name such as `Es` or `Fis` in place of the root and its sign, see *Chord notation*); any sequence (also none) of the qualities and extensions below, e.g. `m7`, `mi7`, `m7b5`, `7sus4`, `maj7`; optionally a slash and a bass note, which is a root with an optional `#` or `b` (`/G#`, `/Bb`, `/H`). Examples that are chords: `C`, `Am`, `Ami`, `Hmi`, `F#m`, `Bb`, `G7`, `Cmaj7`, `Dsus4`, `Asus2`, `Gadd9`, `Bdim`, `Caug`, `C+`, `Em7b5`, `E7/G#`, `D/F#`, `C/H`.
  - Qualities and extensions: `m`, `mi`, `min`, `maj`, `dim`, `aug`, `sus`, `add`, `+`, the numbers `2`, `4`, `5`, `6`, `7`, `9`, `11`, `13`, and `#` or `b` directly before a number (`7b9`, `7#5`).
  - Also *(M202, the shapes found on song websites)*: a capital `M` directly before a number for major (`CM7`, `CM9`); `-` for minor (`A-`, `A-7`); `°` for diminished and `ø` for half-diminished (`C°`, `C°7`, `Cø`, `Cø7`); `6/9` (`C6/9`, `Am6/9`); and at the end, before a slash bass note, one group of extensions in parentheses, separated by commas (`Cm7(b5)`, `A7(#9)`, `C(add9)`, `G7(b9,#5)`).
  - Also *(M202)*: the signs `♯` and `♭` mean `#` and `b` wherever those stand (`F♯m`, `B♭`, `E♭/G`, `7♭9`). They count the same for transposing, the chord notation and unreadable chords; a chord is shown as written, and a chord that is moved or converted is written with `#` and `b` (`B♭` +2 → `C`, `G7♭9` +2 → `A7b9`, `E♭/B` to German → `Eb/H`); a chord whose letters the conversion does not change stays as written (`F♯m` to German → `F♯m`).
  - A word that is only `-` stays a bar mark (`G - C` is three words: a chord, a bar mark, a chord). Accepted false positive: a lyric line made only of syllables such as `A- E-` is a chord line, as `E A` is; a line with any other word (`A- men`) stays a lyric line.
  - Also *(M202, T-173, the forms of the [ChordPro chord list](https://www.chordpro.org/chordpro/chordpro-chords/))*: `-` directly before a number for a flat, as `b` (`C7-5`, `Cm7-5`, `Dm7-5/G`, `G7-9`); `^` for major seventh (`C^`, `C^7`, `C^9`); `alt` for an altered dominant (`G7alt`). A `-` directly after the root stays minor (`A-7`, `C-7-5`), so `C7-5` is major and `Cm7-5` is minor.
  - Not chords (rare, accepted): `CΔ7` (a triangle for major), `Ch7` (an `h` for half-diminished; write `Cø7` or `Cm7b5`), `Co` (a letter `o` for diminished: `Co` is also a Czech word) and lowercase chords (`am`, `fis`). A line containing them is shown as a lyric line.
- Rule: bar marks are `|`, `||`, the repeat signs `|:` and `:|`, `%` (repeat the previous bar), `/`, `-`, a repeat count (`x2`, `2x`, `x3`, …) and `N.C.` (no chord). Also *(M202)*: a repeat count with `×` (`2×`, `×2`) or in parentheses (`(x2)`, `(2x)`, `(2×)`), and no chord written `NC`, `N.C` or `(N.C.)`. A line with bar marks only is not a chord line.
- Rule: a chord in parentheses, such as `(G)` or `(E7/G#)`, counts as a chord (an optional or passing chord); it is shown as written, with the parentheses. Parentheses around a word that is not a chord, such as `(chorus)`, make the line a lyric line.
- Rule: a lyric line whose words happen to look like chords only partly is a lyric line: `A man walks in` and `Am I wrong` contain words that are not chords.
- Rule: letter case matters. The root is an upper-case letter and the quality is written as listed (`Am`, `Ami`, `Cmaj7`), so lyric words such as `a`, `v`, `am`, `be` or `add` are never chords.
- Rule (accepted false positive): a lyric line made only of words that are chords, such as a line `A` or `Hm` or `E A`, is shown as a chord line. This is rare and harmless; a song where it matters can be written in `chordpro`.

**Font size**

- Rule: the Song view has two buttons, A− and A+. Each tap makes the song text 2 px smaller or bigger, from 12 px to 32 px; the default is 16 px.
- Rule: the font size changes the song text (lyrics, chords, section marks and comments) only; the title, the artist and the buttons keep their size.
- Rule: at 12 px A− is disabled, at 32 px A+ is disabled (shown faded, a tap does nothing).
- Rule: the chosen size is the same for all songs and is remembered on the device across closing the song, restarts of the app and updates.
- Rule: given the stored size cannot be read or is not a valid size, then 16 px is used. Given the browser does not allow storing it (e.g. private mode), then the buttons still work for as long as the app stays open.

**Columns on a wide screen** *(T-093)*

- Rule: on a wide screen the song text can be shown in several columns side by side, so a long song needs less scrolling. The user switches between **one column** and **columns** with the Columns button in the stage top bar. The default is one column.
- Rule: the choice is the same for all songs and is remembered on the device as the font size is: across closing the song, restarts of the app and updates; changed in play mode, it is changed for the Song view too. It is not on the Settings screen. Given the stored choice cannot be read or is not valid, then one column is used; given the browser does not allow storing it, then the button still works for as long as the app stays open.
- Rule: the Columns button is shown only when at least two columns of the shown song fit side by side at the current font size (see *Number of columns*). Otherwise it is hidden and the song is shown in one column; the stored choice does not change. It comes back as soon as two columns fit again (a wider window, a phone or tablet turned to landscape, a smaller font size, another song).
- Rule: the button is a toggle: given one column, a tap shows columns; given columns, a tap shows one column. The scroll position goes back to the top of the song.
- Rule (*Number of columns*): with columns chosen, the app shows as many columns as fit side by side in the width of the window, where one column is as wide as the **longest line** of the song at the current font size (a line as it is written, without wrapping), but never more columns than the song has blocks. The number changes on its own when the window, the font size (A− / A+) or the song changes.
- Rule: a **block** is a group of lines that stays together: a section of a `chordpro` song (a verse or a chorus, `{start_of_…}` to `{end_of_…}`), and any other group of lines between empty lines (in `plain` songs every block is such a group). A block is never split between two columns.
- Rule: the columns are about equally long. Given the song is longer than one screen even in columns, then the whole page scrolls down as with one column (the columns do not scroll on their own).
- Rule: the blocks run down the first column, then the second, and so on, in the order of the song.
- Rule: with columns the song header (title, artist, key, Add to setlist) and the source line stay as with one column: the header above all columns, the source line below them.

**Full screen** *(T-157)*

The Song view gets the full screen of play mode ([play-mode.md — Full screen](play-mode.md#full-screen-m201)), so a song opened from the Songs screen can use the whole window too: on a phone on its side, on a tablet on a music stand, on a laptop (CEO, 2026-12-16). It looks and works as in play mode, without what exists only in a setlist.

- Rule: the More menu of the Song view has an item **Full screen** ([import-export.md — The More menu](import-export.md#the-more-menu)). The stage top bar gets no button: on a phone it has no room next to More (see the [Song view screen](#song-view-screen-m003)).
- Rule: given full screen is off, when the user chooses Full screen in the More menu, then the menu closes, the stage top bar is hidden and the song text uses the whole height of the window. Instead of the bar, the Song view shows only the **Full screen** button in the top right corner, shown as on, over the song text, as in play mode. There are no Previous and Next buttons and no position (they belong to a setlist).
- Rule: full screen is turned on and off only by hand, as in play mode: given full screen is on, when the user taps the Full screen button, then full screen turns off and the bar comes back. Nothing shows the bar by itself (a tap on the song, a move of the mouse).
- Rule: given full screen is on, when the user presses Escape, then full screen turns off and the Song view stays; a second Escape closes the Song view as usual. An open transpose or unreadable chords panel closes with Escape first, as without full screen. The ×, the browser's Back and the Android back gesture close the Song view at once, also in full screen.
- Rule (focus): given full screen is turned on from the More menu, then the keyboard focus goes to the corner Full screen button; given it is turned off (the corner button or Escape), then the focus goes to the More button in the bar that comes back.
- Rule: in full screen, the song header stays as it is and scrolls with the text: the key chip (Transpose), the warning chip and *Add to setlist* are one tap away. Close, Edit, Columns, A−, A+ and More come back with the bar (a tap on Full screen, then the button). The columns of a wide screen stay as chosen.
- Rule: the choice is remembered on the device, like the font size, but **apart from play mode** (CEO, 2026-12-16: on stage play mode is wanted in full screen, a song looked up in the list not always): given full screen was on when the Song view was left, then the next song opened in the Song view (from the Songs screen, a search, a new or edited song, an address) opens in full screen, also after closing the app, a restart and an update. Turning full screen on or off in the Song view does not change play mode, and the other way round. *Reset data…* does not change it. Given the browser does not allow storage, the choice is kept while the app is open; given the stored value is damaged, full screen is off.
- Rule: full screen does not change the print ([Print a song](#print-a-song-m101)) and hides only the app's own bar, not the browser's.

**Transpose** *(T-098)*

The musician moves a song to another key (e.g. to fit a singer's voice) one semitone at a time, and all chords follow. Based on a throwaway prototype (CEO, 2026-12-06), see *Transpose panel* in the UX section.

- Rule: given a song with the notation `international` or `german`, then its key chip in the song header is a button with a small down arrow ("Transpose"), turned up while the panel is open. Tapping it opens the **transpose panel** in the song header, below the artist and the key; the panel pushes the song text down (it covers nothing), so the start of the song stays in sight while transposing. Tapping the key chip again (now with ▴) or the panel's **Done** button closes it.
- Rule: given a song without a key, then a plain pill "Transpose" stands in place of the key chip and opens the same panel; when the song is transposed the pill shows the shift instead, e.g. "+3".
- Rule: the panel has **−1** and **+1** (one semitone down or up), between them the result (see below), and below them **Reset to <original key>** and **Done**. Given the song has no key, or a key that cannot be read as a chord, then the button reads just "Reset". There is no way to pick a target key directly.
- Rule: every tap on −1, +1 or Reset is saved at once (the panel has no Save or Cancel; Done only closes it) and the song text, the key chip and the panel change at once. Reset is disabled when the song is not transposed.
- Rule: the **transposition** is a whole number of semitones from −11 to +11 (0 = as written). Given +11, a tap on +1 gives 0; given −11, a tap on −1 gives 0 (twelve semitones are the same key).
- Rule: the result in the panel reads "<original key> → <new key>" and below it "+3 semitones" (or "−2 semitones", "+1 semitone"); not transposed, it reads the key and "original key". Without a key, or with a key that cannot be read as a chord: only "+3 semitones" or "original key".
- Rule: given the song is transposed, then the key chip in the song header reads "<original key> → <new key>", e.g. `Am → Cm`, with a 1 px outline in the chord color, also when the panel is closed. Given the key cannot be read as a chord (e.g. `G dur`), then the chip shows the key as written and the shift, e.g. `G dur +2`.
- Rule: the panel is closed whenever a song opens (also after moving to another song in play mode); it is not remembered.
- Rule: the transposition is remembered with the song (see *Song format*): it stays across closing the song, restarts of the app and updates, it is the same in play mode, and it is in exported files and the backup ([import-export.md](import-export.md#the-setlist-file)). Given another player gets the song, Reset brings back the key as written.
- Rule: the transposition never changes the stored text, key or notation. The song form shows and saves the text and the key as written; saving the form keeps the transposition.
- Rule: every list keeps the key **as written**, without the transposition, in its key chip — the Songs screen, the Setlist screen, *Choose songs*, *Export songs* (CEO, 2026-12-06: the musician sees where a song was moved when it opens). Only the Song view and play mode show the transposition. The *Chord notation* setting (M010) applies to the lists too (see *Chord notation*).
- Rule: given a song with the notation `unknown`, then the key chip stays a plain chip (no arrow) and there is no Transpose pill: the app does not know what `B` means (ADR P-0008). A stored transposition of such a song is kept but not used; it is used again when the notation is set.
- Rule: a tap that leaves the transposition as it was saves nothing (Reset is disabled at 0, so every enabled tap is a change); a saved change updates the time of the song's last edit.
- Rule: given saving the transposition fails, then the failure message of *Save fails* shows and the song stays as it was before the tap.

**What transposing changes**

- Rule: given the transposition is 0, then the song is shown exactly as written (nothing is re-spelled).
- Rule: every chord moves by the same number of semitones: its root and the bass note of a slash chord; the rest stays (`F#m7/C#` +2 → `G#m7/D#`, `Am` +3 → `Cm`). A chord in parentheses keeps them (`(E)` +3 → `(G)`, in `chordpro` `[(D)]` +2 → `[(E)]`).
- Rule: in a `plain` song, only the words of chord lines (see *Chord lines*) change; in a `chordpro` song, only the chords in square brackets that match the chord pattern of *Chord lines*. Everything else is shown as written: lyrics, bar marks (`|`, `x2`, `N.C.`), directives, comments (also `Capo 2`), and chords the pattern does not know (`CΔ7`, `Ch7`).
- Rule (**the new key**): the key of the song moved by the transposition, always named from this table (one name for each of the 12 notes; the rest of the key text stays, so `Am7` +3 → `Cm7`):

  | Note | C | C♯/D♭ | D | D♯/E♭ | E | F | F♯/G♭ | G | G♯/A♭ | A | A♯/B♭ | B |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Major key | C | Db | D | Eb | E | F | F# | G | Ab | A | Bb | B |
  | Minor key | Cm | C#m | Dm | Ebm | Em | Fm | F#m | Gm | G#m | Am | Bbm | Bm |

  A key is minor when its root is followed by `m`, `mi` or `min` but not `maj`, or by `-` *(M202)* (`Am`, `Ami`, `Am7`, `A-7` are minor; `Cmaj7` and `CM7` are major). In a `german` song the table's `B` is written `H` and `Bb` is written `B` (see *notation*).
- Rule (**sharps or flats**): a note with two names (`A#` / `Bb`, `C#` / `Db`, `D#` / `Eb`, `F#` / `Gb`, `G#` / `Ab`) is written the way the new key is written: with flats in the keys F, Bb, Eb, Ab, Db and Dm, Gm, Cm, Fm, Bbm, Ebm; with sharps in all other keys of the table (C, G, D, A, E, B, F# and Am, Em, Bm, F#m, C#m, G#m). Example: a song in `G` +3 is in `Bb` and shows `Bb Eb F`; +4 is in `B` and shows `B E F#`. All moved chords of the song follow the same choice.
- Rule: given a song without a key (or with a key that cannot be read as a chord), then its **first chord** stands for the key: in a `plain` song the first chord of the first chord line, in a `chordpro` song the first bracket that matches the chord pattern; a slash chord counts by its root, and it is minor by the rule above. Given the song has no chord, nothing moves.
- Rule (**notation**): a `german` song stays German: the note B is always `H` and B flat is always `B`, in every key (`E A H` +1 → `F B C`; in a sharp key such as `H` major the note B flat is still `B`, never `A#`); the sharps or flats choice applies to the other four pairs, written with `#` or `b` (`C#`, `Eb`, `F#`, `Ab`). An `international` song writes B as `B` and B flat as `Bb` or `A#` by the choice. The key chip and the panel use the same names as the text.
- Rule (**with the chord notation of M010**): transposing works in the song's own notation; the display conversion of the *Chord notation* setting ([M010](../../plan/milestones/M010-chord-notation.md)) is applied afterwards to the transposed text, the key chip and the panel (the result and the Reset label).
- Rule: ambiguous chords are shown as written, not moved: `H` in an `international` song; `Bb` or `Hb` in a `german` song (as in the chord notation of M010).
- Rule: in a `plain` song a moved chord keeps the column where it starts, so it stays above its syllable; when it gets longer or shorter, the spaces after it take the difference, and at least one space stays between two chords (then the rest of the chord line moves right).
- Rule: German spelled names (`Es`, `Fis`) are chords (see *Chord notation*) and move like the others; the moved chord is written with letter names (`Es` +2 → `F`).
- Rule: with columns on a wide screen, the longest line is measured on the transposed text.

**Chords the app cannot read** *(T-101)*

The musician sees which chords the app cannot move, before playing a transposed song, and fixes them easily. Based on a throwaway clickable prototype (CEO, 2026-12-06), see *Unreadable chords* in the UX section.

- Rule: an **unreadable chord** is a chord that transposing leaves as written (see *What transposing changes*):
  - an **ambiguous** chord: in an `international` song, a chord whose root or bass note is `H` (also `H#`, `Hb`), e.g. `H`, `H7`, `Hm`, `E/H`; in a `german` song, a chord whose root or bass note is `B#`, `Bb` or `Hb`, e.g. `Bb`, `B#m`, `Hb7`, `F/Bb`;
  - in a `chordpro` song, the content of square brackets that is neither a chord of the pattern nor a bar mark (see *Chord lines*), e.g. `[CΔ7]`, `[Ch7]`, `[Intro]`. (German spelled names such as `[Fis]` are chords, see *Chord notation*.)
- Rule: a chord in parentheses counts by its content: `(H7)` in an `international` song is unreadable, `(D)` is not. Bar marks (`|`, `x2`, `N.C.`, …) are never unreadable.
- Rule: in a `plain` song only words of chord lines can be unreadable (a word outside the pattern makes its line a lyric line, see *Chord lines*, so there is nothing to mark).
- Rule: given a song with the notation `unknown`, then nothing is marked and there is no warning chip: the app does not read such a song at all.
- Rule: unreadable chords are marked whether the song is transposed or not (CEO, 2026-12-06: the musician finds them while preparing at home, not at the gig). A marked chord is shown as written, with a soft outline (see the UX section), in the Song view and in play mode. Lists never mark anything.
- Rule: given the song's key is ambiguous in its notation (e.g. `H` in an `international` song), then the key counts as one more item of the list in the panel (`Key H`); the key chip itself is not marked (its outline already means "transposed"). A key that is not a chord at all (e.g. `G dur`) is not counted: it is valid free text.
- Rule: in the Song view, given the song has at least one unreadable chord (or an ambiguous key), then a **warning chip** "⚠ <N>" stands in the song header right after the key chip (or the Transpose pill); N is the number of items of the list (each written form once: `H7` three times in the song counts as 1). Given there is nothing unreadable, there is no chip.
- Rule: tapping the warning chip opens the **unreadable chords panel** in the song header, below the artist and the key; it pushes the song text down. Tapping the chip again, or Escape inside the panel, closes it. The panel and the transpose panel are never open together: opening one closes the other.
- Rule: the panel shows:
  - the heading "<N> chords can't be transposed" ("1 chord can't be transposed");
  - the list: each unreadable chord as written, in the order of its first appearance in the song, then `Key <key>` when the key is ambiguous;
  - a hint by the reason: given at least one item is ambiguous, "In International notation H is not a note name." (an `international` song) or "In German notation B already means B flat." (a `german` song); otherwise "The app doesn't know these chords."; followed by "Fix them in Edit." when the switch below is not offered;
  - the buttons **Switch to German** (in an `international` song) or **Switch to International** (in a `german` song), and **Edit song**.
- Rule: the switch is offered only when, with the other notation, the song would have no unreadable chord and no ambiguous key (e.g. an `international` song whose only problem is `H` chords). Otherwise only **Edit song** is shown.
- Rule: tapping the switch saves the song's notation at once, without a question (as a tap on the transpose panel): the text, the key and the transposition stay as they are; the time of the last edit is updated. The song is shown with the new notation at once (moved by its transposition), the panel and the chip disappear and the focus moves to the key chip. The notation can be changed back in the song form.
- Rule: given saving the notation fails, then the failure message of *Save fails* shows and the song stays as it was.
- Rule: **Edit song** opens the song form, as the Edit button of the stage top bar does.
- Rule: the panel is closed whenever a song opens; it is not remembered.
- Rule: play mode marks the chords the same way, but has no warning chip and no panel (on stage there is no time to fix a song).
- Rule: the marks do not change the width or the position of anything: chords stay above their syllables, and columns on a wide screen count the same width.

**Video** *(T-095)*

At home the musician plays along with a recording of the song without leaving the app (CEO, 2026-12-06). Decision: [ADR P-0011](../decisions/P-0011-embedded-video.md).

- Rule: given a song whose *Video* field holds a YouTube link the app can read (see *Video link*), then the end of the Song view shows the **video block**, below the source line (below the song text when the song has no source). The source belongs to the text; the video is a separate piece of information after it (CEO, 2026-12-06).
- Rule: given the *Video* field is empty, or holds a text that is not a YouTube link the app can read (e.g. from a file), then the Song view shows nothing of the video: no block, no link, no message.
- Rule: the video block is a title row and below it a box in the 16:9 shape with a play button "Play video". The title row holds the light title **Video** and, at its right end, the **Open in YouTube** icon link (a small ↗ icon, no text: the visible text link under the box was easy to hit by accident while playing; CEO, 2026-12-08).
- Rule: when a song opens, nothing is loaded from YouTube: no player, no picture of the video. Only a tap on the play button loads the player in place of the box, at the same size, and starts the video where the browser allows it; where it does not (often on iPhone), the user taps the player's own play button once more.
- Rule: the player plays inline, inside the app, also on iPhone in the app added to the home screen (`playsinline=1`): it does not leave the app and goes to full screen only when the user taps the player's full screen button. The player's own controls (pause, seek, volume, full screen) are YouTube's; the app adds none.
- Rule: **Open in YouTube** (the icon link in the title row; its accessible name is "Open in YouTube") opens the video on YouTube in a new tab or in the YouTube app (`https://www.youtube.com/watch?v=<video id>`, `target="_blank"`, `rel="noopener noreferrer"`). It is always shown with the block, also when the player is loaded: some videos cannot be played embedded (the owner forbids it), and YouTube itself can slow a video down.
- Rule: given the device is offline when the song opens or goes offline before the tap, then the box shows "The video needs an internet connection." and the play button is disabled (shown faded, a tap does nothing). When the device is online again, the button works again without reopening the song. A player that is already loaded stays as it is when the connection drops (YouTube shows its own message). The browser can count a network without internet (e.g. a hotel login page) as online; then the player shows YouTube's or the browser's own error, and the *Open in YouTube* icon is the way out (accepted).
- Rule: the player is never remembered: closing the song, opening another song, saving the song form or reloading shows the box again, and a playing video stops when the Song view closes.
- Rule: transposing the song or switching its notation in the Song view leaves a loaded player alone: a playing video goes on.
- Rule: the video block does not change with the font size (A− / A+) and is not part of the columns on a wide screen: it stays below the source line, at most 360 px wide; with columns it is centered under them, as the whole page is.
- Rule: the video is never stored for offline use; the app's offline files do not change.
- Rule: given the song is opened in play mode, then the video block shows only when *Show videos in play mode* is on ([settings.md](settings.md#play-mode-t-095)); see [play-mode.md](play-mode.md#content).

**Screen stays on**

- Rule: given the browser supports it, while the Song view is shown the screen does not turn off or lock by itself.
- Rule: when the Song view is closed, the screen turns off again after the device's usual time.
- Rule: given the user switched to another app and comes back to the Song view, then the screen stays on again.
- Rule *(T-172)*: given the browser releases the lock while the Song view stays shown (e.g. battery saver), then the app asks for it again, so the screen stays on; if the browser refuses, the screen turns off as usual and no message is shown.
- Rule: given the browser does not support it, then the Song view works as usual and shows no message.
### Print a song *(M101)*

The song on paper (or as a PDF made by the system's print dialog), with its chords and lyrics, for a musician who plays from paper or hands a song to a friend. It prints one song; a setlist is not printed.

- Rule: the More menu of the Song view has an item **Print song** ([import-export.md — The More menu](import-export.md#the-more-menu)). Choosing it closes the menu and opens the system's print dialog for the song. The browser's own print command (Ctrl+P) on the Song view prints the same.
- Rule: the page holds the song as the Song view shows it now: the title, the artist, the key as plain text (the transposed key, as the key chip shows it, left out when the song has none) and the song text with its chords — transposed and in the chosen chord notation ([settings.md](settings.md#chord-notation-m010)), chords bold in black (the chord color is not used, CEO, 2026-12-11), so they are readable in black and white. The title, then the artist and the key on one line: `Percy Montrose · Key: C → D` (the transposed key as the chip shows it; see *UX and visual design — Print a song*).
- Rule: the page never holds the buttons and bars of the app, the video block, the source line, the warning of unreadable chords (an unreadable chord prints as a plain chord), any notice or reminder, or the update notice.
- Rule: a printed song is always dark on white, in whichever theme the app is shown ([settings.md — Theme](settings.md#theme-m101)).
- Rule: the print is compact, so that as much of the song as possible fits on one A4 sheet (CEO, 2026-12-11): the song text in 10 pt, in **two columns that fill one after the other** — a short song stays in the first column (the second stays empty), a longer one goes on in the second column and then on the next page.
- Rule: the font size of the screen (A− / A+) and the columns of a wide screen do not change the print: the size and the layout of the paper are fixed by the print design, and a long line wraps like on the screen (a column holds about 40 characters of a `plain` song).
- Rule: a section of the song (a verse, a chorus) is not split between two pages when it fits on one page; a longer song continues on the next page. How sections fall on pages is checked by hand on a real print preview; an e2e test checks the print styles (what is hidden, black on white).
- Rule: play mode, the Setlist screen and the other screens have no print item. Given Ctrl+P on another screen, then the browser prints that screen as it shows (the app does not change it).
- Rule: printing works offline and needs no network; nothing is sent anywhere by the app.

### Song format *(M004)*

How a song is stored and shown. Decision: [ADR P-0008](../decisions/P-0008-song-format.md). The user chooses the format by hand when entering a song (*Manage songs*), or the New song form selects it from a pasted ChordPro text (*Bringing songs in*, M011); import and export of songs: [import-export.md](import-export.md).

**Song header**

- Rule: a song has a title, an artist, a key, a text, and these header fields:
  - **Format:** `plain` ("chords over lyrics": a line of chords above each line of lyrics) or `chordpro` (chords in square brackets inside the lyrics, e.g. `[G]Amazing [C]grace`).
  - **Notation:** `international` (`B` is B, `Bb` is B flat), `german`, the Central European notation (`H` is B, `B` is B flat), or `unknown` (nobody knows; chords are shown as written).
  - **Transposition** *(T-098)*: a whole number of semitones from −11 to +11 that the Song view and play mode move the chords by (see *Transpose*); 0 when the song is not transposed. A missing value, or one that is not such a number, counts as 0.
  - **Source** (optional): the name of the website the song came from, as plain text — the domain with its ending, e.g. `akordy.sk` — and the date of import. There is no link to the original. A song typed in by hand has no source.
  - **Video** *(T-095, optional)*: a YouTube link to a recording of the song, kept as the user wrote it (see *Video* in the Song view and *Video link* in the song form). It belongs to the song whatever its format. It is not the source: the source has no link ([ADR P-0008](../decisions/P-0008-song-format.md)), the video is the user's own addition ([ADR P-0011](../decisions/P-0011-embedded-video.md)).
- Rule: the text is kept exactly as written; neither the format nor the notation ever changes it.
- Rule: lines end with a line break; `\r\n` and `\r` (Windows and old Mac line ends) count as one line break, in both formats.
- Rule: given a song whose format is missing or unknown, then it is shown as `plain` (nothing is lost: `plain` shows every line as written).
- Rule: given a song whose notation is missing or not one of the known values, then it counts as `unknown` (CEO, 2026-11-28: the app admits it does not know rather than guess `international`; a later notation setting or transposition does not convert such a song).
- Rule: the key is written in the song's notation (`H` in a `german` song).
- Rule: the notation tells the app what `B` means: transposition (T-098) moves the chords in it, and the *Chord notation* setting (M010) converts the chords of a song to the chosen notation for display (see *Chord notation*). With the setting *As written* (the default) chords are shown as written.

**`plain` format**

- Rule: shown in the monospaced font with the chord lines detected as in the Song view (*Chord lines*).
- Rule: a long line wraps; a wrapped chord line may no longer align with its lyrics (accepted; such a song can be written in `chordpro`).
- Rule: chord-line detection knows the letter names `A`–`H` with `#` or `b` (so `H`, `B`, `F#`, `Bb` in both notations) and the German spelled names `Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais` (see *Chord notation*). The sample songs use only letter names.

**`chordpro` format** — a subset of the open [ChordPro](https://www.chordpro.org) format.

- Rule: text in square brackets is a chord, e.g. `[G]`, `[F#m7]`, `[H7]`, `[(D)]`, `[N.C.]`. It is shown as written, above the text that follows it, in the chord color. Its content is not checked against the chord pattern.
- Rule: given `[` without a closing `]` on the same line, then the rest of the line is shown as lyrics, brackets included. An empty `[]` is not shown.
- Rule: the lyrics are shown in the body font; the brackets and the chords are not part of the lyric line.
- Rule: a chord inside a word stays above its syllable: `Ama[C]zing` shows `C` above `zing`.
- Rule: given a chord is wider than the syllable below it, then a small gap follows the chord, so two chords never touch or overlap; the syllable stays where it is and the rest of the word moves right.
- Rule: a line with chords only, such as `[G] [C] [D]`, shows the chords in one row with a gap between them.
- Rule: a line without chords has no chord row (it takes the height of one lyric line). The same holds for each wrapped row of a line: a row with no chord above any of its words has no chord row.
- Rule: a long line wraps between words. When it wraps, each chord stays above its syllable, and a word with chords inside it is not split. The page never scrolls horizontally: only a word (with its chords) wider than the whole line may wrap between its pieces, and a single piece wider than the line may break inside its text (both rare).
- Rule: an empty line keeps its height (a gap between verses).
- Rule: a directive is a line of the form `{name}` or `{name: value}` (spaces around it are ignored; the name ignores letter case):
  - `{start_of_verse}` or `{sov}` starts a verse, `{end_of_verse}` or `{eov}` ends it. `{start_of_chorus}` or `{soc}` starts the chorus, `{end_of_chorus}` or `{eoc}` ends it. Verses and the chorus are **sections**.
  - *(M202)* `{start_of_bridge}` or `{sob}` starts a bridge, `{end_of_bridge}` or `{eob}` ends it; a bridge is a section too. Its mark is its value (`{sob: B}` shows `B`); without a value it has no mark, only the margin (a mark of our own could be read as the chord `B`; CEO, 2026-12-16). A bridge does not count for the numbering of verses.
  - A section is marked by a short **mark** in a narrow margin on the left, level with the lyrics of its first line: verses are numbered automatically `1.`, `2.`, `3.` … in the order they appear; the chorus mark is `R:`. In a song with sections all lines start at the same place to the right of this margin, so the marks stand out like in a printed songbook (CEO, 2026-11-27, variant A of the preview). No other decoration (no border, no background).
  - A value replaces the mark, shown as written: `{sov: 3a}` shows `3a`, `{soc: Ref.}` shows `Ref.`. A verse with its own mark does not count for the numbering.
  - *(M202, ChordPro 6)* a directive may carry **attributes** after its name, `name="value"`, with or without the colon: `{start_of_verse: label="Verse 1"}`, `{start_of_chorus label="Chorus"}`. Only `label` is read: on the start of a section it is the value (the mark `Verse 1`); other attributes are ignored, and on any other directive the attributes change nothing. A value wholly in double quotes without `label=` is read without them (`{sov: "2"}` shows `2`).
  - `{chorus}` on its own line means "sing the chorus here": it shows only the chorus mark `R:` on a line of its own (or its value, `{chorus: Ref.}`), not the chorus text again.
  - Lines outside any section (e.g. an intro) have no mark; they also start to the right of the margin. A song without sections has no margin.
  - `{comment: …}` or `{c: …}` shows its value as a comment line (e.g. `Repeat 2×`, `Capo 2`), muted, without a chord row. The italic and boxed comments of ChordPro, `{comment_italic: …}` (`{ci: …}`) and `{comment_box: …}` (`{cb: …}`), are shown the same way, without italics or a box *(T-174)*.
  - *(M202)* `{start_of_tab}` or `{sot}` … `{end_of_tab}` or `{eot}`, and `{start_of_grid}` or `{sog}` … `{end_of_grid}` or `{eog}`, enclose a **tab block** (guitar tablature or a grid of chords): its lines are shown exactly as written, in the monospaced font, without a chord row. Nothing in it is read: square brackets, `#` lines and directives other than its end directive are text, and nothing is transposed, converted or marked as unreadable. A long line of it wraps (accepted, as in the `plain` format). A value of the start (`{sot: Intro}`) is shown as a comment line above the block. A tab block ends only at its own end directive (`{eot}` for a tab, `{eog}` for a grid; another end directive, a second start and a section directive inside it are its text) or with the song. It does not start or end a section: inside a section it belongs to the section, and a section open before it stays open after it. With columns on a wide screen it is kept whole. In a `plain` song these directives are ordinary lines, as every directive there.
  - Any other directive (e.g. `{title: …}`, `{key: …}`, `{tempo: …}`, `{start_of_intro}`) is kept in the text but not shown; the lines between an unknown start and end directive are shown as usual, without a mark.
- Rule: sections do not nest. A section ends at its end directive, at the start of the next section, or with the song. A start directive inside a section of the same kind is not shown and does not start a new one; an end directive without its start is not shown.
- Rule: a line that starts with `#` is a ChordPro comment for the writer and is not shown.
- Rule: a line that looks like a directive but is not closed with `}` is shown as lyrics.
- Rule: a directive line, a hidden directive and a `#` line take no space (they do not leave an empty line). A `{c:}` (also `{ci:}`, `{cb:}`) with an empty value is not shown.

**Source line**

- Rule: given a song with a source, then the end of the Song view shows a quiet line "Source: <source>", e.g. "Source: akordy.sk". The source is plain text, shown as written (spaces around it ignored); it is never a link, even when it looks like an address.
- Rule: given the source is empty or only spaces, then there is no source line.
- Rule: a long source wraps; it never widens the page.
- Rule: the date of import is stored but not shown.
- Rule: given a song without a source, then there is no source line.

### Chord notation *(M010)*

The musician reads chords in the notation they are used to, whatever notation a song was written in: a Slovak player sees `H` and `B`, an English one `B` and `Bb`. Scope and the CEO's agreements: [M010](../../plan/milestones/M010-chord-notation.md) (CEO, 2026-12-02). The setting itself is on the Settings screen ([settings.md — Chord notation](settings.md#chord-notation-m010)).

**What is converted**

- Rule: the *Chord notation* setting has three values: **As written** (the default), **International** and **German**. It only changes what is shown: the stored text, key, notation and transposition of a song never change, and the song form shows them as written.
- Rule: given *As written*, then every song is shown as written; German spelled names are chords (see *German spelled names*) and are shown as written too: `Es` is shown as `Es`.
- Rule: given *German*, when a song with the notation `international` is shown, then the letter `B` of its chords becomes `H` and the flat `Bb` becomes `B`, at the root and at the bass note of a slash chord; the rest of the chord stays. Examples: `B` → `H`, `Bm7` → `Hm7`, `B#` → `H#`, `Bb` → `B`, `Bbmaj7` → `Bmaj7`, `F/Bb` → `F/B`, `E/B` → `E/H`, `(Bb)` → `(B)`.
- Rule: given *International*, when a song with the notation `german` is shown, then `H` becomes `B` and `B` becomes `Bb`, at the root and at the bass note; the rest stays. Examples: `H` → `B`, `Hmi` → `Bmi`, `H#` → `B#`, `B` → `Bb`, `B7` → `Bb7`, `Bmaj7` → `Bbmaj7`, `G/H` → `G/B`, `(B)` → `(Bb)`.
- Rule: given a song whose notation is the chosen one (an `international` song with *International*, a `german` song with *German*), then its letter names are shown as written; only German spelled names are converted (see below).
- Rule: nothing else is re-spelled: the other letters and their `#` and `b` stay as written (`A#`, `Db`, `F#`, `Ab` in both notations). Only the letters `B` and `H` change, because only they mean different notes in the two notations.
- Rule: **ambiguous chords are shown as written** (CEO, 2026-12-02): the converter does not guess. These are the chords that transposing leaves as written ([Chords the app cannot read](#song-view-m003)): `H` with any accidental (`H`, `H7`, `Hb`, `E/H`) in an `international` song; `B#`, `Bb`, `Hb` (`Bb7`, `F/Bb`) in a `german` song. A slash chord with one ambiguous note is shown whole as written.
- Rule: given a song with the notation `unknown`, then it is shown as written whatever the setting: nobody knows what its `B` means (ADR P-0008). Its German spelled names are chords, also shown as written (although `Es` is not ambiguous, a song the app does not read is never converted, so it looks the same as with *As written*).
- Rule: words that are not chords of the pattern (*Chord lines*) are shown as written: lyrics, bar marks, directives, comments (`{c: Capo 2}`), and in a `chordpro` song the brackets with an unreadable content (`[CΔ7]`, `[Intro]`).
- Rule: the same conversion applies to the key: given the key can be read as a chord in the song's notation (see *Transpose*), then it is converted as a chord (`Hm` → `Bm`, `Bb` → `B`); otherwise it is shown as written (`G dur`, `H` in an `international` song).

**Where**

- Rule: every place that shows a song's chords or key follows the setting: the song text in the Song view and in play mode (both formats), the key chip in the Song view and play mode, and the key chip of every list — the Songs screen, the Setlist screen, *Choose songs* and *Export songs*.
- Rule: the transpose panel follows the setting too: the result ("Hm → Dm") and the Reset label ("Reset to Hm").
- Rule: these stay as written: the song form (the text and the key as stored), the list of the unreadable chords panel (its items are the chords the app cannot read, so it cannot convert them), exported files and the backup, and the search (which does not search keys).
- Rule (**with transposition**): transposing works in the song's own notation; the conversion is applied afterwards to its result (CEO, 2026-12-02; see *Transpose*). Example: a `german` song in `C` with `C F G` +3 is in `Eb` and shows `Eb Ab B` (German, as written by the transposer); with *International* it shows `Eb Ab Bb`, and the key chip `C → Eb`.
- Rule: in a `plain` song a converted chord keeps the column where it starts, so it stays above its syllable; when it gets longer (`B` → `Bb`) or shorter (`Bb` → `B`), the spaces after it take the difference and at least one space stays between two chords (then the rest of the chord line moves right) — the same rule as for transposing. In a `chordpro` song the chord row makes room as for any chord.
- Rule: with columns on a wide screen, the longest line is measured on the converted text.
- Rule: the marks of unreadable chords stay where they are: an ambiguous chord is not converted, so it is marked as written.
- Rule: a change of the setting shows on every screen shown after it, also on the screen the Settings screen goes back to: given the user changes the setting and taps Back, then the Songs (or Setlists) screen shows its key chips in the new notation, with its search text and scroll position as they were. A screen open in another tab shows the new setting when it loads again (the app has no sync between tabs).

**German spelled names**

- Rule: the German spelled names `Es`, `As`, `Des`, `Ges` (E flat, A flat, D flat, G flat) and `Cis`, `Fis`, `Gis`, `Dis`, `Ais` (C sharp, F sharp, G sharp, D sharp, A sharp) are roots of chords, whatever the setting and the song's notation. They can stand where a letter name with its `#` or `b` stands: as the root and as the bass note, with the same qualities and extensions, in parentheses. Examples that are chords: `Es`, `Fis`, `Fism`, `Fismi7`, `Cis7`, `Esmaj7`, `Gis/Dis`, `H/Fis`, `(As)`.
- Rule: letter case matters as for letter names: only the upper-case first letter (`Es`, `Fis`); `es`, `fis`, `ES` are not chords. Lowercase minor chords of some German songbooks (`fis` for F sharp minor) are lyrics.
- Rule: chord-line detection knows them: a line made only of chords and bar marks, some of them spelled names, is a chord line (`Es  B  Fis`). A line with any other word stays a lyric line (`Es ist ein Ros`, `As I was walking`).
- Rule (accepted false positive): a lyric line made only of words that are spelled names or chords, such as a line `As` or `Es`, is shown as a chord line, as `A` or `E A` already is; like any chord line it is also transposed and converted (a lyric line `Des` in a song transposed +2 shows `Eb`). Such a song can be written in `chordpro`.
- Rule: in a `chordpro` song `[Fis]` is a chord, not an unreadable one; a pasted text with such brackets counts as ChordPro for autofill ([Bringing songs in](#bringing-songs-in-m011)) as one with `[F#]`.
- Rule: shown as written with *As written* (and in songs with the notation `unknown`); with *International* or *German*, they are written with `b` and `#`: `Es` → `Eb`, `As` → `Ab`, `Des` → `Db`, `Ges` → `Gb`, `Cis` → `C#`, `Fis` → `F#`, `Gis` → `G#`, `Dis` → `D#`, `Ais` → `A#`; the rest of the chord stays (`Fismi7` → `F#mi7`, `Gis/Dis` → `G#/D#`). No other conversion applies to them (`Ais` stays `A#` also with *German*).
- Rule: they are transposed like letter names; a moved chord is written with letter names in the song's notation (`Es` +2 → `F`, `Fis` +1 → `G`).
- Rule: they are not ambiguous in either notation (`Es` is E flat in both).

### Manage songs *(M005)*

The musician's own songbook: type in or paste a song, save it, edit it, delete it — and after closing the app everything is still there. Decision on the storage: [ADR P-0009](../decisions/P-0009-song-storage.md). Scope and the CEO's agreements: [M005](../../plan/milestones/M005-manage-songs.md).

**Saved on the device**

- Rule: songs are saved on the device, in the browser's storage of the app. Given the user added, edited or deleted songs, when the app is closed and opened again (also after an update of the app), then the songs are exactly as the user left them.
- Rule: songs never leave the device; nothing is sent anywhere. *(T-095)* The one exception: when the user taps a song's video to play it, the player is loaded from YouTube, which then learns the video and the app's address — not the song or anything else stored ([ADR P-0011](../decisions/P-0011-embedded-video.md)).
- Rule: given the very first start (nothing stored yet), then the seven sample songs are saved as songs. From then on they are ordinary songs: they can be edited and deleted, and they never come back by themselves — not after the user deleted them, not after an update. They come back only when the user resets the data (*Reset data…* in [Settings](settings.md#reset-data-m009)) or when the browser's data of the app is cleared; the app then starts again as on the very first start.
- Rule: every song has an id made at random when it is added (it never changes, and songs from two devices never get the same id), and it remembers when it was added and when it was last edited. The sample songs keep their ids, so their addresses stay the same.
- Rule: the sample songs are saved as added and last edited at a fixed old time, 1 January 2000, not at the moment of saving (M104, [sync.md — Reset data and samples](sync.md#reset-data-and-samples)): so untouched samples never win over songs edited or deleted on another device. The edit form's id line of an untouched sample shows "added 1 Jan 2000".
- Rule: a new time of the last edit is always later than the stored one (at least 1 ms), even when the device's clock is behind; a deleted song leaves a deletion mark on the device with the time of the delete (M104, [sync.md — Merge](sync.md#merge)). Neither is shown.
- Rule: when a song is saved, the app asks the browser to keep its data for good (persistent storage), so the browser does not delete it when the device runs low on space. Whatever the browser answers, nothing is shown.
- Rule: given the browser does not allow storage at all (e.g. some private modes), then the Songs screen shows the sample songs and reading works as before; saving or deleting shows the failure message (see *Save fails*).
- Rule: given a stored song is damaged (a field has the wrong type or is longer than its maximum, or the id is missing), then it is left out of the app and stays in storage untouched; a warning is logged, without the song's content. Given only its format or notation is missing or not a known value, then the song is shown with the fallbacks of *Song format* (`plain`, `unknown`).

**Add**

- Rule: the Songs screen has an Add button (+). Tapping it opens the empty song form, address `#/new`, with the format `plain` and the notation `german` (the app's users are mostly Slovak and Czech musicians; CEO, 2026-11-28). A stored song without a valid notation counts as `unknown` (see *Song format*).
- Rule: given a title is filled in, when the user taps Save, then the song is saved and the Song view of the new song opens in place of the form. The form is not left in the history: Back, × and Escape in that Song view go to the Songs screen, as if the song had been opened from the list.
- Rule: when the user taps Cancel, the form closes without saving and the previous screen shows (see *Unsaved changes*).

**Song form** (one screen for add and edit)

- Rule: the form has these fields, in this order (a "character" in a maximum is one UTF-16 code unit, the length a browser counts — an emoji counts as 2):

  | Field | Kind | Required | Maximum | Notes |
  |---|---|---|---|---|
  | Title | one line | yes | 200 characters | |
  | Artist | one line | no | 200 characters | empty shows "Unknown artist" as before |
  | Key | one line | no | 20 characters | e.g. `Am` (shown muted in the empty field); written in the song's notation; not checked against the chord pattern |
  | Tags *(M203)* | a list of short texts | no | 10 tags of 30 characters | see *Song tags* |
  | Format | one of two | yes | — | "Chords over lyrics" (`plain`) or "ChordPro" (`chordpro`); chosen by hand, or selected by autofill in the New song form (M011) |
  | Notation | one of three | yes | — | "International — B, Bb" (`international`), "German — H, B" (`german`) or "Not sure — chords shown as written" (`unknown`); the stored values as in ADR P-0008; chosen by hand, or selected by autofill in the New song form (M011) |
  | Text | many lines | no | 50 000 characters | lyrics with chords; a song may have no text yet |
  | Source | one line | no | 100 characters | plain text, e.g. `akordy.sk`; a muted hint below the field: "Optional, e.g. the name of a website"; empty means no source |
  | Video *(T-095)* | one line | no | 300 characters | a YouTube link (see *Video link*); a muted hint below the field: "Optional, a YouTube link, e.g. https://youtu.be/…"; empty means no video |

- Rule: the text is saved exactly as typed or pasted: every space, tab, empty line (also at the start and the end) and character stays. Nothing in it is removed or replaced. The one exception is made by the browser in every text field: line breaks are saved as `\n` (a pasted `\r\n` becomes `\n`).
- Rule: when the song is saved, the one-line fields (title, artist, key, source, video) are cleaned: spaces at the start and the end are removed, a tab or a line break inside becomes one space, and invisible control characters are removed (the ASCII control characters, the zero-width space and the byte order mark, and the marks that change the text direction). Letters, accents, emoji and all visible characters stay.
- Rule: given the title is empty or only spaces, when the user taps Save, then nothing is saved, the message "Enter a title." shows below the title field and the field gets the focus.
- Rule: given a field is longer than its maximum (after cleaning), when the user taps Save, then nothing is saved and the field shows "Too long: 230 characters, at most 200." (with the field's numbers) below it; the first such field gets the focus. Typing and pasting are never cut off, so no text is lost silently.
- Rule: the format (two values) and the notation (three values) are radio choices; only those values can be chosen and saved. Given a song with the notation `unknown` (e.g. imported), then the edit form has "Not sure" selected.
- Rule: the text field uses the monospaced font and does not wrap lines (a long line scrolls sideways inside the field), so a line of chords stays above its lyrics while typing. The page itself never scrolls sideways.
- Rule: the form does not correct, capitalize or spell-check what is typed in the text, key, source and video (`Ami` stays `Ami`). The video field offers the keyboard for web addresses where the device has one.
- Rule: a source typed by hand does not set the date of import (a source filled from the `{x_source}` of a pasted text sets it, *Autofill*, M011; a song imported from a Setlist file keeps the date of the file, see [import-export.md](import-export.md#import)); editing a song keeps its date of import unchanged.
- Rule: two songs may have the same title and artist (versions of one song, a song from a friend); nothing warns about it.

**Video link** *(T-095)*

- Rule: the video field takes one YouTube link to one video. The app reads the **video id** from it: exactly 11 characters, each a letter `A`–`Z` or `a`–`z`, a digit, `-` or `_`. Only these hosts and paths are accepted (letter case of the scheme and the host does not matter, of the path and the id it does):

  | Host (exactly) | Path | Where the id is |
  |---|---|---|
  | `youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com` | `/watch` | the first `v` parameter of the query (`?v=<id>`), with any other parameters before or after it (`&t=42s`, `&list=…`, `&si=…`) |
  | `youtube.com`, `www.youtube.com`, `m.youtube.com` | `/shorts/<id>`, `/live/<id>`, `/embed/<id>` | the path segment after the prefix |
  | `youtu.be` | `/<id>` | the only path segment |
  | `youtube-nocookie.com`, `www.youtube-nocookie.com` | `/embed/<id>` | the path segment after `/embed/` |

  - The scheme is `https://` or `http://`, or none: a link without a scheme is read as if `https://` stood before it (`youtu.be/<id>` is fine).
  - A path form may end with one `/` (`/shorts/<id>/`); anything more after the id (`youtu.be/<id>/x`, `/shorts/<id>abc`) is not accepted. A query (`?si=…`, `?t=42`) and a fragment (`#…`) after the path are allowed and ignored.
- Rule: anything else is not a YouTube link the app can read, for example: another host (also a look-alike, `youtube.com.example.org`, or `www.youtu.be`); a YouTube address inside another address (`https://example.org/?u=https://youtu.be/<id>`); an address with a user name or a port (`https://youtube.com@example.org/…`, `https://youtube.com:443/…`); an id only in the fragment (`/watch#v=<id>`); a playlist, a channel or a search without a video; an id that is not exactly 11 such characters, also one written with `%` codes; a backslash in place of a slash (`https:\\youtu.be\…`); spaces or text around the link; any other scheme (e.g. `javascript:`, `data:`).
- Rule: given the stored video text is not a YouTube link the app can read (e.g. it came in a file), then the edit form shows it as stored, and Save shows "Not a YouTube link." until the user fixes or empties the field (on purpose: the form never saves a value it would not accept from typing, and the message shows the user why the song has no video).
- Rule: given the video field holds a text that is not a YouTube link the app can read, when the user taps Save, then nothing is saved, "Not a YouTube link." shows below the field and the field gets the focus (as for a too long field; the first field with a message gets the focus). An empty field is always fine.
- Rule: the link is saved as written (after cleaning); a start time (`t=`) or a playlist in it is kept in the field but not used: the video starts from the beginning (out of scope).
- Rule: to remove the video, the user empties the field and saves.

**Help next to a field**

- Rule: the labels Format and Notation each have a small "?" button. Tapping it opens a short explanation with an example (texts below); it closes with its Close button, with Escape or with a tap outside it. The form stays as it was.
- Rule: help for Format:
  - Title: "Format"
  - "**Chords over lyrics** — a line of chords above each line of lyrics, as on most song websites:" then the example `G           C        G` / `Amazing grace, how sweet`
  - "**ChordPro** — chords in square brackets, right before the syllable they belong to. Chords stay on their syllables when a line wraps on a small screen:" then the example `[G]Amazing [C]grace, how [G]sweet`
  - "In ChordPro, `{sov}` and `{eov}` mark a verse, `{soc}` and `{eoc}` the chorus, and `{c: Capo 2}` adds a comment."
- Rule: help for Notation:
  - Title: "Notation"
  - "Which letter means which chord in this song:"
  - "**International** — `B` is B, `Bb` is B flat. Used in English songbooks."
  - "**German** — `H` is B, `B` is B flat. Used in Slovak, Czech and German songbooks."
  - "**Not sure** — choose this when you do not know. Chords are always shown as written."
  - "The notation tells the app what `B` means when it transposes the song or shows its chords in the notation chosen in Settings."
- Rule: the help is plain text and examples written by us; the "?" button with its explanation is one component that takes its title and content from the screen that uses it.

**Edit**

- Rule: the Song view has an Edit button. Tapping it opens the song form filled with the song, address `#/song/<song id>/edit`.
- Rule: given changes, when the user taps Save, then the changes are saved, the time of the last edit is updated, and the Song view of the song shows the changes. The form is not left in the history: given Songs screen → Song view → Edit → Save, then ×, Escape or Back in the Song view go to the Songs screen (not to the song again).
- Rule: given no changes, when the user taps Save, then the Song view shows again and the time of the last edit does not change. The comparison is made after cleaning (a space added at the end of the title alone is no change).
- Rule: given an edit address of a song that does not exist (e.g. deleted), then the Songs screen shows and the address becomes the Songs screen address, as for an unknown song.
- Rule: the bottom of the edit form shows a muted line with the short id and the dates, e.g. `ID 3f2a91 · added 28 Nov 2026 · edited 2 Dec 2026`:
  - The short id is the first six characters of the id; an id that was not made at random (the sample songs) is shown whole, e.g. `ID sample-amazing-grace`.
  - Dates are in English, day, short month and year, in the device's time zone. "· edited …" is left out while the song was never edited after it was added.
  - Only the edit form shows this line: not the add form, not the Song view (it keeps only the source line), not the song list.

**Delete**

- Rule: the bottom of the edit form has a Delete song button in the danger color. Tapping it asks: title "Delete “<song title>”?", text "This cannot be undone.", buttons Cancel and Delete.
- Rule: Delete removes the song from the device and shows the Songs screen. Cancel (or Escape, or a tap outside the question) closes the question and leaves the form as it was.
- Rule *(M006)*: a deleted song is removed from all setlists too (see [setlists.md](setlists.md#deleting-a-song)).
- Rule: after a delete, the song is gone everywhere: an address of it (Song view or edit form, e.g. by Back) shows the Songs screen. There is no trash and no undo.
- Rule: given there are no songs at all, then the Songs screen shows "0 songs" and, instead of the list, the empty state "No songs yet" with the line "Add your first song, or import a file you exported before." and two buttons, Import file (as in the More menu) and Add song (opens the add form) *(T-150)*; also while a search text is typed.

**Unsaved changes**

- Rule: the form has unsaved changes when any field differs from what the form showed when it opened (for the add form: empty fields, `plain`, `german`). Typing and then removing the same text leaves no changes.
- Rule: given unsaved changes, when the user taps Cancel or presses Escape (with no question or help open), then the app asks: title "Discard changes?", buttons Keep editing and Discard. Keep editing (also Escape or a tap outside) closes the question and the form stays exactly as it was (the address stays the form's). Discard leaves the form without saving, as Cancel does.
- Rule: given no unsaved changes, leaving the form asks nothing; Escape (with no question or help open) then does what Cancel does.
- Rule: given unsaved changes, when the user reloads the page or closes the tab or window, then the browser's own question ("Leave site?") is shown, where the browser offers one (Safari on iPhone does not — accepted).

**Leaving by Back: a draft** *(M102)*

Why: Back simply goes back and nothing is lost; asking on Back needed timing code in the router, because browsers report quick Backs late or drop them (CEO, 2026-12-09). Never ask on Back again. The look: *Draft question* in the UX part.

- Rule: given unsaved changes, when the user taps Back, uses the Android back gesture, types another address or follows a link, then the form is left at once, without a question, to where the user was going, and its fields are kept as a **draft**. Nothing is saved to the song.
- Rule: given a help or a question is open, then Back closes it and leaves the form the same way (the draft is kept).
- Rule: there is at most one draft in the app: leaving another form by Back with unsaved changes replaces it.
- Rule: given a draft of a form, when the same form is opened again (Edit of the same song, or New song for a draft of the add form), then the form shows the draft's fields in place of the stored song (or the empty fields) and asks at once: title "Unsaved changes", text "You left this song with changes that are not saved yet." (the add form: "You left a new song that is not saved yet."), buttons Discard and Continue editing. Continue editing (also Escape, a tap outside) closes the question and the form keeps the draft's fields; Discard shows the stored song (or the empty add form) in the same form. Back while the question is open leaves the form; the draft is kept.
- Rule: the draft's fields count as unsaved changes: Cancel asks *Discard changes?* as above.
- Rule: the draft keeps the fields only: the add form's "from text" marks and the date of import that a Source filled from a pasted text sets are not kept (the Source is kept as typed). The start block shows the draft's text as a text typed by hand ("Song text in the form.", Paste again).
- Rule: the draft is gone after Save, Discard (in either question), Delete, or a form that is left with no unsaved changes; a draft of a song that no longer exists, or that was changed since the draft was kept (e.g. by an import), is gone too.
- Rule: the draft lives only while the tab is open (in memory): a reload or closing the tab loses it — the browser's own question before a reload or closing stays as above.
- Rule: play mode → Edit → Back shows play mode with the same song (as Cancel); the draft is kept.

**Save fails**

- Rule: given saving fails (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then the form stays open with everything typed, and a message shows at the top of the form: "Could not save the song. The device's storage is full or not available. Your text is still here — copy it somewhere safe." The message stays until the next Save; nothing typed is lost.
- Rule: given deleting fails for the same reasons, then the question closes, the form stays, and the message reads "Could not delete the song." with the same explanation.
- Rule: given the song was deleted in another tab while its edit form is open, when the user taps Save, then the song is saved again (nothing typed is lost).

**The app was updated in another tab**

- Rule: given the app is open in a tab and a newer version of the app that changes the stored data starts in another tab, then the old tab stops using the storage and shows a bar at the top: "The app was updated." with one button, Reload, which reloads the tab. An open form keeps its text on screen so it can be copied; a Save there fails with the message of *Save fails*. The same when a tab of the old version opens the storage only after the newer version did (the user's songs are never replaced by the sample songs).
- Rule: changes of the songs in another tab of the same version need nothing: each screen reads the songs when it opens (a song added in another tab shows in the list the next time the Songs screen opens).

**Security** — every field (title, artist, key, tags, source, video, text) is user input that may hold an attack.

- Rule: every field is shown as plain text everywhere — the Songs screen, the tag chips and suggestions (M203), the Song view in both formats (also chords and directives of a `chordpro` song), the source line, the form, the delete question: markup such as `<b>`, `<script>…</script>` or `<img src=x onerror=…>` shows exactly as typed, and nothing in it runs or changes the look.
- Rule: the text is saved as written; there is no "sanitizer" that removes characters. Safety comes from showing every value as text (only the safe rendering writes HTML into the page).
- Rule: each field is checked for its type and its maximum length when it is saved and again when it is read from storage (the video field is checked to be a YouTube link only in the form: a stored text that is not one is kept, and the Song view shows no video for it); the format and the notation take only their allowed values (see *Saved on the device* for what happens to a damaged song).
- Rule: as a second line of defense, the app runs only its own scripts: a Content Security Policy forbids scripts from other sites, inline scripts and plugins.
- Rule *(T-095)*: the video player and the *Open in YouTube* link are built only from the video id read from the field (see *Video link*), never from the stored text: whatever the field holds, nothing typed gets into an address or an attribute of the page. The Content Security Policy allows frames from one site only, `https://www.youtube-nocookie.com`; the player gets only the permissions it needs (autoplay, encrypted media, picture in picture, full screen) and sends only the app's origin as the referrer ([ADR P-0011](../decisions/P-0011-embedded-video.md)).

**Good to know**

- Rule: the songs live only on this device and in this browser; *Back up everything* in the More menu of the Songs screen ([import-export.md](import-export.md#back-up-everything), M008) writes them to a file — keep a recent backup somewhere else. On iPhone, Safari and the app on the home screen keep separate songs, and Safari may delete the data of a website not added to the home screen after about seven days without use ([install-offline.md](install-offline.md#good-to-know-affects-m005-and-m008)). The README says so; the app shows nothing about it.

### Bringing songs in *(M011)*

Songs come mostly from outside the app (a website, a photo, a PDF); the user gets them into a ChordPro text with an AI chat or with scripts, and the New song form fills itself in from that text. Scope and the CEO's agreements: [M011](../../plan/milestones/M011-bringing-songs-in.md). The header that fills the fields is a contract with whoever makes the songs: [ChordPro for Setlist](../chordpro-contract.md). The app does not convert "chords over lyrics" to ChordPro and does not fetch songs from websites (golden principle *The app shows and plays*); it only reads the text it is given.

**Start block** *(T-092, T-094)*

Pasting is the main way to a new song, so the empty form opens with it (variant C of a clickable prototype, chosen by the CEO, 2026-12-07; not a card with numbered steps and not a row of two buttons: both made pasting look like one option among the fields).

- Rule: the New song form (`#/new`) starts with the start block, above the Title field. It has two states, by the Text field:
  - **Paste area** — while the Text field is empty (or holds only spaces and line breaks): the heading "Paste a song", the text "Copy a ChordPro text, then paste it here. The fields fill in by themselves.", the button **Paste from clipboard**, the status line (empty until there is a message), and a link-styled button **No ChordPro yet? Use the AI prompt** that opens the *AI prompt* window. Below the area a muted line "or fill in the song by hand".
  - **Result line** — once the Text field has text: one line with the status (*Autofill*) and on its right one link-styled button: **Undo paste** right after a paste that ran autofill (see *Undo paste*), otherwise **Paste again** (*Paste from clipboard*, which then asks *Replace the text?*). A text typed by hand shows the status "Song text in the form.".
- Rule: the block switches to the result line as soon as the Text field has text, by a paste or by typing, and back to the paste area when the Text field is emptied.
- Rule: the block is only in the New song form: not in the edit form, not on the Songs screen, not in a More menu (CEO, 2026-12-07). Paste from clipboard and the AI prompt have no other entry.
- Rule: the block is part of the form, not a field: it adds nothing to the song and does not count as an unsaved change.

**Header of a ChordPro text** *(T-096)*

- Rule: the header is read from these directives of the text (a directive is a line `{name: value}` as in *`chordpro` format*; the name ignores letter case, spaces around the value are ignored):

  | Directive | Field | Read as |
  |---|---|---|
  | `{title: …}` or `{t: …}` | Title | the value as written |
  | `{artist: …}` | Artist | the value as written |
  | `{key: …}` | Key | the value as written |
  | `{x_notation: …}` | Notation | `german`, `international` or `unknown` (letter case ignored); any other value gives no field |
  | `{x_source: …}` | Source | the value as written |

- Rule: the first line with a directive counts; a later one of the same name is ignored. A directive anywhere in the text counts (the contract puts them at the top).
- Rule *(M202, ChordPro 6)*: `{meta: <name> <value>}` counts as `{<name>: <value>}` for the directives of the table, e.g. `{meta: artist Robert}` fills Artist; the name ignores letter case, one or more spaces stand between the name and the value. The first directive of a field counts, whichever form it has. `{meta}` with another name gives no field.
- Rule: an empty value (`{key:}`, `{key: }`) gives no field. A value is not checked against the field's maximum here: a too long value fills the field and the form's Save shows "Too long: …" as for typing (nothing is cut off silently).
- Rule: a text without these directives gives no field. Any other directive gives no field (e.g. `{subtitle}`, `{capo}`, `{x_video}`).
- Rule: **the format** of a text is `chordpro` when the text has a chord in square brackets — text in brackets that the chord pattern of *Chord lines* reads as a chord, also in parentheses (`[G]`, `[Am7]`, `[F#m/C#]`, `[(D)]`) — or a header directive of the table above (also one with an empty or unknown value: it is still a header line). Otherwise the text gives no format (`[Verse 1]`, `[Refrén]` or `[x2]` alone do not make a text ChordPro). The text is never detected as `plain`: "chords over lyrics" is the form's default.
- Rule: the header directives stay in the text; the Song view does not show them (as every directive other than the sections and comments, *`chordpro` format*).

**Autofill** *(T-097)*

- Rule: autofill runs when a text is pasted into the Text field and the pasted text becomes the **whole** text: the field was empty (or held only spaces and line breaks), or all of its text was selected and the paste replaced it. Any way of pasting counts — the paste command or shortcut, the keyboard's clipboard suggestion on a phone, dropping a text into the field — and *Paste from clipboard*. It runs once, on the paste; typing runs nothing, and a paste into a part of a text (at the cursor or over a part of it) only pastes, as in any text field. So a second song text pasted over the whole first one fills the fields again.
- Rule: autofill fills a field from the header of the pasted text (or selects the format) only when the field is **empty** or **was filled by autofill** and the user has not changed it since. A field the user typed in, and a format or a notation the user chose by hand, never change. The defaults of the add form (`plain`, `german`) count as not chosen by hand — unless the user tapped one of them (a tap on the choice already selected is a choice by hand too).
- Rule: given a field that autofill can fill but the header has no value for it, then the field stays as it is.
- Rule: after a paste that runs autofill, the status of the start block's result line says what happened:
  - "Text pasted. Filled in: Title, Artist, Key, Format, Notation, Source." — the fields that changed, in the form's order (only those);
  - "Text pasted. Nothing to fill in." — when no field changed.
  It is read out by a screen reader (polite: one status element is kept in the page through both states of the block and only its text changes, so the first message is heard too). After a paste in the Text field the focus stays there; after *Paste from clipboard* it goes to the Title field (the button is gone with the paste area).
- Rule: every field autofill filled is marked **"from text"** (CEO, 2026-12-07, from the clickable prototype), also when the text only confirmed the value it had (e.g. the default `german`): a text field tinted with an accent border, the chosen row of a format or notation tinted, and the muted-accent words "from text" below the field (a screen reader reads them as the field's description). The mark goes when the user changes the field by hand, and with *Undo paste* (the fields come back unmarked as they were); a new paste marks the fields it fills. The edit form has no marks.
- Rule: the filled fields are ordinary fields: the user corrects or empties them, or taps Cancel.

**Undo paste** *(T-097)*

- Rule: right after a paste that ran autofill, the result line offers **Undo paste**. Tapping it puts the whole form back as it was just before the paste: the Text, every field autofill changed, the format and the notation, and which fields count as filled by autofill. With an empty Text the block shows the paste area again; the focus goes to *Paste from clipboard* (or, after Undo of a text that replaced an earlier one, to *Paste again*).
- Rule: *Undo paste* is offered only until the next change of the form: once the user types in any field or chooses a radio, it becomes *Paste again* (an undo then would throw away what was typed). There is one step of undo, not a history.
- Rule: the device's own undo in the Text field works as for any paste; it changes only the Text, not the filled fields.
- Rule: fields filled by autofill, and the pasted text, are unsaved changes like typed ones (*Unsaved changes*): Cancel after a paste asks *Discard changes?*.
- Rule: given Source was filled by autofill and still holds a value at Save, then the song's date of import is the day of saving (a source typed by hand still sets no date, *Song form*).
- Rule: the edit form has no autofill: a paste there only pastes.

**Paste from clipboard** *(T-092)*

- Rule: when the user taps *Paste from clipboard*, the app reads the text of the clipboard (the browser may show its own Paste bubble or ask for permission first; the app reads only after the tap, never on its own).
- Rule: *Paste from clipboard* (in the paste area) and *Paste again* (in the result line) do the same.
- Rule: given the Text field is empty (or holds only spaces and line breaks), then the clipboard text is put into it and autofill runs as for a paste.
- Rule: given the Text field has text, then the app asks first: title "Replace the text?", text "The song text you have will be replaced by the pasted one.", buttons Cancel and Replace. Replace puts the clipboard text in place of the text and autofill runs as for a paste into an empty field; Cancel (or Escape, a tap outside, Back) leaves the form as it was. With Cancel the focus returns to *Paste again*; with Replace it goes to the Title field.
- Rule: the clipboard text is put in exactly as read (the rules of *Song form* for the text hold: nothing is cleaned or cut).
- Rule: given the clipboard is empty or holds only spaces and line breaks, then nothing changes and the status reads "The clipboard is empty. Copy the song text first."
- Rule: given the browser does not give the text (permission refused, the API missing, any error — also when the user dismisses the iPhone's Paste bubble, which the app cannot tell from a refusal), then nothing changes and the status reads "The clipboard was not pasted. Tap again, or paste the text into the Text field." (calm on purpose: often the user only changed their mind).
- Rule: the messages of the status are muted text, not errors of a field; they do not block Save.

**AI prompt** *(T-094)*

- Rule: *AI prompt* opens a window (the dialog component) with:
  - the title "AI prompt";
  - the text "Copy this prompt into an AI chat together with a photo, a PDF or the text of a song. Then copy the AI's answer and tap Paste from clipboard.";
  - the prompt, in a read-only box that can be selected and scrolled;
  - two buttons: **Copy to clipboard** and **Close**.
- Rule: the prompt is the text of [*The AI prompt* in ChordPro for Setlist](../chordpro-contract.md#the-ai-prompt), word for word, in English only (AI chats understand English; the song stays in its own language). A change of the prompt changes the contract in the same PR.
- Rule: *Copy to clipboard* writes the prompt to the clipboard; the button then reads "Copied" for 2 seconds, and a screen reader hears "Copied". The window stays open.
- Rule: given copying fails (permission, the API missing, any error), then the text under the box reads "Could not copy. Select the prompt and copy it by hand." and the whole prompt is selected in the box.
- Rule: Close, Escape, a tap outside and Back close the window; the form stays as it was, and the focus returns to *AI prompt*.
- Rule: the prompt is plain text written by us; nothing of the user's songs is in it, and nothing is sent anywhere — the user carries it to an AI chat.

### Songs from the wild *(M202)*

Songs a musician finds on websites, in files and from an AI chat come into the app correctly, or the app shows clearly what it cannot read — never silently wrong. Scope and the CEO's agreements: [M202](../../plan/milestones/M202-import-testing.md). The rules that M202 adds stand in their places above (*Chord lines*, *`chordpro` format*, *Header of a ChordPro text*) and in [import-export.md — A song text](import-export.md#a-song-text-m202); this section holds what a text can show and the known limits.

**What a wrong result is** (CEO, 2026-12-16)

- **Silently wrong** — never accepted, fixed or turned into a known limit with a visible sign: a chord above the wrong syllable, a lost line, chords taken for lyrics (not moved, not converted, not in the chord color), lyrics taken for chords, a header value in the wrong field, a directive shown as lyrics.
- **Shown, but worse** — fixed when it is common: a section without its mark, a tab in the body font.
- **Not supported** — a known limit below; where the app can see it, it shows it (the unreadable chords warning).

**Known limits** (the app does not read these; accepted, CEO 2026-12-16)

- Rule: in a `chordpro` text, a section name in square brackets (`[Verse 1]`, `[Chorus]`, the style of some websites) is shown as an unreadable chord above an empty line and counted by the warning chip. Written as `{start_of_verse: Verse 1}` it is a section.
- Rule: lowercase chords (`[am]`, `fis`) are not chords; a text whose only brackets hold them is not detected as ChordPro, and next to real chords in a `chordpro` text they stay unreadable and the warning chip counts them.
- Rule: a label without its `:` or `.` (`Intro G C D`, `Ref G C`) makes a lyric line.
- Rule: a section of another kind (`{start_of_intro}`, `{start_of_part}`) is shown without a mark.
- Rule: `{subtitle}` and `{st}` do not fill Artist (a subtitle is not always the artist); chord diagrams (`{define}`, `{chord}`) are not drawn.
- Rule: the notation is never guessed: a text without `{x_notation}` keeps the form's choice (`german` by default).
- Rule: one text is one song; a text with several `{title}` lines gives one song with the first title.
- Rule: the app reads ChordPro as [the ChordPro site](https://www.chordpro.org/chordpro/chordpro-introduction/) defines it and the common clean form of chords above lyrics; it does not repair damaged or off-format copies (CEO, 2026-12-17: "we cannot support every combination in the world"). What follows is that rule applied.
- Rule: a text whose lines all start with `#` is a comment in ChordPro (`#` lines are ignored by the format) and in the app a text of lyrics; the chord lines in it are not read.
- Rule: a chord line with a remark after the chords (`F5...`, `[Repeat 2x]`) or a legend of fingerings (`A - x0222x`) is a lyric line, as is a line of ASCII tablature (`e|---0---|`) or a marker such as `>Riff E`; none of these is read, moved or put in the monospaced font.
- Rule: a damaged copy is read as it stands: chords written together (`CGD`) or joined by a comma (`Fmi,D`) are one unreadable word and the line is a lyric line; a plain text with one stray bracketed chord (a leftover of a web page) is detected as `chordpro`, and its chord lines are shown as lyrics.
- Rule: several chords in one bracket (`[Emi, Ami, D, G]`) are one unreadable chord, counted by the warning chip; ChordPro does not define it. `N.C./B` is unreadable too.
- Rule: in German notation (the default), `Bb` is not a chord (a B flat is written `B`); the unreadable chords warning shows it, and the notation is never guessed (above).
- Rule: the chords that a report lists for a `plain` text include its bar marks (`/`, `-`, `|`, `N.C.`) and repeat marks (`22444x` looks like `2x`); they are never moved or counted as unreadable, so this changes no result in the app.

### Song tags *(M203)*

A musician with a long songbook groups songs by short labels (*folk*, *Christmas*, *slow*) and finds them by a tag: on the Songs screen, in the song picker of a setlist and in the search. Used at home and at rehearsals, when a setlist is put together; not on stage. Scope and the CEO's agreements: [M203](../../plan/milestones/M203-tags.md) (CEO, 2026-12-17).

**What a tag is**

- Rule: a tag is a short free text on a song. A song has **0 to 10 tags**; a tag is **1 to 30 characters** long (counted as the other fields). There is no fixed list of tags, no colour, no icon and no tag inside a tag.
- Rule: a tag is cleaned as a one-line field (see *Song form*), and in addition every run of spaces inside it becomes one space (`slow   dance` → `slow dance`). A tag that is empty after cleaning is no tag.
- Rule: **two tags are the same tag** when they are equal ignoring letter case and accents, as the search compares (`Folk`, `folk` and `FOLK` are one tag; `ľudovky` and `ludovky` are one tag). A song never has the same tag twice: of two such tags on one song only the first is kept.
- Rule: a song's tags are kept **sorted** as the songs are (by letters, ignoring letter case; accented letters with their base letter), on save and wherever they show. The order in which they were added does not count.
- Rule: when a tag is added in the song form and the songbook already has the same tag on another song, the tag gets the spelling already used (typing `folk` when songs have `Folk` adds `Folk`), so one tag does not become two spellings. A tag that comes in by an import or a sync keeps its spelling as in the file.
- Rule: given the songbook has the same tag in several spellings (e.g. `Folk` from a friend's file and `folk` of your own), then everywhere the app lists the songbook's tags (the filter, the suggestions) it is **one tag**, shown with the spelling used by the most songs (a tie: the spelling that sorts first). Each song keeps and shows its own spelling.
- Rule: tags are content of the song, as the title or the text: an edit of the tags is an edit of the song (the time of its last edit changes), and tags travel with the song in an export, an import, the backup and sync ([import-export.md](import-export.md#the-setlist-file), [sync.md](sync.md#merge)).

**Tags in the song form**

- Rule: the song form has a field **Tags** after Key (the look: *UX and visual design*, chosen from the prototype of T-178). It shows the song's tags as chips, each with a remove button (×, name "Remove tag <tag>"), and an input "Add a tag" with an **Add** button next to it (so a tag can be added by mouse or touch alone, without knowing about Enter; CEO, 2026-12-18).
- Rule: when the user types in the input and taps Add, presses Enter, types a comma, or chooses a suggestion, then the tag is added to the song (cleaned, in its sorted place) and the input is emptied. A tag the song already has (the same tag, see above) is not added again; the input is emptied all the same.
- Rule: while the user types, the app suggests the songbook's tags that contain the typed text (ignoring letter case and accents), at most 6, sorted, without the tags the song already has. With an empty input and the input focused, it suggests the songbook's tags used most (at most 6), so a common tag is one tap away. A tap on a suggestion adds it. Given the songbook has no tags, nothing is suggested.
- Rule: tapping × on a chip removes the tag from the song (not from other songs).
- Rule: Add and a suggestion leave the focus in the input (on a phone the keyboard stays open for the next tag); after × the focus goes to the next chip's ×, else the one before, else the input.
- Rule: given a text is left in the input, when the user taps Save, then it is added as a tag first (nothing typed is lost) and then the checks below apply.
- Rule: given the song would have more than 10 tags, when the user adds one, then it is not added, the input keeps the text and "At most 10 tags." shows below the field; Save with more than 10 (e.g. from the left text) shows the same message and saves nothing.
- Rule: given a tag longer than 30 characters (after cleaning), when the user adds it or taps Save, then it is not added (Save: nothing is saved), the input keeps the text and "Too long: 34 characters, at most 30." shows below the field. Typing is never cut off.
- Rule: the tags count for *Unsaved changes* and are kept in a draft (*Leaving by Back: a draft*) as the other fields; a change of their order alone is no change (they are sorted). A text left in the input that Add would take counts too (Cancel asks first) and goes into the draft as a tag.
- Rule: the input does not correct, capitalize or spell-check what is typed (as the key).

**Tags in the Song view**

- Rule: given a song with tags, then the Song view shows them in a quiet row below the artist row (the look: *Song view screen*): at most 3 tags, the rest behind a pill "+N"; a tap on "+N" shows all of them. A song without tags has no row.
- Rule: a tap on a tag opens the Songs screen **filtered by that tag**, with an empty search text (*Filter by a tag* below). Back returns to the Song view.
- Rule: play mode does not show tags (a stage screen; CEO, 2026-12-17). Print does not print them.

**Filter by a tag (Songs screen)**

- Rule: given at least one song has a tag, then the Songs screen shows a **row of tag chips** below the search field: every tag of the songbook once (see *same tag*), sorted. Given no song has a tag, there is no row.
- Rule: tapping a chip turns the filter on: only the songs with that tag show, and the chip is marked as on (pressed). At most **one** tag is on at a time: tapping another chip moves the filter there; tapping the chip that is on turns the filter off.
- Rule: the filter and the search text work together: a song shows when it has the tag **and** matches the text.
- Rule: while a filter is on or a text is typed, the count reads how many songs show of all, e.g. "5 of 42" (as for the search, T-150).
- Rule: given the filter and the text leave no song, then the list area shows "No songs match “<text>” in “<tag>”", the line "Search looks in titles, artists and tags." and the Clear search button. Clear search empties the text **and** turns the filter off.
- Rule: the filter is kept while the app stays open, as the search text (switching to Setlists and back keeps it; [setlists.md](setlists.md#navigation-m006)); after a reload or a restart it starts off.
- Rule: given the tag that is on is no longer on any song (e.g. its last song was deleted or edited, or a sync changed it), when the Songs screen shows, then the filter is off.
- Rule: the row of chips is one line and never makes the page scroll sideways; when the chips do not fit, the row itself scrolls sideways (chosen from the prototype of T-177, CEO, 2026-12-18).

**Search by tag**

- Rule: the search ([Search](#search)) also matches tags: a song matches when its title, its artist **or one of its tags** contains the typed text, by the same rules (letter case, accents, spaces around).
- Rule: the rows do not show tags, so a song found only by its tag shows without an underline.
- Rule: the placeholder of every song search field (the Songs screen, the song picker, Export songs) reads "Search title, artist, tag" (before M203: "Search title, artist"); about 190 px at 16 px, so it fits the 320 px phone next to the magnifier.

**Tags in the song picker**

- Rule: the song picker of a setlist has the same row of tag chips with the same rules as the Songs screen ([setlists.md — Choose songs](setlists.md#choose-songs-song-picker)); the filter starts off each time the picker opens. A checked song that the filter hides stays checked.

**The song list**

- Rule: the rows of the Songs screen, a setlist and the picker do **not** show tags (the lists stay calm; CEO, 2026-12-17). They show in the Song view and in the song form.

**Sample songs**

- Rule: the sample songs get tags: the four English songs `English`, the three Slovak songs `Slovak`, the folk songs (*A od Prešova*, *Tancuj, tancuj, vykrúcaj*, *House of the Rising Sun*, *Greensleeves*) also `folk`, *Tichá noc* also `Christmas`. They show the filter at the first start.
- Rule: the samples already stored on a device do not get the tags by themselves (they are the user's songs; *Saved on the device*): only a new install and *Reset data…* write the tagged samples.

## UX and visual design

A browse screen. Tokens and components: [design guidelines](../design/guidelines.md). The page and column come from the [app shell](app-shell.md#ux-and-visual-design).

### Songs screen (M001)

Chosen by the CEO from the T-150 prototype (2026-12-15): a compact top bar (the heading and the count on one line, Add and More beside them, the search field below) and, since T-152, the card list that a setlist, Edit setlist and the song picker share. Rejected: rows grouped under letter headings; a floating "+ Add song" button (it covers the version line and a row's key, and adding a song is rarer than looking through the list); separate song cards with a gap (the card list sets the song lists apart from the setlist cards, fits more songs and looks calmer; [setlists.md](setlists.md#ux-and-visual-design)).

Phone, 320 px wide:

```
┌────────────────────────────────┐
│                                │
│ Songs  42 songs      (+)  (⋯)  │  title 28 px display + count (small, muted)
│                                │  on one line; Add and More 44 px, 8 px apart
│ ┌────────────────────────────┐ │  10 px
│ │ 🔍 Search title, artist, tag│ │  search field with a magnifier, 48 px
│ └────────────────────────────┘ │  10 px: the end of the top bar (no line)
│ ┌────────────────────────────┐ │  8 px
│ │ A od Prešova           [G] │ │  card list: rows of at least 90 px (86 with a mouse) on
│ │ Traditional                │ │  --color-surface, title (row), artist
│ ├────────────────────────────┤ │  (small, muted); the key chip right;
│ │ Amazing Grace          [G] │ │  1 px line between rows
│ │ Traditional                │ │
│ ├────────────────────────────┤ │
│ │ House of the Rising… [Am] │ │
│ │ Traditional                │ │
│ └────────────────────────────┘ │
│          Version 1.2.3         │
│ ─────────────────────────────  │
│      ♫ Songs      ⒈ Setlists   │  tab bar
└────────────────────────────────┘
```

Searching, no match, no songs:

```
│ Songs  3 of 42       (+)  (⋯)  │  the count while searching
│ ┌────────────────────────────┐ │
│ │ 🔍 gr                    × │ │  the browser's clear button, where it has one
│ └────────────────────────────┘ │
│ Amazing Grace                G │  matched text underlined (2 px accent)
│         ‾‾                     │
...
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │
│   No songs match “xyz”         │  no match: title (row, ink), line (body,
│   Search looks in titles,      │  muted), Clear search (plain outline pill);
│   artists and tags.            │  with a tag on: “… in “folk”” (Song tags)
│        (Clear search)          │
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │
...
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │
│            ♫                   │  no songs: a 40 px note icon (muted),
│        No songs yet            │  title, line, then Import file (plain
│   Add your first song, or …    │  outline pill) and Add song (accent pill)
│   (Import file) (Add song)     │
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │
```

- **Top bar:** the page header and the search field stay at the top of the window while the list scrolls (sticky, below the notice bar when it shows), on an opaque `--color-bg`, with no line below (T-152); it spans the column and its gutters.
- **Page header:** "Songs" and the count on one line (the count after the heading, `--space-2` apart, on the heading's baseline; on a very narrow screen it wraps below). Add (round, accent) and More on the right, centered on the line.
- **Search field:** the shared search field with a magnifier (see the guidelines). It is not focused on start, because the phone keyboard would cover the list.
- **Backup reminder:** when due, the card sits below the top bar, above the list (it scrolls with the list).
- **Song list:** the card list (T-152; guidelines, *Card list*): one `--color-surface` card at the column's width with `--radius-card`, the rows inside it divided by a 1 px `--color-line` line, `--space-2` below the top bar. A row is `--row-height` high (a little lower with a mouse than on a touch screen; guidelines), with `--row-inset` at the sides: title and artist on one line each with an ellipsis; the key chip at the right (guidelines, *Song row*; it never shrinks); a song without a key has no chip. The whole row opens the Song view; pressed (and hover with a mouse): `--color-line`; keyboard focus: the accent outline inside the row.
- **Empty states:** both in the dashed empty-state box, centered; see the rules for the texts.
- **Wide screens:** the same layout in the 720 px column.

- **Short windows:** the sticky top bar leaves about four rows in view on a 320 × 568 phone and about two in landscape — accepted, the list is a browse screen.

The exact values live in `app/styles/songs-screen.css`, `app/styles/lists.css` and the [design guidelines](../design/guidelines.md).

### Song view screen (M003)

A stage screen ([guidelines](../design/guidelines.md#principles)): content first, few large controls, no tab bar.

Chosen by the CEO from the T-151 prototype (2026-12-15): a **grouped top bar** — Close and Edit at the left, the font size group and More at the right (More at the top right, as on the Songs screen) — and one header row under the title; the key chip shows only the key with a down arrow. Rejected: the four equal round buttons with More beside the title, and a slim bar with Edit hidden in More and the key as an always visible −/+ stepper. The chords keep the accent colour (a setting since T-154).

Phone, 320 px wide (288 px column):

```
┌────────────────────────────────┐
│                ┌────────┐ ┌──┐ │  stage top bar, sticky
│  ×    ✎        │ A− │ A+│ │⋯ │ │  × and ✎ plain icons (56 px targets);
│                └────────┘ └──┘ │  A− / A+ one group; More last
├────────────────────────────────┤  1 px --color-line
│                                │  24 px
│ House of the Rising            │  title: 28 px display 700, wraps
│ Sun                            │
│ Traditional · ┌────┐┌─────────┐│  artist row (4 px below): artist small muted
│               │Am ⌄││+ Setlist││  and ·, key chip with a down arrow,
│               └────┘└─────────┘│  Add to setlist as a small outline pill
│                                │  24 px
│    Am      C        D          │  chord line: mono 700, chord color,
│ There is a house in New        │  0.3 em of air above it
│ Orleans                        │  lyric line: mono 400, ink
│    Am       C         E        │
│ They call the Rising Sun       │
│ …                              │  24 px bottom padding
└────────────────────────────────┘
```

- **Page:** the same column, gutters and background as every screen ([app shell](app-shell.md#ux-and-visual-design)), but the bar sits at the very top of the screen from the start. The Songs screen is replaced, not covered.
- **Stage top bar and stage button:** shared components, specified in the [design guidelines](../design/guidelines.md#components-m007) (also used by play mode, without More). Left: Close and Edit as plain icons. Right: the Columns button on a wide screen, the A− / A+ group, the More button. From 480 px wide the bar shows the song's title while the header's title is scrolled away (on a phone in portrait there is no room).
- **Song header:** the title wraps (never shortened); below it one row: the artist (small, muted) and a ·, the key chip (with a down arrow, see [Transpose panel](#transpose-panel-t-098)), the warning chip when there is one ([Unreadable chords](#unreadable-chords-t-101)) and *Add to setlist* — a small outline pill "+ Setlist" (name "Add to setlist"). The row wraps when it does not fit. The header scrolls with the text.
- **Tags (M203):** a song with tags shows them in a quiet row below the artist row (8–10 px below): small pills with a 1 px `--color-line` border, `--color-muted` text at 13 px, 28 px high (44 px tap area), 6 px apart, on one line. At most **3 tags** show (CEO, 2026-12-15); the rest hide behind a pill "+N" in ink 600, and a tap on it shows all of them, wrapping onto more lines. A song without tags has no row. Each tag pill is a button: a tap opens the Songs screen filtered by it ([Song tags](#song-tags-m203)); pressed: `--color-line` background.
- **Song sheet:** directly on the background, no card. The mono font at the user's size; spaces kept, long lines wrap and never widen the page. Lyric lines regular in the ink color, chord lines bold in the chord color with 0.3 em of air above each chord line (a chord and its lyric line read as a pair). An empty line keeps its height (a gap between verses).
- **Landscape phone and tablet / desktop:** the same layout; in the 720 px column the bar spans the column only.

- **Full screen (T-157):** the look of play mode's full screen ([play-mode.md — UX](play-mode.md#ux-and-visual-design)) without its bottom corners: the bar is gone and only the Full screen button (the stage button with the frame of four corners, marked as on by an accent ring inside its edge) sits in the top right corner; the song header keeps room on its right, so a long title never runs under the button. The menu item *Full screen* has the same frame icon as its menu icon.
- **No Full screen button in the stage top bar:** it does not fit next to the other buttons on a 320–360 px phone, so full screen is in the More menu (CEO, 2026-12-16).

```
┌──────────────────────────────────────────────┐
│ House of the Rising Sun                 (⛶)  │  phone on its side, full screen;
│ Traditional · ┌────┐┌─────────┐              │  (⛶) with an accent ring = on
│               │Am ⌄││+ Setlist│              │  the header scrolls with the text
│    Am      C        D          F             │
│ There is a house in New Orleans              │
│    Am       C         E                      │
│ They call the Rising Sun                     │
│      Am       C        D        F            │
│ And it's been the ruin of many a poor boy    │  no corner buttons at the bottom
└──────────────────────────────────────────────┘
```

The exact values (sizes, paddings, line height, states) live in `app/styles/stage.css` and `app/styles/song-screen.css`; the tokens in the [design guidelines](../design/guidelines.md).

### Song sheet by format and source line (M004)

The Song view screen stays as in M003 (bar, header, sheet); only the sheet changes with the song's format, and the source line is added at the end.

`chordpro` sheet, phone 320 px wide (288 px column), 16 px:

```
│ G         C           G        │  chord row: mono 700, chord color
│ Words of a long line of        │  lyric row: body 400, ink
│   D                            │  (illustration, not a real song)
│ the song                       │  wrapped between words; D stays on its syllable
│                                │  empty line: one lyric line high
│    G         C       G         │
│1.  Words of the first verse    │  mark: mono 700, 0.8 em, muted,
│    D            G              │  in the margin; all lines start
│    and its second line         │  right of the margin
│                                │
│    C         G                 │
│R:  Words of the chorus         │  chorus mark "R:"
│    D           G               │
│    second chorus line          │
│                                │
│R:                              │  {chorus}: the mark only
│                                │
│ Repeat 2×                      │  comment: body 400, muted, no chord row
│                                │  24 px
│ Source: akordy.sk              │  source line: small, muted, plain text
└────────────────────────────────┘
```

- **`plain` sheet:** the sheet of the Song view screen above.
- **`chordpro` sheet:**
  - Each line is a row of **pieces**: a chord (above) and the text that follows it (below), stacked; text before the first chord is a piece without a chord. A piece is at least as wide as its chord plus a small gap, so chords never touch.
  - Chords use the mono font and chord color of the `plain` chords, so chords look the same in both formats (no new font file); lyrics use the body font.
  - Pieces of one word stay together; lines wrap between words. Words sit on a common lyric baseline, and a row has a chord row only when one of its words has a chord.
  - Section mark (`1.`, `R:`): smaller, bold mono in the muted color, so it does not draw attention and is never mistaken for a chord (CEO). Level with the lyric row of the section's first line.
  - Margin: as wide as the longest mark in the song plus a gap — small on phones, roomier from the 600 px breakpoint of the page gutter.
  - Comment: body font, muted.
- **Source line:** small, muted, after the sheet; plain text (not a link, not focusable); wraps anywhere, scrolls with the sheet and does not change with the font size.

The exact values (sizes, gaps, line heights, custom properties) live in `app/styles/stage.css` and `app/styles/song-screen.css`.

### Manage songs (M005)

The song form is a **browse screen** (full attention, before or between gigs): touch targets ≥ `--touch-min` (44 px), the usual type scale. New shared components (pill button, round add button, text field, radio choice, help button, dialog, notice bar) are in the [design guidelines](../design/guidelines.md#components-m005).

The Add button and the empty songbook of the Songs screen and the Edit button of the Song view: see [Songs screen](#songs-screen-m001) and [Song view screen](#song-view-screen-m003).

**Song form screen**

Phone, 320 px wide (288 px column). Edit form shown; the add form has the heading "New song" and no id line and no Delete button.

```
┌────────────────────────────────┐
│ ┌──────┐  Edit song   ┌──────┐ │  form bar, sticky
│ │Cancel│              │ Save │ │
│ └──────┘              └──────┘ │  Cancel: pill; Save: pill, accent
├────────────────────────────────┤
│ ┃ Could not save the song. The │  failure message (only after a failed
│ ┃ device's storage is full …   │  save): danger bar on the left
│                                │
│ Title                          │  label above its field
│ ┌────────────────────────────┐ │  text field
│ │ Amazing Grace              │ │
│ └────────────────────────────┘ │
│ Enter a title.                 │  field message: danger (only on error)
│                                │
│ Artist                         │
│ ┌────────────────────────────┐ │
│ │ Traditional                │ │
│ └────────────────────────────┘ │
│ Key                            │
│ ┌──────────┐                   │  key field: short
│ │ G        │                   │
│ └──────────┘                   │
│ Tags                           │  M203: chips, input + Add, suggestions
│ (folk ×)                       │  (UX "Song tags (M203)", Tags field)
│ ┌─────────────────────┐ (Add)  │
│ │ Add a tag           │        │
│ └─────────────────────┘        │
│ Format (?)                     │  label + help button
│ (•) Chords over lyrics         │  radio choices: one per row
│ ( ) ChordPro                   │
│ Notation (?)                   │
│ ( ) International — B, Bb      │
│ (•) German — H, B              │
│ ( ) Not sure — chords shown as │  label wraps; the row grows
│     written                    │
│ Text                           │
│ ┌────────────────────────────┐ │  text area: mono, no wrapping
│ │G         C        G        │ │  (scrolls sideways inside), about
│ │Amazing grace, how sweet th…│ │  18 lines high, the user may make
│ │…                           │ │  it taller
│ └────────────────────────────┘ │
│ Source                         │
│ ┌────────────────────────────┐ │
│ │ akordy.sk                  │ │
│ └────────────────────────────┘ │
│ Optional, e.g. the name of a   │  hint: muted, always shown
│ website                        │
│                                │
│ ID 3f2a91 · added 28 Nov 2026  │  id line: muted, wraps
│ · edited 2 Dec 2026            │
│                                │  extra space above Delete
│ ┌────────────────────────────┐ │  Delete song: pill, full width,
│ │        Delete song         │ │  danger text and border
│ └────────────────────────────┘ │
│                                │
└────────────────────────────────┘
```

- **Page:** the same column, gutters and background as every screen; like the Song view, **no top padding** above the bar, which sits at the very top.
- **Form bar:** sticky, with a line below it. Left Cancel (pill), right Save (accent pill), the heading ("New song" / "Edit song") centered between them, one line with an ellipsis. The bar stays visible while the page scrolls and while the phone keyboard is open, so Save is always one tap away.
- **Fields:** label above its field. The key field is short (a key is short; 20 characters fit when scrolled). The key shows an example as a placeholder while empty (`e.g. Am`); the source has a hint below it, always shown: "Optional, e.g. the name of a website". The other fields have neither, as their labels say enough (CEO, 2026-11-28). Nothing appears on focus, so the layout never moves. The field message sits right below its field.
- **Radio choices:** the native radio button with its label, the whole row is the target (at least 44 px high). Vertical, because "International — B, Bb" does not fit half of a phone column.
- **Text area:** the text field component in the mono font, no wrapping (`wrap="off"`), about 18 lines high, the user may make it taller. No spell-check, autocorrect or autocapitalize. No `maxlength` on any field: typing and pasting are never cut off, so no text is lost.
- **Failure message:** at the top of the form, below the bar. The screen scrolls to it when it appears.
- **Id line:** small, muted, wraps.
- **Delete song:** a danger outline pill at full column width, with extra space above it, at the very end of the form, so it is far from the fields and from Save (which is in the bar at the top).
- **Delete question and Discard question:** the dialog component. Delete: title "Delete “Amazing Grace”?" (the title wraps, never shortened), text "This cannot be undone.", buttons Cancel (pill) and Delete (danger pill). Discard: title "Discard changes?", buttons Keep editing (pill) and Discard (danger pill). The safe choice comes first and gets the focus when the question opens.
- **Draft question** (M102): the dialog component, opened over the form as soon as it shows a draft. Title "Unsaved changes", the text below it, buttons Discard (pill) and Continue editing (accent pill), Continue editing last, on the right (CEO, 2026-12-12): it is both the recommended and the safe choice, so it gets the focus, and Escape and a tap outside choose it. Rejected in the prototype: a notice box at the top of the form, and the changed fields marked like "from text"; the question is the clearest — the user decides once, on opening.
- **Help:** the dialog component with the help title, the text and the examples (mono, on the page background, kept as written and scrolling sideways inside if needed), and one Close button (pill).
- **The app was updated:** the notice bar at the top of the window, above every screen; the page moves down below it, so Save and Cancel stay reachable (M101).
- **Landscape phone** (640 × 360): the same layout; with the keyboard open little of the form shows. The sticky bar should keep Save and Cancel visible while the keyboard is open — best effort: iPhone Safari moves the visible area with the keyboard, so the CEO checks it on a phone. A dialog never fills the whole screen; its content scrolls inside.
- **Tablet / desktop:** the same layout in the wide column; the dialogs are centered cards (see the guidelines).

The exact values (sizes, gaps, fonts, colors, custom properties) live in `app/styles/forms.css`, `app/styles/song-form-screen.css` and the [design guidelines](../design/guidelines.md#components-m005).

### Start block of the New song form (M011)

A browse screen, as the rest of the form. Based on variant C of the clickable prototype (CEO, 2026-12-07). Phone, 320 px wide (288 px column):

```
┌────────────────────────────────┐
│ ┌──────┐  New song    ┌──────┐ │  form bar as before
│ │Cancel│              │ Save │ │
│ └──────┘              └──────┘ │
├────────────────────────────────┤
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │  paste area (Text empty): surface,
│        Paste a song            │  dashed border, centered content
│ │ Copy a ChordPro text, then │ │
│   paste it here. The fields    │
│ │ fill in by themselves.     │ │  text: small, muted
│  ┌──────────────────────────┐  │
│ ││   Paste from clipboard   │││  accent pill, full width
│  └──────────────────────────┘  │
│ │ (status: messages only)    │ │  small, muted
│   No ChordPro yet? Use the AI  │  link-styled button
│ │ prompt                     │ │
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │
│   or fill in the song by hand  │  small, muted, centered
│ Title                          │  the form's fields as before
│ ┌────────────────────────────┐ │

after a paste (Text not empty):
├────────────────────────────────┤
│ ┌────────────────────────────┐ │  result line: surface card,
│ │ Text pasted. Filled   Undo │ │  radius card; status left (small,
│ │ in: Title, Artist,    paste│ │  muted, wraps), link right
│ │ Key, Format, …             │ │
│ └────────────────────────────┘ │
│ Title                          │
```

- **Paste area:** a surface with a dashed border (it reads as a place to drop something), content centered; below it the muted line "or fill in the song by hand". Not sticky: it scrolls with the form.
- **Heading** "Paste a song": the `heading` step (CEO, 2026-12-07, as in the prototype); the text below it small and muted.
- **Paste from clipboard:** an **accent** pill at the full width of the area. It is the main action of an empty form; Save in the bar is the main action once the form has a song (CEO's choice of variant C).
- **AI prompt button:** a `<button>` that looks like a link (accent, underlined), at least 44 px high, with the usual focus outline.
- **Status:** small, muted, wraps; one `aria-live="polite"` element kept through both states of the block. The clipboard messages are muted too, never danger: they are not errors of the song.
- **Result line:** a surface card, the status on the left, the link (*Undo paste* or *Paste again*, a 44 px target) on the right; the card grows when the status wraps.
- **"from text" mark** (*Autofill*): a filled text field gets an accent border and the tint background; in a filled format or notation the chosen row is tinted with its text kept in line. Below the field, before the hint, the words "from text" in the key chip's color (readable in both themes). A field that is not filled keeps the words hidden, so nothing moves around the field that is typed in.
- **Replace the text?:** the dialog component, Cancel (pill, first, with the focus) and Replace (danger pill) — as *Discard changes?*.
- **AI prompt window:** the dialog component (a bottom sheet on a phone, a centered card on a wide screen). The prompt in a read-only, scrolling text area in the mono font on the page background (as the examples of the help), with wrapping lines (it is prose, not a song); the copy failure message under it. Buttons Close (pill, the focus on open) and Copy to clipboard (accent pill); "Copied" never changes the button's width.
- Accepted: in landscape on a phone the paste area pushes the Title field below the first screen — pasting is what a new song begins with.

The exact values (sizes, gaps, radii, custom properties) live in `app/styles/song-form-screen.css` and the [design guidelines](../design/guidelines.md).

### Columns on a wide screen (T-093)

Based on a throwaway prototype (screenshots compared in chat, CEO 2026-12-06). Rejected variants of the switch: a segmented control "one column | columns" (wider, a new kind of control in the bar), a text pill "Columns" / "1 column" (the bar has icons only) and a button on the left next to Edit (the left holds the buttons that leave the screen).

Laptop or tablet in landscape, 1280 px wide, columns chosen, 16 px:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ┌──┐ ┌──┐                                              ┌──┐ │ ┌──┐  ┌──┐     │  stage top bar: Columns button,
│ │× │ │✎ │                                              │▥▥│ │ │A−│  │A+│     │  a 1 px separator, A− and A+;
│ └──┘ └──┘                                              └──┘ │ └──┘  └──┘     │  pressed: accent fill
├──────────────────────────────────────────────────────────────────────────────┤
│ Lorem Ipsum Ballad                                                     (⋯)   │  song header: full width, above the columns
│ Test Band  Am                                                                │
│ (+ Add to setlist)                                                           │
│                                                                              │
│     Am        F           C        │     C       G         Am        F       │  columns as wide as the longest line,
│ 1.  Lorem ipsum dolor sit amet     │ R:  Duis aute irure dolor, in volup…    │  48 px apart, a 1 px --color-line
│     …                              │     …                                   │  rule in the middle of the gap
│                                    │                                         │
│     C       G         Am           │     Am        F           C             │  a block (verse, chorus) is never split
│ R:  Duis aute irure dolor          │ 3.  Lorem ipsum dolor sit amet          │
│     …                              │     …                                   │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Columns button:** a stage button ([guidelines](../design/guidelines.md#stage-top-bar)), the first on the right side of the stage top bar. Icon: a page split into two columns (inline SVG, 24 px, 2 px stroke). Name "Columns" (tooltip), a toggle (`aria-pressed`). One column: `--color-surface` with the icon in ink, as the other stage buttons. Columns: `--color-accent-fill` with the icon in `--color-on-accent`. Hidden (not only disabled) when two columns do not fit.
- **Separator:** a 1 px `--color-line` line, 40 px high, centered in the bar, between the Columns button and A−, `--space-2` on each side; it keeps the switch apart from the font size buttons. Shown only with the Columns button.
- **Page with columns:** the page stays one column **centered in the window**, as with one column, but as wide as the columns (with the gutters), never narrower than the 720 px column: the stage top bar, the song header, the sheet, the video block and, in play mode, the play bar's row all share its edges (CEO, 2026-12-15, T-151: the columns at the left edge of a wide window looked lost). The columns are chosen to fit the window, so the page never gets wider than the window. With one column (also on a wide screen) the page stays the 720 px column of every screen.
- **Columns:** each as wide as the song's longest line (with the section margin of a `chordpro` song); the gap between columns 48 px (`--space-6` + `--space-4`) with a 1 px `--color-line` rule in its middle. The space left over in the window is split evenly on both sides (the page is centered).
- **Phone:** a phone in portrait never fits two columns of a real song, so it shows no Columns button and nothing changes. A phone in landscape may show it for a song with short lines.

**Self-check:** 320 px phone: no two columns of 160 px fit with the gap for any line longer than ~10 characters, so the button is hidden and the M003 layout holds. Tablet portrait 768 px (720 px wide minus gutters): two columns only for lines up to ~336 px (about 40 characters at 16 px). Laptop 1280 px at 32 px: the longest line doubles in width, so most songs fall back to one column and the button hides. The stage buttons keep 56 px and the bar keeps 73 px in every case; the extra button and separator take 56 + 17 px on the right only on a wide screen, where there is room.

### Transpose panel (T-098)

Based on a throwaway clickable prototype (CEO, 2026-12-06). Variants compared: **A** the key chip opens a popover over the text (rejected: it covers the start of the song, which the musician wants to see while transposing), **B** a stepper always in the header (rejected: an extra row in every song, also in songs never transposed), **C** ⋯ menu → bottom sheet (rejected as the base: hidden in a menu, three taps to the first step; its large square buttons and the filled Done were taken over). Chosen: **A2**, the key chip opens a panel inline in the header.

Restyled in T-151 (the Song view's polish, prototype variant B): a lighter strip instead of a card with large squares, so the open panel pushes the song down less. The behavior is unchanged.

Phone, 320 px wide (288 px column), panel open, song transposed +2:

```
┌────────────────────────────────┐
│                ┌────────┐ ┌──┐ │  stage top bar
│  ×    ✎        │ A− │ A+│ │⋯ │ │
│                └────────┘ └──┘ │
├────────────────────────────────┤
│ House of the Rising Sun        │  song header
│ Traditional · ┌─────────┐┌────┐│  key chip as a button: "Am → Bm" and the
│               │Am → Bm ⌃││+ Se││  arrow turned up, 1 px chord outline
│               └─────────┘└────┘│  (Add to setlist may wrap below)
│ ┌────────────────────────────┐ │  transpose panel: surface strip, radius
│ │ (−1)    Am → Bm      (+1)  │ │  14, padding 8, 12 px below the row;
│ │       +2 semitones         │ │  −1 / +1 round 56 px on --color-bg
│ │ Reset to Am         (Done) │ │  Reset: quiet text button; Done: accent
│ └────────────────────────────┘ │
│                                │
│    Bm      D        E          │  the start of the song stays in sight,
│ There is a house in New        │  already transposed
└────────────────────────────────┘
```

- **Key chip as a button:** the key chip's look (mono 700, chord color on tint), at least 44 px high, with a small down arrow after the key (a 14 px chevron drawn with a 2.5 px line), turned up while the panel is open (a 0.15 s turn, none with reduced motion); name "Transpose" (tooltip), `aria-expanded`. Transposed: "<original> → <new>", the original in a lighter weight, and a 1 px outline in `--color-chord`. Songs without a key: a plain pill "Transpose" (or "+3") in its place. In lists the chip stays the plain key chip with the key as written, without the transposition (in the chosen chord notation, M010).
- **Panel:** `--color-surface`, no border, `--radius-card`, padding 8 px, the full column width, below the artist row (12 px). Two groups: −1, the result and +1; Reset and Done. Both groups in one row where they fit (from about 480 px), else Reset and Done wrap below (8 px).
- **−1 / +1:** round, `--touch-stage` (56 px), `--color-bg`, no border, bold 18 px ink text; tooltips "Transpose down", "Transpose up".
- **Result:** the keys in mono 700 17 px, the original muted and regular, the new key in `--color-chord`; below it "+3 semitones" or "original key" in body 12 px muted. One line each, never wrapping.
- **Reset:** a quiet text button at the left (`small`, no background, 44 px high); disabled (faded) when not transposed; one line, never wrapping. **Done:** a filled pill `--color-accent-fill` with `--color-on-accent` bold `small` text, 44 px, at the right.
- **Keyboard:** the chip button opens the panel and the focus stays on it; Tab order: chip, (the warning chip, Add to setlist in the Song view), −1, +1, Reset, Done; Done (and Escape inside the panel) closes it and returns the focus to the chip.
- **Play mode:** the same chip and panel in the song header; the play bar stays at the bottom. A swipe over the panel does not change the song.

**Self-check:** 320 px: the panel's inner width is 288 − 2 × 8 = 272 px; 56 + 8 + 144 + 8 + 56 = 272, and the longest result, e.g. `Ebm → F#m` (9 characters of 17 px mono ≈ 92 px), and "−11 semitones" (12 px ≈ 80 px) fit in 144 px. The lower row: "Reset to G#m" (small 14 px ≈ 90 px + padding) and Done (≈ 75 px) fit in 272 px; a key that is not a chord has the short label "Reset". Landscape phone and tablet: both groups in one row, the panel 72 px high. The start of the song stays visible: stage top bar 73 + 24 + title (two lines) ≈ 64 + 4 + artist row 44 + 12 + panel (8 + 56 + 8 + 44 + 8 = 124) + 24 ≈ 369 px (≈ 451 px before T-151), so on a 640 px high phone about 9 lines of the song (at 16 px) show below the open panel. At 32 px font size only the song text grows, not the panel.

### Unreadable chords (T-101)

Based on a throwaway clickable prototype (CEO, 2026-12-06). Variants compared: **A** an amber box around each chord and an amber panel always in the header (rejected: too loud, and the panel takes header space in every such song); **B** a red wavy underline and one quiet line in the header (rejected: red means destructive actions and errors in the app, and a thin underline is hard to see from the music stand); **C** a faded chord and a collapsed "⚠ 3" chip that opens a neutral panel (its header taken as the base; the faded chord rejected: hard to read on stage). Chosen: **D**, the header of C with a softer outline of A, strength 2 of three tried (a 1 px line alone was too faint at a stand's distance, especially in the dark theme; a dashed line blurred into dots at 12–14 px).

Phone, 320 px wide (288 px column), song transposed +2, panel open:

```
┌────────────────────────────────┐
│                ┌────────┐ ┌──┐ │  stage top bar (T-151)
│  ×    ✎        │ A− │ A+│ │⋯ │ │
│                └────────┘ └──┘ │
├────────────────────────────────┤
│ Amazing Grace                  │  song header
│ John Newton · ┌────────┐┌────┐ │  key chip, then the warning chip:
│               │E → F# ⌄││⚠ 2 │ │  44 px pill, 1 px warn line;
│               └────────┘└────┘ │  open: warn tint; then + Setlist
│ ┌────────────────────────────┐ │  panel: surface, 1 px line,
│ │ 2 chords can't be          │ │  radius 16, padding 12
│ │ transposed                 │ │
│ │ [H7] [E/H]                 │ │  list: mono chips
│ │ In International notation  │ │  hint: small, muted
│ │ H is not a note name.      │ │
│ │ (Switch to German) (Edit…) │ │  filled accent pill + plain pill
│ └────────────────────────────┘ │
│                                │
│ F#         B        F#         │
│ Amazing grace, how sweet the   │
│    F#             ⌜H7⌟         │  unreadable chord: as written,
│ That saved a wretch like me    │  warn tint + soft 1 px warn ring
└────────────────────────────────┘
```

- **Marked chord:** shown as written in the chord color and weight; background `--color-warn-tint`, a 1 px ring of `--color-warn` at 55 % opacity, radius 3 px. The ring is drawn as a shadow (`box-shadow`), so it takes no space: nothing moves, the line height stays. Tooltip with a mouse: "Can't be transposed". Same look in the Song view and play mode, both formats, both themes.
- **Warning chip:** a pill at least 44 px high, padding 0 12 px, 1 px `--color-warn` border, transparent background (`--color-warn-tint` when the panel is open); a warning triangle drawn as an inline SVG (18 px, 2 px stroke) and the number in body 13 px 700, both `--color-warn`, 6 px gap. Name "Chords that can't be transposed" (tooltip and accessible name, with the number), `aria-expanded`. It sits in the artist row after the key chip, 8 px gap; the row wraps when it does not fit.
- **Panel:** as the transpose panel: `--color-surface`, 1 px `--color-line`, radius 16 px, padding 12 px, the full column width, below the artist row (12 px above). Heading body 15 px 700 ink; below it the list (6 px gaps, wraps): each item mono 700 14 px ink on `--color-bg`, 1 px `--color-line`, radius 6 px, padding 4 px 6 px; the hint in `small` muted, 6 px above and 10 px below; the buttons in a row that wraps (8 px gaps): **Switch to …** a filled pill `--color-accent-fill` / `--color-on-accent`, 48 px (as Done of the transpose panel); **Edit song** a plain pill 44 px.
- **Keyboard:** Tab order in the header: key chip, warning chip, Add to setlist (T-151), then the panel's buttons when open; Escape inside the panel closes it and returns the focus to the warning chip. After the switch the focus goes to the key chip.
- **New tokens** ([guidelines](../design/guidelines.md#color)): `--color-warn` `#a15c07` / `#f5b83d` and `--color-warn-tint` `#fdf3d8` / `#2a2210` (light / dark).

**Self-check:** contrast — warn on bg 4.7 (light) / 10.7 (dark), warn on warn-tint 4.7 / 8.8, chord on warn-tint 4.7 / 8.0, so the chip, its open state and a marked chord meet 4.5 : 1 at 13 px bold and up. 320 px: the artist row holds the artist, a transposed key chip ("E → F# ▾", ≈ 100 px) and the warning chip (≈ 62 px) only with a short artist; otherwise the chips wrap to the next line (allowed, as a long key already does). Panel inner width 262 px: "Switch to International" (body 15 px 600 ≈ 170 px + 32 px padding) and "Edit song" (≈ 105 px) do not fit side by side, so Edit song wraps below it (allowed); "Switch to German" (≈ 160 px) and Edit song fit in one row only from ≈ 275 px, so on a 320 px phone they also wrap. A list of many chords wraps onto more lines; the panel grows, the song text is pushed down (the user opened it). At 12–32 px font size the ring stays 1 px and the tint follows the chord's box. Landscape and tablet: the panel spans the 720 px column (or the wide page with columns). The stage top bar does not change.

### Video block (T-095, T-120)

At the end of the Song view (and of play mode when *Show videos in play mode* is on), below the source line. Built from existing tokens; no new color or text style. Based on a prototype of four variants (today's text link; title without a link; **title with a small ↗ icon**; divider with title and text link), chosen by the CEO on 2026-12-08: the title and the larger gap tell the video apart from the song text, and the icon keeps the way out to YouTube without a text that invites leaving the app. Rejected: no link at all (a video that forbids embedding would have no way out) and the divider with the text link under the box (the longest block, the same accidental tap).

Phone, 320 px wide (288 px column):

```
│ Repeat 2×                      │  end of the song sheet
│                                │  24 px (--space-5)
│ Source: akordy.sk              │  source line (as today)
│                                │  32 px (--space-6)
│ Video                       ↗  │  title row: "Video" small, weight 600, --color-muted;
│                                │  ↗ icon 18 px, --color-muted, in a 44 × 44 px tap area
│ ┌────────────────────────────┐ │
│ │                            │ │  box: 16:9 (288 × 162), --color-surface,
│ │           ┌────┐           │ │  1 px --color-line, --radius-card
│ │           │ ▶  │           │ │  play button: round, 56 px, --color-accent-fill,
│ │           └────┘           │ │  icon --color-on-accent (the play icon of play mode)
│ │         Play video         │ │  small, muted
│ │                            │ │
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

Offline, before the tap: as before (play button at 50 %, "The video needs an internet connection." in the box); the title row and the icon link stay.

After the tap: the YouTube player fills the box exactly (same size, same corner radius); the title row stays above it.

- **Width:** the width of the song column, at most **360 px** (CEO, 2026-12-15, T-151: on a wide screen and a phone on its side the video keeps a size that fits a song's usual lines instead of filling the width; a compact one-row block was tried in T-151 and rejected — the CEO wants the title and the box), aligned left with the song text; the height always follows 16:9 (CSS `aspect-ratio: 16 / 9`), so a page never scrolls sideways and the box never jumps when the player loads. On a wide screen with columns the block stays below the source line, **centered under the columns** (CEO, 2026-12-15, T-151; left under the first column it looked lost), not spread across them; the page column around them is centered too (*Page with columns*).
- **Title row:** the title "Video" is plain text (not a heading of the page's outline); the icon link is at its right end. The 44 × 44 px tap area (`--touch-min`) extends over the row's right edge and its empty space (negative margin), so the visible row stays about 20 px high and the icon sits on the right edge of the box. The icon has no tooltip text and no visible label; its name for screen readers is "Open in YouTube". The title row is 4 px above the box.
- **Tap target:** the whole box is the play button (one button, its name "Play video: <song title>"). The icon link is a separate target above the box's right corner, so a tap in the box never hits it.
- **Focus:** the box and the icon link show the app's focus ring; after the tap the focus moves into the player (its title "Video: <song title>").
- **No picture of the video** on the box (a thumbnail would be loaded from YouTube when the song opens; see the rules).
- **Self-check:** at 320 px the box is 288 × 162 px with the 56 px button and two lines of text inside — it fits; in landscape on a phone (568–932 × 320–430 px) the box is at most 360 px wide (203 px high) and scrolls with the page like the source line, so it never covers the song; the font size (12–32 px) changes nothing in the block; muted text on the page background has contrast 4.5 : 1 (light) / 7.3 : 1 (dark) at the small size, and the icon is at least 3 : 1 as a graphic; the icon's tap area is 44 × 44 px (`--touch-min`).

### Song tags (M203)

The look of the new elements is chosen in the task that builds them, from a clickable prototype with 2–3 variants on the real screen (the `new-feature` skill, step 3): the filter row in T-177 (chosen, below), the form field in T-178 (chosen, below).

**Filter row (Songs screen, song picker)** — chosen by the CEO from the T-177 prototype (2026-12-18): **one line of chips that scrolls sideways**. Why: a tag is one tap away, and the code stays the simplest (one row, nothing measured, no list to open). It costs one row of the list: on a 320 × 568 phone about three rows stay in view below the sticky top bar (four without tags) — accepted, as tags are used at home and at rehearsals, not on stage. Rejected: **B** — the chips wrap onto at most two lines, the rest behind "+N more" (more tags in sight, but the top bar grows by two lines and the row needs measuring); **C** — a "Tags ▾" button next to Add that opens a list of tags with their song counts, the tag that is on as a chip with × below the search field (the top bar keeps its height, but a tag takes two taps, and on a 320 px phone the count wraps below the heading).

Phone, 320 px wide:

```
│ Songs  4 of 7        (+)  (⋯)  │
│ ┌────────────────────────────┐ │
│ │ 🔍 Search title, artist, tag│ │  search field, the placeholder with "tag" (M203)
│ └────────────────────────────┘ │  8 px
│(Christmas)(English)[folk](Slov │  tag chips, one line, the row scrolls sideways and
│                                │  reaches the window's edges; [folk] = on (accent fill);
│ ┌────────────────────────────┐ │  the chip cut at the edge shows there is more; 10 px
│ │ A od Prešova           [G] │ │  to the end of the top bar
```

- **Row:** part of the sticky list top bar, so the filter stays in reach while the list scrolls; 8 px below the search field, 10 px above the end of the bar. It spans the column and its gutters (the first chip starts at the gutter, the last scrolls up to the window's edge). No scrollbar on a touch screen; a thin one with a mouse. Name "Filter by tag" (a group of toggle buttons).
- **Chip:** a toggle button 44 px high (the tap area) holding a pill 36 px high, `--radius-pill`, `--color-surface` with a 1 px `--color-line` border, `small` text at 600 in ink, 14 px at the sides; 8 px apart; never shrinks, so a 30-character tag shows whole. On: `--color-accent-fill` (the accent pill's fill) with `--color-on-accent` text, `aria-pressed="true"`. Pressed and hover (mouse): `--color-line` pill. Keyboard focus: the 2 px accent ring 2 px around the pill. The tag's name is the button's name.
- **No match with a tag on:** the empty state of *Songs screen* with the title "No songs match “<text>” in “<tag>”" (the tag as the row names it); the song picker keeps its "No songs found.".

**Tags field (song form)** — chosen by the CEO from the T-178 prototype (2026-12-18): **A — the chips above a separate input, with an Add button next to the input, the suggestions as plain chips below**. Why: it looks like the other fields of the form, a tag is added by mouse or touch alone (the Add button; Enter and a comma stay as keyboard shortcuts), a common tag is one tap away, and the code stays the simplest. Rejected: **B** — one box holding the chips and the input (a "token field") with the suggestions as a list below (compact, but small targets on a phone and the most code: focus, keys and a list); **C** — the chips and a "+ Add tag" pill that opens a dialog with a find-or-add field and every tag of the songbook as on/off chips (easy to pick from all tags, but every change of the tags takes a dialog); **D** — A plus a link "All tags of the songbook…" that opens the dialog of C (a second way for the same thing; the suggestions already offer the most used tags and every tag that contains the typed text).

Phone, 320 px wide:

```
│ Key                            │
│ ┌────────────────────────────┐ │
│ │ Am                         │ │
│ └────────────────────────────┘ │
│ Tags                           │  label as the other fields
│ (Christmas ×) (Slovak ×)       │  chips of the song, wrapping
│ ┌─────────────────────┐ (Add)  │  text field 48 px + accent outline pill
│ │ sl                  │        │  Add looks off (45 %) while the input is empty
│ └─────────────────────┘        │
│ At most 10 tags.               │  message (danger, small), when there is one
│ (+ slow dances) (+ Slovak)     │  suggestions: dashed chips with a muted "+"
│ Format (?)                     │
```

- **Chip of the song:** a pill 36 px high in a 44 px row (4 px above and below), `--radius-pill`, `--color-surface` with a 1 px `--color-line` border, `small` text at 600 in ink, 14 px before the tag; chips wrap, 8 px apart. A tag too wide for the column (wide letters) ends with an ellipsis; its × reads the whole tag.
- **×:** a 44 × 44 px button that reaches 4 px above and below the pill and 6 px past its end, the × (18 px, muted; ink on hover) in its middle; keyboard focus: the 2 px accent ring.
- **Input and Add:** the text field of the form (48 px), and `pill-button--accent-outline` "Add" 8 px to its right; the input's error state (danger border) and the message below the row while a tag is refused.
- **Suggestion:** a plain button 44 px high holding a pill 36 px high with a 1 px dashed `--color-line` border and no fill, a muted "+" before the tag, `small` text at 600 in ink; pressed and hover: `--color-line` fill; keyboard focus: the accent ring around the pill. Its name is "Add tag <tag>". Shown while text is typed, and with an empty input while the field has the focus; none when nothing matches.

**Self-check** (for the chosen variants, in T-177 and T-178; the filter row checked in T-177: no sideways scroll of the page and 44 px targets at 320 px in the layout test, the on chip as the accent pill): a 30-character tag (`small` 14 px ≈ 210 px + padding) fits as one chip in the 288 px column at 320 px; 10 tags wrap in the form without a sideways scroll of the page, every × a 44 px target (checked in T-178 by the layout test, also with 30 wide letters); the on chip meets 4.5 : 1 (`--color-on-accent` on `--color-accent-fill`, as the accent pills); the Song view row keeps the T-151 values (at most 3 pills + "+N" on one line at 320 px: three 30-character tags do not fit, so a pill shortens with an ellipsis — its width is set in T-179, the whole tag shows after "+N" or in the form).

### Print a song (M101, T-124)

The paper of *Print song* ([Print a song](#print-a-song-m101)). Chosen by the CEO from a prototype (2026-12-11): the **compact** layout — "when printing you mostly want as much of the song as possible on one A4". Rejected: the song as on the screen in one column (a long song took three pages where the compact one takes one) and big print for a music stand (four pages). Following the columns of the screen in the print was left out: two columns of a usual line at the screen's size do not fit an A4 page, so it would almost never change anything (CEO, 2026-12-11). Chords underlined as well as bold: rejected (noisy above the words).

A4 portrait (the system's dialog can change the paper):

```
┌──────────────────────────────────────────┐
│ Oh My Darling, Clementine                │  title: the title font, black
│ Percy Montrose · Key: C → D              │  artist · key: smaller, dark grey
│                                          │
│ D                  │ D                   │  sheet: 10 pt, black;
│ In a cavern, ...   │ Oh my darling, ...  │  chords bold in black
│ ...                │ ...                 │  two columns, a thin grey rule
│                    │                     │  between them; the first column fills to
│ D                  │ D                   │  the end of the page, then the second;
│ Oh my darling, ... │ How I missed her... │  a block (verse, chorus) never split
└──────────────────────────────────────────┘
```

- **Colors:** its own values, not the theme tokens: black text and chords, dark grey for the artist line, comments and section marks, white paper — the same in the light and the dark theme. The values live in `app/styles/print.css`.
- **Header:** the title, then one line with the artist and `· Key: ` and the key as the chip shows it (`C`, or `C → D` when transposed); a song without a key shows only the artist. The header is never alone at the end of a page.
- **Not printed:** the stage bar, the More button, Add to setlist, the warning chip and its panel, the transpose panel, the source line, the video block, the menu and dialogs, the notice bar and the error dialog. An unreadable chord loses its warning mark.

## Notes for Design / Engineering

Song list (M001): the `Song` type, the fixed sort order and the accent-insensitive search are in `domain/songs.js`; the song repository is described in [ARCHITECTURE.md](../../../ARCHITECTURE.md).

Song view (M003): routing, the screens, the settings repository and the screen lock are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md).

Song format (M004): the code (`Song` type in `domain/songs.js`, the readers in `domain/`, the sheets in `ui/components/`) is described in [ARCHITECTURE.md](../../../ARCHITECTURE.md).

Manage songs (M005): storage, the song repository, the field rules (`domain/song-fields.js`), the routes, the router's history state, the song form's draft (`ui/song-draft.js`), the dialogs and the Content Security Policy are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md); the decision on the storage is [ADR P-0009](../decisions/P-0009-song-storage.md).

Columns on a wide screen (T-093):
- `domain/columns.js` (new, pure): the stored choice (`'one'` / `'columns'`, its check and default) and the number of columns from the available width, the longest line's width, the gap and the number of blocks. Unit-tested.
- `data/settings-repository.js`: `getColumns` / `setColumns` under the key `setlist.columns`, in memory when storage refuses — as the font size.
- `ui/components/plain-sheet.js` and `ui/components/chordpro-sheet.js`: wrap each block in an element so it can be kept whole (`break-inside: avoid`); the `chordpro` sections already are one; lines outside sections are grouped by empty lines.
- `ui/components/stage-button.js` and `stage-bar.js`: the Columns icon, a pressed (`aria-pressed`) state, the separator.
- `ui/stage.js`: the Columns action next to A− / A+; measures the longest line, decides whether the button shows and how many columns, and applies it; again on a window resize, a font size change and a new song (play mode). Stored with `setColumns`.
- `styles/stage.css` (columns of the sheet, the button's pressed state, the separator) and `song-screen.css` / `play-screen.css` (the wide page).
- The columns are CSS multi-column layout (`column-count`, balanced, `break-inside: avoid` on the blocks); the count is set by `ui/stage.js` from the measurement, so it follows the longest line and the number of blocks, not a fixed width. No new dependency, no ADR.

Transpose (T-098):
- `domain/chord-name.js` (new, pure): reads a chord into root, accidental, rest and bass (the pattern of `domain/chords.js`, which then uses it, so there is one chord pattern), and writes it back, in both notations. Shared with M010 (T-088 converts the names with it); whichever task comes first builds it.
- `domain/transpose.js` (new, pure): the key table (sharps or flats), the new key, transposing one chord, one `plain` chord line (keeping the columns) and the chords of a `chordpro` song. Unit-tested with the examples of the spec.
- `domain/songs.js` and `domain/song-fields.js`: the `transpose` field (whole number −11…+11, default 0, a bad value counts as 0 — not a damaged song; stored and written into files only when it is not 0), `songTranspose` and `stepTranspose`. `data/song-repository.js`: `setSongTranspose(id, shift)` saves it and the time of the last edit in one transaction; `updateSong` (the song form) keeps it.
- `domain/library-file-records.js`, `domain/import-plan.js`: the field in the file and in the *same content* compare (see [import-export.md](import-export.md)). The file format does not change its version: an older app ignores the unknown field.
- `ui/components/key-chip.js`: the button form with ▾ / ▴ and "<original> → <new>"; the list screens keep the plain form. `ui/components/transpose-panel.js` (new): the panel. `ui/components/stage-song.js`: the chip and the panel in the header; `plain-sheet.js` and `chordpro-sheet.js` get the transposed chords from `domain/transpose.js` (the sheets do not transpose themselves). `ui/transpose.js` (new, next to `ui/stage.js`): the chip's and the panel's actions — each tap saved at once, one after another, the screen's song part rendered again with the focus put back, Escape inside the panel; play mode closes the panel on a new song.
- No new dependency. No new ADR: P-0008 already keeps the text as written and lets transposition read the notation; the new field is recorded here and in [import-export.md](import-export.md).

Unreadable chords (T-101):
- `domain/unreadable-chords.js` (new, pure): the list of a song's unreadable chords in order (each written form once), whether its key is ambiguous, and whether the other notation would fix everything (the switch). Uses the chord pattern of `domain/chord-name.js` and the note rules of `domain/transpose.js` (its private `noteOf` / `readableChord` exported, or moved to `chord-name.js`, so there is one rule of what is ambiguous) and the bar marks of `domain/chords.js` (exported). Unit-tested with every example of the spec.
- `ui/components/plain-sheet.js` and `chordpro-sheet.js`: wrap each unreadable chord in an element with the mark class; they ask the domain which chords are unreadable (the sheets do not decide), and keep the transposed text for the others.
- `ui/components/unreadable-panel.js` (new): the warning chip and the panel. `ui/components/stage-song.js`: places the chip after the key chip and the panel in the header (Song view only; play mode passes no chip).
- `ui/unreadable.js` (new, next to `ui/transpose.js`): the chip's and the panel's actions — toggle, Escape, the switch (saved at once, the song part rendered again, focus to the key chip). Edit song is a link to the song form styled as a pill, as the Edit link of the stage top bar, so it needs no code. Only one header panel is open at a time: the open panel is held in one place the two modules share (`startSongPart` in `ui/stage.js`: the song shown and the header's open panel), not in each module.
- `data/song-repository.js`: `setSongNotation(id, notation)` saves the notation and the time of the last edit in one transaction, as `setSongTranspose`.
- `styles/tokens.css`: `--color-warn`, `--color-warn-tint`; `styles/stage.css`: the mark, the chip, the panel.
- No new dependency, no ADR: the notation is an existing field (P-0008), the switch only sets it.

Video (T-095), decision [ADR P-0011](../decisions/P-0011-embedded-video.md):
- `domain/youtube.js` (new, pure): `youtubeVideoId(text)` → the 11-character id or `null`, by the rules of *Video link* (read part by part from the raw text, not with `URL`, which quietly fixes what the rules reject — a backslash, the default port, `%` codes in the query; the host compared exactly against the accepted list, the id checked by its pattern); `youtubeEmbedUrl(id)` (`https://www.youtube-nocookie.com/embed/<id>?rel=0&playsinline=1&autoplay=1`) and `youtubeWatchUrl(id)`. Unit-tested with every accepted form and every rejected example of the spec.
- `domain/songs.js` (the `Song` type gets `video?: string`) and `domain/song-fields.js`: the field (one line, at most 300, cleaned like the source); `songFieldErrors` adds "Not a YouTube link." for a non-empty value without an id (the form); `validateSong` checks only the type and the length, so a stored or imported text that is not a link is kept and shows no video.
- `ui/screens/song-form-screen.js`: the field after Source, its hint, `inputmode="url"`, no autocorrect or capitalize; the message like the other field messages.
- `domain/library-file-records.js`, `domain/import-plan.js`: the field in the file (only when not empty) and in the *same content* compare ([import-export.md](import-export.md)); the file format keeps its version (an older app ignores the field).
- `ui/components/video-block.js` (new, pure): the box with the play button and the link, and the `<iframe>` of the player (`allow="autoplay; encrypted-media; picture-in-picture; fullscreen"`, `allowfullscreen`, `referrerpolicy="strict-origin-when-cross-origin"`, a `title`; no `sandbox` attribute, on purpose: the player needs scripts, its own origin and popups, so a sandbox would only break it), built from the id only with the safe rendering. `ui/video.js` (new, next to `ui/transpose.js`; components use no browser globals): on tap it puts the player in place of the box and focuses it; while the screen is shown it follows `navigator.onLine` and the `online` / `offline` events, and removes its listeners when the screen closes. The Song view places the block after its song part, outside it, so a transposition or a switch of the notation (which render only the song part again) leave a playing video alone (T-103); play mode places it at the end of its song (T-104).
- `app/index.html`: the Content Security Policy gets `frame-src https://www.youtube-nocookie.com` (without it `default-src 'self'` blocks the frame). `app/sw.js`: the new files (`domain/youtube.js`, `ui/components/video-block.js`) go into `FILES` and every task that changes app files bumps `VERSION`, as always (also for the new CSP in `index.html`); nothing else changes — it answers only from its cache of the app's files, and a frame from another site is not its client. An e2e test checks that opening a song with a video makes no request to YouTube before the tap.
- `data/settings-repository.js`: `getPlayVideo` / `setPlayVideo` under the key `setlist.playVideo` (a boolean, default `false`, in memory when storage refuses), as the font size. `ui/screens/settings-screen.js`: the *Play mode* section with a checkbox row ([settings.md](settings.md#play-mode-t-095)). `ui/screens/play-screen.js` reads the setting when its entry loads; `views/play-view.js` puts the block (only when the setting is on) in a place of its own after the song part, as the Song view does, so a transposition leaves a playing video alone; a move to another song renders that place again, so the player goes away (T-104).
- `styles/stage.css`: the block (box, button, offline text, link). README: one line in the privacy notes that playing a video loads it from YouTube.
- No new dependency; no YouTube script in the page (a plain `<iframe>`, not the IFrame Player API).

Chord notation (M010): the chord pattern with the German spelled names, the converter and `chordDisplay` (transposition first, then the conversion; unreadable chords marked as written), the keyed preference of `settings-repository.js` and the rule that screens read the setting and pass it down are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the header comments of `domain/chord-name.js`, `domain/chord-notation.js` and the sheets. No ADR: [ADR P-0008](../decisions/P-0008-song-format.md) stores the text as written.

Bringing songs in (M011): the header reader, the autofill, the start block, the clipboard and the AI prompt window are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md); the header is the contract [ChordPro for Setlist](../chordpro-contract.md) (its version changes with any change of the header), and a unit test keeps the app's AI prompt equal to the contract's.

Songs from the wild (M202): the readers are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the header comments of `domain/chords.js`, `chord-name.js`, `chordpro.js` and `song-header.js`; the corpus, how it was made and how its expectations are updated in the header of `tests/app/unit/songs-in-the-wild.test.js`; the report tool `node tools/song-report.js <folder> [--json]` (no lyrics in its output) in its own header; a song text file in [import-export.md](import-export.md#notes-for-design--engineering). The contract [ChordPro for Setlist](../chordpro-contract.md) follows each change of what the app reads.

Leaving by Back: a draft (M102): the router no longer stops a screen from being left; the song form keeps its draft in `ui/song-draft.js` when it is hidden, and asks on Cancel and Escape and in `beforeunload` itself — see [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the header comments of the two modules. A dialog may put its safe choice last (`safeLast`, the draft question).

Full screen (T-153, T-157): one module `ui/full-screen.js` and one corner toggle component serve both stage screens; the shared styles and the two stored keys are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the header comments of the modules.

Print a song (M101): the print stylesheet `app/styles/print.css` (its two columns without a script and why it uses `!important`) is described in its header comments and in [ARCHITECTURE.md](../../../ARCHITECTURE.md); the menu item's action in `ui/library-actions.js` only calls `window.print()`.

Song tags (M203), places in the code (from the M202 architecture review: name each place of a new song field):
- `domain/songs.js`: the `Song` type gets `tags?: string[]` (left out when empty, as `video`). The default notation constant of T-175 lives here too.
- `domain/song-tags.js` (new, pure): the one home of the tag rules — `cleanTag` (cleanLine of `song-fields.js` plus inner spaces), `tagKey` (`foldText` of `song-search.js`: the *same tag*), `songTags(list)` (clean, drop empty and repeated, sort), `libraryTags(songs)` (each tag once with its most used spelling and the number of songs, sorted), `spellingOf(tag, songs)` (the spelling already used), `suggestTags(text, songs, songTags)`, and `sameTags(a, b)` (as written, the order not counted: the form's *Unsaved changes* and the conflict step). Unit-tested with every example of the spec.
- `domain/song-fields.js`: `SONG_FIELD_LIMITS` gets `tag: 30` and a count limit `tags: 10`; `SongFields` gets `tags: string[]`; `cleanFields`, `fieldsOf` (no tags = `[]`), `sameFields` (compares the sorted lists, not `===`), `songFieldErrors` ("At most 10 tags.", "Too long: … at most 30." on the field `tags`) and `validateSong` (a missing `tags` is none; not a list of texts, more than 10 or a tag over 30 after cleaning is damage; the list is cleaned and sorted with `songTags`).
- **The two "same content" rules, different on purpose:** `contentKey` in `domain/import-plan.js` (import) and `contentOf` in `domain/sync-merge.js` (sync, the whole record without its times) both get the tags as the sorted list as written (`Folk` and `folk` differ: a spelling is the user's content, as the video). `contentOf` takes them by itself through `recordEntry`; `contentKey` lists its fields, so `tags` is added there and the import spec's *same content* rule names it.
- `domain/library-file-records.js`: the field in the file (only when not empty), read with `validateSong` as every field. `jsonVersion` stays 1 (an older app ignores the field, P-0010, P-0015).
- `domain/sync-file.js`: `SYNC_VERSION` 1 → 2 (a new field of `Song`, P-0015), so an older app refuses the cloud file and never drops the tags of other devices.
- `data/migrations.js`: `toVersion4` — the stored shape gets the optional field; no record changes (a song without `tags` has none). `tools/stored-shape.json` gets dbVersion 4. Tests: the step's unit test and the upgrade of a version-3 database in e2e.
- `data/sample-songs.js`: the tags of the samples (new installs and Reset data only).
- `ui/components/search-field.js`: the placeholder (one place for every song search); `ui/views/songs-view.js`: the no-match texts.
- `domain/song-search.js`: `SongQuery` gets `tag: string` (a `tagKey`, `''` for none); `songMatcher` matches the tags for the text and checks the tag — as its header comment planned, the callers do not change but pass the tag.
- `ui/components/tag-filter.js` (new): the row of chips (one component for the Songs screen and the picker); the two screens keep the tag that is on next to their search text (the Songs screen: in the state kept while the app is open).
- `ui/screens/song-form-screen.js` and `ui/components/tag-field.js` (new): the field, its suggestions and its messages; `ui/song-draft.js` keeps `tags` with the other fields. Until T-178 the form has no field: it keeps the song's tags unchanged (T-176), so an edit never drops them.
- `ui/components/stage-song.js`: the tag row of the Song view (play mode passes none); a tag sets the tag that is on in the Songs screen's kept state (the same state as its search text) and goes to the Songs screen; no new address (`#/?tag=` was rejected: a reload would keep a filter the spec says starts off, and the address would carry user text).
- `ui/components/sync-conflicts.js` (the version box of a conflict step): the tags line; the flow `ui/sync-conflicts.js` does not change ([sync.md — Conflicts](sync.md#conflicts)).
- `app/sw.js`: the new files in `FILES`, `VERSION` bumped by every task that changes app files.
- `docs/chordpro-contract.md` and the AI prompt do not change (tags are not in the header, M011).
- No new dependency. **No new ADR** (CEO, 2026-12-17): tags are one more optional field of the song; the versions follow P-0015 (`dbVersion` and `syncVersion` rise, `jsonVersion` does not). P-0008 gets a one-line note that `tags` is a field stored next to the text.

## Out of scope

- Manage songs (M005): import, export and backup are in [import-export.md](import-export.md); cleaning up text pasted from a website (an importer for that website, after the MVP); a preview of the song while typing; sync; a trash or undo for deleted songs; warning about songs with the same title; showing the id or dates anywhere but the edit form; a message in the app about iPhone keeping separate data.
- Song tags (M203): renaming or deleting a tag for all songs at once; filtering by more than one tag (and / or); a tag shown in the song rows; colours, icons or groups of tags; tags made by the app (from the key, the artist or the language); tags of setlists; a sort or a group of the list by tag; tags in play mode and in print; a `{tags}` or `{x_tags}` directive of ChordPro read by the autofill (in the [inbox](../../plan/inbox.md)); tags in the AI prompt (M011); adding the tags to samples already stored on a device.
- Print (M101): printing a setlist or several songs at once, a print preview of our own, settings for the paper (size, margins, columns, chords on or off) and the font size of the print — the system's print dialog has the paper settings.
- Filters other than a tag (e.g. by key), sorting options, favorites.
- In the Song view: previous / next song (that is play mode), a display of the current font size; a Full screen button in the stage top bar (T-157 puts it in the More menu), one full screen choice shared with play mode.
- Transpose (T-098): picking a target key from a list or a grid; a different key per setlist; a capo suggestion; rewriting the text in the new key; transposing songs with the notation `unknown`; showing the transposition in lists.
- Unreadable chords (T-101): fixing a chord in place or automatically (e.g. `CΔ7` → `Cmaj7`); jumping to the chord in the song form; hiding the warning for a song; marking in lists; marking songs with the notation `unknown`; lyric lines of a `plain` song that are almost chord lines.
- Video (T-095): other video sites; more than one video per song; a start time, a loop, a slower speed or any control of the video from the app (YouTube's own controls or *Open in YouTube*); a picture of the video before the tap; remembering an open player; a mini player that stays on screen while scrolling; a mark of songs with a video in the lists; searching by the video; a `{x_video}` directive in ChordPro (the video is a field of the song, in the Setlist file, whatever the format; CEO, 2026-12-06).
- Columns (T-093): choosing the number of columns by hand, a setting on the Settings screen, columns per song, splitting a block between columns, columns that scroll on their own (side by side, page by page).
- Bringing songs in (M011): converting "chords over lyrics" (or any other text) to ChordPro, fetching songs from websites, reading a photo or a PDF in the app (the AI chat or the private scripts do it); calling an AI from the app; a Web Share Target, a link that carries a song (a song text file comes in with *Import file*, M202: [import-export.md](import-export.md#a-song-text-m202)); reading the header on import of a Setlist file or in the edit form; a `{x_video}` directive; other header directives (`{subtitle}`, `{capo}`, `{composer}`, …) as fields; a translation of the AI prompt; a preview of the song in the form.
- Chord notation (M010): rewriting the stored text, key or notation into the chosen notation (also on export); a notation per song or per setlist other than the song's own; converting songs with the notation `unknown` or guessing their notation; re-spelling `#` and `b` (`A#` → `Bb`); the rarer spelled names `Eis`, `His`, `Ces`, `Fes`, `Hes` and double ones (`Eses`, `Fisis`); lowercase minor chords (`fis`, `a`); the setting in exported files or the backup; a setting per screen (Song view vs. play mode).
- Song format (M004): converting between formats (see *Bringing songs in* above); other ChordPro features — sections other than verse, chorus and bridge (shown without a mark), reading or drawing the content of tabs and grids (shown as written, M202), chord diagrams (`{define}`), header directives other than those of *Bringing songs in* (M011) as song fields, several songs in one text; formats other than `plain` and `chordpro` (e.g. tabs).

## Open questions

- Printing from an installed app on Android and iPhone (`window.print()` opens a print dialog or a share sheet) is checked later by the CEO on real devices, as the sharing of files.
- The Slovak words of *Tichá noc* were decided by the CEO on 2026-11-27: both Slovak songs count as folk songs and are used as found. One of the sources checked names Ladislav Hohoš as the author of the words (the others give no author); this is noted in the T-037 PR.

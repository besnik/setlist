# Design guidelines

What every Setlist screen shares: principles, tokens and components. Based on the [prototype reference](prototype-reference.md) — the CEO likes its look, so it is the starting point, not something to redo.
Add a token or component here only when a screen needs it (golden principle *Simplicity first*).

## Principles

All screens:

- **Minimal, clean, modern.** One centered column, generous whitespace, no decoration that carries no meaning.
- **Readable in a dark venue.** Dark mode is a first-class theme; text tokens keep strong contrast in both themes (see *Contrast*).
- **Mobile first.** Design for a 320 px wide phone first; tablet and desktop get the same column, centered.
- **Nothing widens the page.** The page scrolls vertically only. Every flex or grid child that holds text has `min-width: 0`, and long words wrap or end with an ellipsis.
- **Nothing hidden that matters.** No critical action behind a long press, a swipe only or a hover.
- **Leaving an edit screen.** A form that saves only when confirmed (the song form, the song picker, a question) has **Cancel** next to its Save or Done; Cancel closes without saving (asking first when there are unsaved changes). A screen that saves every change at once (Edit setlist) has the **back button** instead and no Save, Done or Cancel: there is nothing to confirm or undo (CEO, 2026-12-01). Every new edit screen follows one of the two, unless the CEO agrees otherwise for that screen.

There are two kinds of screens with different rules:

| | Browse screens | Stage screens |
|---|---|---|
| Examples | Song list, setlists, editing a song or setlist | Song view (M003), play mode (M007) |
| Used | Before and between gigs, full attention | While playing, one hand, a glance |
| Density | May be denser: several rows per screen, secondary text in `--color-muted` | Content first, controls few and large |
| Touch targets | At least `--touch-min` (44 px) | Every key control (font size, previous / next, close) at least `--touch-stage` (56 px), reachable with one tap of one finger; previous / next 64 px high |
| Text | Type scale below | Song text from 12 to 32 px in steps of 2 (default 16 px), chosen by the user |
| Chrome | Header, search, later the tab bar | As little as possible; no tab bar |

## Tokens (provisional)

Tokens are CSS custom properties defined once in the app's styles. Colors, type, spacing, radius and the sizes that define a component (its height, a column's width) use tokens; only small fixed sizes (1–2 px borders, an icon's size) may be raw values. **One source of truth** (golden principle *Understand the intent, then offer systematic options*): a size that several components share, or that the CEO asks to change, is one token set once — never the sum of padding, line height and font that happens to come out right, which drifts when one of them changes (the card list row, T-152). A raw component height that is still in the styles moves to a token when its component is next changed. A token that no M001 screen uses (marked *from M003/M005*) is added to the CSS only when its screen is built.

### Color

Provisional — taken from the prototype. The CEO decided to keep them through the MVP and to choose the brand colors later, together with a logo. By default the theme follows the system (`prefers-color-scheme`); from M101 the user can choose Light or Dark in Settings, which wins over the system, and the `theme-color` follows the app's theme ([settings.md — Theme](../specs/settings.md#theme-m101)). A chosen theme is the attribute `data-theme` on `<html>`; `tokens.css` defines every color for both themes, so a new color token gets its dark value in **both** dark blocks (the chosen Dark and Automatic with a dark system; a unit test checks they are equal) — never a color outside the tokens. The page declares `color-scheme` (`light dark`, or the chosen one) so native controls (scrollbars, the search field) match.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` | `#f3f4f6` | `#0e1013` | Page background; also the browser UI color (`theme-color`) |
| `--color-surface` | `#ffffff` | `#171a1f` | Rows, cards, search field |
| `--color-ink` | `#14171c` | `#eceef2` | Main text |
| `--color-muted` | `#677081` | `#9aa1ad` | Secondary text (artist, count, hints, placeholder) |
| `--color-line` | `#e1e4e9` | `#2a2f38` | Borders and dividers (decorative only) |
| `--color-accent` | `#e8501f` | `#ff7a4d` | Focus ring; later primary actions (next, save) |
| `--color-chord` | `#c2410c` | `#ffa27d` | Key chip text; chord lines of the song sheet (from M003) |
| `--color-tint` | `#fdece5` | `#2a1a14` | Key chip background |
| `--color-now` | 26 % accent in the surface | 38 % accent in the surface | The song being played in a list: the marked row of a setlist, the current song of the room panel (T-238); mixed from the accent, so each accent colour has its own |
| `--color-danger` | `#c8372a` | `#ff6b5e` | Destructive actions, error messages (from M005) |
| `--color-accent-fill` | `#c2410c` | `#ff7a4d` | Background of filled accent buttons: Save, Add (from M005); darker than the accent in light, so white text reads |
| `--color-accent-fill-end` | `#c2410c` | `#ff7a4d` | The end of the fill's diagonal blend (`--color-accent-fill-gradient`, painted over the fill); the fill itself for a colour of its own, the pair's other colour for a pair (T-154) |
| `--color-on-accent` | `#ffffff` | `#0e1013` | Text and icons on filled accent and danger buttons (from M005) |
| `--color-brand` | `#e8501f` | `#ff7a4d` | *Play* in the full name Play Setlist, as in the logo; the same with every accent colour; large bold text only (T-298) |
| `--color-warn` | `#a15c07` | `#f5b83d` | Warnings that are not errors: the warning chip and the ring of an unreadable chord (from T-101) |
| `--color-warn-tint` | `#fdf3d8` | `#2a2210` | Background of an unreadable chord, of the open warning chip (from T-101) and of the warning line |
| `--color-online` | `#2e9e5b` | `#4cc47c` | The dot of who is online in a live room, always beside the word (from T-222) |

#### Accent colours *(T-154)*

The five accent tokens above (`--color-accent`, `--color-chord`, `--color-tint`, `--color-accent-fill`, `--color-accent-fill-end`) are Orange's; the user can choose another accent colour in Settings ([settings.md — Accent colour](../specs/settings.md#accent-colour-m201)). Each colour is one block in `tokens.css` with its light (`--light-*`) and dark (`--dark-*`) values; a component uses only the `--color-*` tokens, never a colour of one accent. Filled accent buttons use `background-color: var(--color-accent-fill)` and `background-image: var(--color-accent-fill-gradient)`. Values, light / dark (accent · chord · tint · fill · fill end):

| Colour | Light | Dark |
|---|---|---|
| Orange (default) | `#e8501f` · `#c2410c` · `#fdece5` · `#c2410c` · `#c2410c` | `#ff7a4d` · `#ffa27d` · `#2a1a14` · `#ff7a4d` · `#ff7a4d` |
| Blue | `#2563eb` · `#1d4ed8` · `#e6eefd` · `#1d4ed8` · `#1d4ed8` | `#5b9bff` · `#93bbff` · `#14203a` · `#5b9bff` · `#5b9bff` |
| Teal | `#0d9488` · `#0f766e` · `#dff4f1` · `#0f766e` · `#0f766e` | `#2dd4bf` · `#7ee5d6` · `#10282a` · `#2dd4bf` · `#2dd4bf` |
| Violet | `#7c3aed` · `#6d28d9` · `#efe7fd` · `#6d28d9` · `#6d28d9` | `#a78bfa` · `#c4b5fd` · `#211a38` · `#a78bfa` · `#a78bfa` |
| Pink | `#db2777` · `#be185d` · `#fce7f1` · `#be185d` · `#be185d` | `#f472b6` · `#f9a8d4` · `#2e1522` · `#f472b6` · `#f472b6` |
| Graphite | `#475569` · `#334155` · `#e9edf2` · `#334155` · `#334155` | `#cbd5e1` · `#e2e8f0` · `#232830` · `#cbd5e1` · `#cbd5e1` |
| Ocean (pair) | `#2563eb` · `#1e40af` · `#e0f2fe` · `#1e3a8a` · `#0369a1` | `#38bdf8` · `#7dd3fc` · `#0c2433` · `#60a5fa` · `#38bdf8` |
| Forest (pair) | `#15803d` · `#166534` · `#d1fae5` · `#14532d` · `#047857` | `#34d399` · `#86efac` · `#0f2a1e` · `#4ade80` · `#6ee7b7` |
| Sunset (pair) | `#dc4a0c` · `#c2410c` · `#fef3c7` · `#c2410c` · `#b45309` | `#fb923c` · `#fdba74` · `#2e1c12` · `#fb923c` · `#fbbf24` |
| Berry (pair) | `#be185d` · `#9f1239` · `#fce7f3` · `#881337` · `#be185d` | `#f472b6` · `#f9a8d4` · `#2e1522` · `#f472b6` · `#fda4af` |

A new accent colour passes the same contrast as Orange (the table below: chord on tint, surface and bg; on-accent on the fill and its end; the fill on the surface — at least 4.5 : 1; the accent on bg at least 3 : 1); `tests/app/unit/accent-colours.test.js` checks every colour. A swatch of a colour in the Settings picker is a picture in `settings-screen.css`, not a token.

#### Contrast

Approximate WCAG contrast ratios:

| Pair | Light | Dark |
|---|---|---|
| ink on bg / surface | 16.3 / 18.0 | 16.4 / 15.0 |
| muted on bg / surface | 4.5 / 5.0 | 7.3 / 6.7 |
| chord on tint (key chip) | 4.5 | 8.5 |
| chord on surface | 5.2 | 8.9 |
| chord on bg (key on the page background) | 4.7 | 9.7 |
| chord on tint (Play button of a setlist card, T-152) | 4.5 | 8.5 |
| accent (focus ring) on bg | 3.4 | 7.4 |
| now on surface, in every accent colour (at least 1.35) | 1.4 | 2.0 |
| ink on now, in every accent colour (at least 4.5) | 12.9 | 7.5 |
| danger on surface / bg | 5.2 / 4.7 | 6.2 / 6.8 |
| on-accent on accent-fill | 5.2 | 7.4 |
| on-accent on danger | 5.2 | 6.8 |
| warn on bg / warn-tint | 4.7 / 4.7 | 10.7 / 8.8 |
| chord on warn-tint | 4.7 | 8.0 |

- Light `--color-muted` and the light key chip sit right at 4.5 : 1. Do not use them on anything darker than `--color-bg`, or below 13 px.
- White text on the light accent is about 3.8 : 1, which is enough only for large or bold text: so filled accent buttons (Save, Add in M005; next in M007) use `--color-accent-fill` with `--color-on-accent` text (5.2 : 1 light). In the dark theme the text on accent and danger is dark (`--color-on-accent`), because white on the light dark-theme accent is too faint.

### Typography

Fonts are self-hosted (see *Fonts*). Each stack falls back to system fonts.

| Token | Value |
|---|---|
| `--font-display` | `"Bricolage Grotesque", system-ui, sans-serif` — screen headings |
| `--font-body` | `"DM Sans", system-ui, sans-serif` — all UI text |
| `--font-mono` | `"JetBrains Mono", ui-monospace, monospace` — key chips; the song sheet (from M003) |

Type scale. Each step is a set of size, weight and line-height tokens, e.g. `--text-title-size`, `--text-title-weight`, `--text-title-leading`.

| Step | Font | Size | Weight | Line height | Use |
|---|---|---|---|---|---|
| `title` | display | 28 px | 700 | 1.15 | Screen heading ("Songs") |
| `heading` | body | 20 px | 600 | 1.25 | Heading of a block inside a screen ("Paste a song" of the New song form, M011) |
| `row` | body | 17 px | 600 | 1.25 | Row title (song title) |
| `body` | body | 16 px | 400 | 1.45 | Body text, search input, empty state |
| `small` | body | 14 px | 400 | 1.35 | Secondary text (artist, song count) |
| `chip` | mono | 13 px | 700 | 1 | Key chip |

- Inputs are 16 px or larger, otherwise iPhone Safari zooms in on focus.
- Stage screens: the song sheet uses `--font-mono` at the size the user chooses (`--sheet-size`, 12–32 px in steps of 2, default 16 px), line height 1.5; lyric lines 400 in `--color-ink`, chord lines 700 in `--color-chord` (from M003; layout in [songs.md](../specs/songs.md#song-view-screen-m003)).

### Spacing, shape, sizes

| Token | Value | Use |
|---|---|---|
| `--space-1` | 4 px | Tight gaps (title ↔ count) |
| `--space-2` | 8 px | Gap between rows |
| `--space-3` | 12 px | Row padding (vertical), gap text ↔ chip |
| `--space-4` | 16 px | Row padding (horizontal), section gaps, phone gutter |
| `--space-5` | 24 px | Top and bottom page padding, gutter from 600 px |
| `--space-6` | 32 px | Empty state padding |
| `--radius-chip` | 8 px | Key chip |
| `--radius-card` | 14 px | Rows, cards, search field, empty state |
| `--radius-dialog` | 20 px | Dialogs (from M005) |
| `--radius-pill` | 999 px | Pill buttons (from M005) |
| `--touch-min` | 44 px | Minimum touch target on browse screens |
| `--touch-stage` | 56 px | Minimum key control on stage screens (from M003) |
| `--row-height` | 90 px; 86 px with a mouse | Height of a card list row (T-152) and of a setlist card (T-156): two lines of text and room for a finger. With a mouse or touchpad (`(hover: hover) and (pointer: fine)`) 86 px, as no finger needs the room (T-156); touch screens keep 90 px at any size |
| `--row-inset` | 20 px | Side padding of a card list row (T-152) and the left padding of a setlist card (T-156) |
| `--content-max` | 720 px | Max width of the content column |
| `--gutter` | 16 px (< 600 px), 24 px (≥ 600 px) | Space between the column and the screen edge |

## Fonts

- Served by the app as **WOFF2** files from `app/assets/fonts/` (how they were made: its README) and loaded with `@font-face` (`font-display: swap`). Nothing comes from Google Fonts or another site.
- Only the files that screens use, with no italics. In M001 there are four, from M003 five:

| Family | Weight | Used for |
|---|---|---|
| Bricolage Grotesque | 700 | `title` |
| DM Sans | 400 | `body`, `small` |
| DM Sans | 600 | `heading`, `row` |
| JetBrains Mono | 700 | `chip`, chord lines of the song sheet (from M003) |
| JetBrains Mono | 400 | Lyric lines of the song sheet (from M003) |

- From M003: JetBrains Mono 400 for the lyric lines of the song sheet (a fifth file). Add a file only when a screen needs it.
- The fonts are under the SIL Open Font License: its license file ships next to the font files.
- Subset: Latin and Latin Extended (Central European letters such as č, ľ, ň). Glyphs a font does not have fall back to the system font.

## Components (M001)

### Page header

- The screen heading (`title`, `--color-ink`), with the count line below it (`small`, `--color-muted`) and a `--space-1` gap between them, e.g. "4 songs" or "1 song".
- Left-aligned in the column, directly at the top of the page (the page's top padding gives the space above it).
- There is no top app bar: the heading is the top of the screen.
- **List screens (T-150, T-152):** on the Songs and Setlists screens the count stands after the heading on the same line (`--space-2` apart, on its baseline; it wraps below on a very narrow screen), and the header sits in the *List top bar* (below).

### List top bar

- *(T-150; no line from T-152)* The top of the Songs screen, the Setlists screen and the song picker: the page header (and a search field) stay at the top of the window while the page scrolls (sticky, below the notice bar when it shows). Opaque `--color-bg`, so rows pass under it unseen; no line below it (CEO, T-152); padding 12 px `--gutter` 10 px, spanning the column and its gutters; the search field 10 px below the header. The screen has no top padding of its own.

### Screen top bar

- *(T-152)* The top of a browse screen that is opened from a list (the Setlist screen, Edit setlist, the live room screens): at the very top of the page (a screen with a top bar has no top padding of its own), sticky like the list top bar, opaque `--color-bg`, no line, padding `--space-2`; its 44 px buttons sit `--space-2` from the column's edges (the bar's side padding is the gutter minus 8 px), `--space-1` apart. Back (←) at the left; the screen's buttons at the right (Edit, More; Rename). The buttons are **plain**: no surface, the icon in ink; `--color-surface` while pressed. A screen may put its heading in the bar (Edit setlist: `h1` in `--font-display` 700 at the `heading` size, one line with an ellipsis); otherwise the heading follows below the bar, `--space-2` from it, with its count line.

### Search field

- Native search input. Full column width, 48 px high, `--radius-card`, `--color-surface` background, 1 px `--color-line` border, padding 0 `--space-4`.
- Text uses the `body` step in `--color-ink`. The placeholder uses `--color-muted`.
- **States:**
  - **Empty:** shows the placeholder.
  - **Filled:** shows the text and the browser's built-in clear button, if the browser has one.
  - **Focus:** the border turns `--color-accent` and a 2 px `--color-accent` outline (offset 0) is added around it.
- **Magnifier (T-150):** a 20 px magnifier (inline SVG, 2 px stroke, `--color-muted`) 14 px from the left edge, vertically centered; the text starts after it (left padding 44 px). It is decoration (`aria-hidden`): the field's name stays "Search songs". Every search field has it (the Songs screen, the song picker, Export songs).
- No custom clear button: the browser's own one, where it has one.

### Tag filter row *(M203, T-177)*

- One line of toggle chips below a song search field (the Songs screen, the song picker), in the list top bar: every tag of the songbook, sorted. When they do not fit, the row scrolls sideways and reaches the window's edges, so the chip cut at the edge shows there is more; the page never scrolls sideways. No scrollbar on a touch screen; a thin one with a mouse. 8 px below the search field, 10 px above the end of the bar.
- **Chip:** a 44 px high button holding a 36 px pill: `--radius-pill`, `--color-surface`, 1 px `--color-line` border, `small` text at 600 in ink, 14 px at the sides, 8 px apart; it never shrinks. On (`aria-pressed="true"`): the accent pill's fill with `--color-on-accent` text. Pressed and hover (mouse): a `--color-line` pill. Keyboard focus: a 2 px `--color-accent` ring 2 px around the pill. Details and the rejected variants: [songs.md — Song tags (M203)](../specs/songs.md#song-tags-m203-1).

### Song row

```
┌──────────────────────────────────────┐
│ House of the Rising Sun        ┌──┐  │   title: row, ink, 1 line, ellipsis
│ Traditional                    │Am│  │   artist: small, muted, 1 line, ellipsis
└──────────────────────────────────────┘   chip: vertically centered
```

- **Box:** `--color-surface` background, `--radius-card`, no border, no fixed height (about 66 px with one-line title and artist), padding `--space-3` `--space-4`. Rows are separated by a `--space-2` gap.
- **Layout:** two columns. The text column takes the remaining width (`min-width: 0`, so the ellipsis works). The chip column has its natural width, never shrinks, and has a `--space-3` gap before it.
- **Title and artist:**
  - The title uses `row` in `--color-ink`.
  - The artist uses `small` in `--color-muted`, 2 px below the title, and reads "Unknown artist" when empty.
  - Both stay on one line (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`).
- **Key chip:** `chip` in `--color-chord` on `--color-tint`, padding `--space-1` `--space-2`, `--radius-chip`. It is left out when the song has no key.
- **Card list (T-152; the Songs screen, a setlist, Edit setlist, the song picker):** the rows sit in one card: `--color-surface`, `--radius-card`, the column's width, no gap; a 1 px `--color-line` line between rows; each row `--row-height` (90 px; 86 px with a mouse) high, its content centered, with a padding of `--space-3` top and bottom (only the least room should the content grow) and `--row-inset` (20 px) at the sides; an edit row with its buttons 64 px and 4 px; no radius of its own. The height is set once, by the token, not by the padding, so it does not drift when a font or a line changes. The key keeps its chip. Pressed and hover (mouse): `--color-line`; keyboard focus on a song row and on a setlist card: **the cursor**, a 3 px dashed accent outline, offset −5 px, with rounded corners (`--radius-card`), so it stands apart from the marked row (CEO, T-235; [keyboard-and-pedal.md](../specs/keyboard-and-pedal.md#ux-and-visual-design)); on a checkbox row: the 2 px accent outline inside the row (offset −2 px). It replaced the flat list of T-150 (rows on the page background divided by lines): the CEO prefers rows set apart by their background (2026-12-15). The checkbox rows of Export songs and Export setlists stay separate boxes.
  - **Song lists are a card list, setlists are cards** (CEO, 2026-12-15): a setlist is a card of its own (it has its own action, Play); songs share one card. Separate song cards with a gap were tried and rejected: the card list keeps the two kinds of list apart, fits more songs on a phone and looks calmer. The first version of the card list showed the key as plain text, 64 px rows and a 12 px 16 px padding; the CEO found it cramped, so the chip came back with 90 px rows and a wider padding.
- **Match (T-150):** while searching, the first place where the search text matches the title and the artist is underlined: 2 px `--color-accent`, 3 px below the text; the text keeps its color.
- **Marked row** (the song a setlist is continued with): `--color-now` background, also on hover and when pressed, and an 8 px `--color-accent` edge drawn inside the left side (`box-shadow: inset`); `aria-current="true"`. The key chip sits on `--color-surface` there, so it still shows (T-152); the position and the artist are in ink, as muted is too weak there. While the cursor is on the row, it replaces the edge. Chosen by the CEO in a prototype (T-238, 2026-12-23); rejected: a ▶ mark in place of the position, the row in the accent fill.
- **States in M001:** only the default state; rows are not interactive.
- **From M003:** the whole row is a link that opens the Song view (no underline, colors as above).
- **From M006:** in a setlist the row starts with the song's position: a column right-aligned, `row` step in `--color-muted` (just `10`, no dot), `--space-3` before the text. *(T-152)* The column is as wide as the setlist's longest number (1, 2 or 3 digits; `1ch` per digit, the list's `data-digits`), with all digits one width (`tabular-nums`), so the numbers line up and "100" never reaches into the row's padding or the title (it had a fixed 24 px before).
  - Pointer cursor. Hover (mouse) and pressed: background `--color-line`.
  - Keyboard focus: the cursor (*Card list*).

### Empty state

- Replaces the list. A transparent box at full column width, with a 2 px dashed `--color-line` border, `--radius-card` and padding `--space-6` `--space-4`.
- Centered text using `body` in `--color-muted`: "No songs found."
- The text carries the message; the faint dashed border only frames it.
- **With actions (T-150, the Songs screen):** an optional 40 px line icon (`--color-muted`, 1.6 px stroke) on top, then a title in the `row` step in ink (`--space-3` below the icon), a line in `body` muted (`--space-1` below), and pills centered, `--space-2` apart, `--space-4` below the text: the putting-aside one a plain outline pill, the main one an accent pill on the right (*Import file*, *Add song*; *Clear search* alone).

### Later components

Specified with their milestone; the look comes from the [prototype reference](prototype-reference.md):

- **Tab bar** (M006): see *Components (M006)* below.
- **Stage top bar and stage button** (M003, Edit from M005): see *Components (M007)* below.
- **Play bar** (M007): see *Components (M007)* below.
- **Dialogs and forms** (M005): see *Components (M005)* below.

## Components (M005)

Used first by the song form ([songs.md](../specs/songs.md#manage-songs-m005-1)); shared, so later forms (setlists, M006) reuse them.

### Pill button

- At least 44 px high (`--touch-min`), padding 0 `--space-4`, `--radius-pill`, text in the `row` step (17 px, 600), one line. An icon before the label (▶ Play, + Add songs) is 20 px, `--space-2` from it.
- **Plain:** `--color-surface` background, `--color-ink` text, no border (Cancel, Keep editing, Close).
- **Accent:** `--color-accent-fill` background, `--color-on-accent` text (Save, Continue editing).
- **Danger:** `--color-danger` background, `--color-on-accent` text (Delete and Discard in a question).
- **Danger outline:** `--color-surface` background, `--color-danger` text and 1 px border (Delete song at the end of the edit form).
- **Accent outline:** `--color-surface` background, `--color-accent-fill` text and 1 px border (Reload in the notice bar, M101): easy to find, lighter than a filled button.
- **Plain outline:** `--color-surface` background, `--color-ink` text and 1 px `--color-line` border, where a plain pill would not show on a surface card (Copy address of the About screen, M101; Disconnect and the choices of a sync conflict, M104).
- **Quiet text button** (not a pill): underlined `body` text in `--color-muted`, `--touch-min` high, centered below the pills, for a rare action that must not be tapped by mistake (Remove of the guest setlist, T-226). Pressed it is in `--color-ink`; the focus as below.
- States: pressed — plain and the outlines `--color-line`, accent and danger 85 % brightness (`filter: brightness(0.85)`); keyboard focus — 2 px `--color-accent` outline, offset 2 px; disabled — opacity 0.4.

### Round add button

- 44 × 44 px, `--radius-pill`, `--color-accent-fill` background, a plus drawn as an inline SVG (20 px, 2 px stroke, `--color-on-accent`). Name shown as a tooltip with a mouse ("Add song"). States as the accent pill.

### Text field

- The look of the search field: full width, 48 px high, `--radius-card`, `--color-surface`, 1 px `--color-line` border, padding 0 `--space-4`, `body` text in ink; focus — `--color-accent` border and a 2 px `--color-accent` outline.
- Label above it: `small` size at 600 weight, `--color-ink`, `--space-1` gap.
- **Error:** the border turns `--color-danger`; the message below it (`small`, `--color-danger`, `--space-1` gap).
- A multi-line variant (text area) sets its own font, height and wrapping (song text: see the spec).

### Radio choice

- The native radio button and its label in one row at least 44 px high; the whole row is the target. `accent-color: var(--color-accent)`; label in `body`, ink. Choices stack vertically.

### Swatch choice *(T-154)*

- A radio choice of colours shown as a grid of round swatches (Settings, Accent colour): columns of at least 56 px, 8 px gap; each item a 40 px circle with its name below in the chip size, muted. The native radio is unseen and covers the item, so the whole item (at least 44 px high) is the target and the keyboard works as with any radio. Chosen: a 2 px ring in ink with a 2 px gap of the surface, the name in ink at 600; keyboard focus: the accent ring. For a long list of short choices that are best told apart by sight; other choices use the radio choice above.

### Help button

- A "?" in a 24 px circle (1.5 px `--color-muted` border, `small` 600 `--color-muted`), next to a label with a `--space-2` gap, with a 44 × 44 px touch target around it. Name "Help: <label>" as a tooltip. Opens a dialog with its title and content (given by the screen).

### Dialog

- The native `<dialog>`, opened as a modal. Backdrop: black at 40 % opacity (both themes).
- **Below 600 px: a bottom sheet** — full screen width, at the bottom, `--radius-dialog` on the top corners only, padding `--space-5` `--space-4` plus the safe area at the bottom, at most 85 % of the screen height (its content scrolls inside).
- **From 600 px: a centered card** — at most 420 px wide and 85 % of the screen height (its content scrolls inside), `--radius-dialog`, padding `--space-5`.
- Background `--color-surface`. Title in the `row` step (wraps), `--space-3` below it; text in `body`; buttons at the end, right-aligned, `--space-2` apart, `--space-5` above them. The safe choice is the first button (plain), the other on the right; it gets the focus on open. When the safe choice is also the recommended one (Continue editing of the draft question, M102), it is the accent button, last, on the right, and still gets the focus.
- Closes with its buttons, Escape, Back or a tap on the backdrop (all count as the safe choice). Focus returns to the button that opened it.

### Notice bar

- Fixed at the top of the window, full width, above every screen: `--color-surface`, 1 px `--color-line` bottom border, padding `--space-2` `--gutter`, the text (`body`, ink) and one accent outline pill button on the right ("Reload").
- It takes its own room (M101): the page moves down by the bar's height (`--notice-height`, also the `top` of the sticky bars of the Song view, play mode and the song form), so the bar covers no button of the screen.

### Failure message

- A box in the flow of a screen: `--color-surface`, a 4 px `--color-danger` bar on the left, `--radius-card`, padding `--space-3` `--space-4`, `body` text in ink.

### Reminder card

- *(M101, the backup reminder of the Songs screen, [import-export.md](../specs/import-export.md#backup-reminder-card-m101-t-122))* A box in the flow of a screen that asks for an action that is not urgent: built like the failure message, with a 4 px `--color-accent` bar on the left (not danger: nothing failed), `--space-4` above it. A title in `body` semibold, one line in `small` muted, `--space-1` apart; below, `--space-3` apart, two pills right-aligned and `--space-2` apart: the putting-off one plain without its fill (*Not now*), the action an accent outline pill (*Back up*), so the card holds one button that stands out and never outshouts the screen's Add button.

### Link row

- *(M101, the About screen, [settings.md](../specs/settings.md#about-screen-m101))* A link to a web page that fills a whole row of a card, at least `--touch-min` high: the label in `row` ink, an optional note below in `small` muted (2 px apart), and a 20 px "opens outside" icon at the end in muted; the page opens in a new tab. Rows of one list are divided by a 1 px `--color-line` line; the list sits flush in the card's padding. A press dims the row.
- *(M211, T-187)* The link row is for pages outside the app. A page of the app itself that a new user must find (the *User guide* of the About screen) is a **guide card** instead, because a plain row reads like text: a link in a `--space-4` padded card, a 2 px `--color-accent` frame on `--color-tint`, a 48 px accent square with a book icon (24 px, 2 px stroke) at the start, the label in `row` size at 700 weight with a `small` muted note below, and "Open ›" in accent at 700 weight at the end; the page opens in the same window. A press dims the card.

## Components (M006)

Used first by the setlist screens ([setlists.md](../specs/setlists.md#ux-and-visual-design)).

### Tab bar

- Fixed at the bottom of the window, on the Songs, Setlists and Band screens only. Background `--color-bg` at 85 % opacity with a 12 px backdrop blur (plain `--color-bg` without blur support), 1 px `--color-line` top border, 56 px high plus the safe area at the bottom.
- Three tabs (Band since M300, [live-room.md](../specs/live-room.md#band-tab)), sharing the content column's width; each an icon (inline SVG, 24 px, 2 px stroke: Songs a music note — two eighth notes, from T-150, replacing three lines that read as a menu; Setlists a numbered list; Band two people) above its label (`small` at 600 weight). Active in `--color-accent`, the others in `--color-muted`. The whole tab is the target. Keyboard focus: the 2 px accent outline.
- Screens with the bar add its height, the safe area and `--space-5` to their bottom padding.

### Back button

- A round button like the add button, 44 × 44 px, on `--color-surface`, an arrow ← drawn as an inline SVG (20 px, 2 px stroke, `--color-ink`). In the flow at the top of a browse screen, above the heading (Settings, About); plain, at the left of the screen top bar on the Setlist, Edit setlist and live room screens (T-152). Name as a tooltip ("Back to setlists").

### Row buttons

- Round, 44 × 44 px, transparent, an inline SVG icon (20 px, 2 px stroke) in `--color-ink` (Remove in `--color-muted`). Remove sits at the start of the row and Move up and Move down side by side at its end (T-152; stacked before, which made a row about 100 px high), so a delete is never next to a move. Pressed and hover: `--color-line` background; disabled: faded, a tap does nothing; keyboard focus: the accent outline. Names as tooltips.

### Checkbox row

- The song row with a native checkbox (22 px, `accent-color: var(--color-accent)`) in front of the text, a `--space-3` gap. The whole row toggles it. Checked: the row background is `--color-tint`. Inside a dialog: no row background (also when checked), no side padding, rows separated by 1 px `--color-line`; a name in `row` and a count in `small` muted, each on one line with an ellipsis. Disabled (a full setlist): the box and text faded to 50 %, a tap does nothing.

### Bottom action bar

- Fixed at the bottom of the window (the song picker, Export songs; the Setlist screen with Add songs and Play, where Play takes 1.6 times the width of Add songs, T-152 — kept over pills under the heading because Play stays in reach however far the list is scrolled, CEO 2026-12-15): `--color-bg`, 1 px `--color-line` top border, padding `--space-2` `--gutter` plus the safe area; two pill buttons sharing the column's width with a `--space-2` gap. A button may be disabled (the pill's disabled state: faded to 40 %), e.g. Export with no song checked.

## Components (M007)

Used first by the Song view ([songs.md](../specs/songs.md#song-view-screen-m003)), moved here when play mode ([play-mode.md](../specs/play-mode.md#ux-and-visual-design)) became their second screen. The song header, sheet and source line stay specified in [songs.md](../specs/songs.md#song-view-screen-m003) and are shared by play mode.

### Stage top bar

- Sticky at the top of a stage screen, full column width (in the 720 px column the bar spans the column only), opaque `--color-bg` background (the text scrolls under it unseen), 1 px `--color-line` below it, padding `--space-2` top and bottom: 73 px high (8 + 56 + 8 + 1).
- The screen's column has no top padding, so the bar sits at the very top from the start.
- Items `--space-1` apart, so the bar fits a 320 px phone (T-151).
- Left: Close (×) and Edit (✎) as **plain** stage buttons. Close and Edit both leave the screen, so a mis-tap between them is harmless. In a live room play mode has the Room button in the place of Edit ([live-room.md](../specs/live-room.md#ux-and-visual-design), T-224).
- Right: on a wide screen the Columns button first, with a 1 px separator after it ([songs.md](../specs/songs.md#columns-on-a-wide-screen-t-093)); in play mode the Full screen toggle ([play-mode.md](../specs/play-mode.md#full-screen-m201); the Song view turns full screen on from its More menu instead, [songs.md](../specs/songs.md#song-view-m003), T-157); then the **font size group**: A− and A+ joined in one 56 px high pill (`--color-surface`, each half 48 px wide, a 1 px × 24 px `--color-line` divider between them); last the screen's More button, when it has one (the Song view; play mode has none).
- Middle: the **song's title** while the title of the song header is scrolled under the bar — `--font-display` at the `heading` size, 700, one line with an ellipsis, `--space-2` padding; hidden from screen readers (the heading is in the page). Only from 480 px wide: on a phone in portrait there is no room. At the top of the song the middle is empty; the header's title wraps there (T-151, CEO's choice of prototype variant B, 2026-12-15).

### Stage button

- Round, `--touch-stage` (56 px), `--color-surface`, no border; content in `--color-ink`. **Plain** (Close, Edit; T-151): the same 56 px target with no surface, only the icon; the surface shows while pressed. In the font size group the buttons take the group's surface. Close is a drawn ×, Edit a drawn pencil (inline SVG, 24 px, 2 px stroke); A− / A+ are text in the `row` step with a real minus sign (−).
- Each has a name shown as a tooltip with a mouse — "Close", "Edit song", "Columns", "Full screen", "Smaller text", "Larger text".
- A toggle (Columns) shows its pressed state with `--color-accent-fill` and its content in `--color-on-accent`. Full screen is the exception: on, it keeps its look and gets a 2 px `--color-accent` ring inside its edge ([play-mode.md](../specs/play-mode.md#full-screen-m201)).
- Pressed: `--color-line` background. Keyboard focus: the 2 px accent outline, offset 2 px. Disabled (a font size limit): faded to 40 %, a tap does nothing.
- With an address it is a link that looks the same (Edit opens the edit form).

### Play bar

Used by play mode ([play-mode.md](../specs/play-mode.md#ux-and-visual-design)), below the stage top bar and the song.

- Fixed at the bottom of the window, opaque `--color-bg` background (the song scrolls under it unseen), 1 px `--color-line` above it, padding `--space-2` `--gutter` plus the bottom safe area: 81 px high (1 + 8 + 64 + 8) without it. In the 720 px column the row spans the column, the background the full window width. The screen's bottom padding grows by the bar's height, so the last line can scroll above it.
- One row, `--space-2` apart: Previous, the position block, Next.
- **Previous:** 64 × 64 px, `--radius-pill`, `--color-surface`, a drawn left chevron in ink (inline SVG, 28 px, 2.5 px stroke); name "Previous song".
- **Next:** 96 × 64 px, `--radius-pill`, `--color-accent-fill` with a drawn right chevron in `--color-on-accent`; name "Next song". The wider and the only colored button, on the right thumb's side.
- States: pressed — Previous `--color-line`, Next 85 % brightness; keyboard focus — the 2 px accent outline, offset 2 px; disabled (no song in that direction) — faded to 40 %, a tap does nothing, and the button keeps the keyboard focus (`aria-disabled`, not `disabled`).
- **Position block:** centered, takes the remaining width. Line 1: the position (`3 / 12`) in the `row` step, ink, tabular figures. Line 2: "Next: <title>" or the end label ("End of setlist") in `small`, `--color-muted`, one line with an ellipsis.

## Components (M008)

Used by the Songs, Setlists and Band screens, the Setlist screen and the Song view ([import-export.md](../specs/import-export.md#ux-and-visual-design)).

### More button

- One pattern: the More button sits at the right of a screen's heading (top-aligned with its first line) — on a stage screen last in the stage top bar (the Song view, T-151) — and its menu holds the actions for what the screen shows — the songbook on the list screens, the setlist, the song. Every export is an item named *Export …*, the backup of the whole songbook *Back up everything* (Songs screen only); the Band screen's holds only Settings and About Setlist (T-297); no item ends with "…" (CEO, 2026-12-15).
- Round, 44 × 44 px, `--color-surface`, three dots drawn as an inline SVG (20 px, `--color-ink`); name "More" as a tooltip. On the list screens right-most in the page header, the Add button `--space-2` to its left; in the stage top bar 56 × 56 px, as a stage button; elsewhere `--space-3` from the heading, which wraps beside it. States as the plain pill.

### Menu

- A card opened by a button and placed below it (4 px gap, right edges aligned), floating above the page without a backdrop: `--color-surface`, 1 px `--color-line` border, `--radius-card`, padding `--space-1` 0, 240 px wide (at most the column's width).
- Items: full width, 48 px high, padding 0 `--space-4`, `body` in ink, one line. Pressed and hover: `--color-line`; keyboard focus: the 2 px accent outline, inset.
- Icon before the label: 20 px, 2 px line, `--color-muted`, `--space-3` gap to the label, flush to the item's padding; one icon per action on every menu (import ↓, export ↑, backup archive box, settings gear, info circle, print printer). The label is the item's name; the icon is `aria-hidden`.
- Divider: 1 px `--color-line`, `--space-1` above and below, before Settings in the Songs and Setlists menus (it splits the file actions from the app's own screens); none in the one-group menus.
- Opens with the focus on the first item; arrows, Home and End move, Enter and Space choose; Escape, the Android back gesture and a tap outside close it, and the focus returns to the button.

### Dialog with stacked buttons

- For a question with more than two answers (the import conflict question): the buttons stack, full width, `--space-2` apart, the recommended one (accent) first and the safe one last. The title gets the focus (not the safe button: Safari scrolls the dialog to a focused last button), so the dialog opens scrolled to its top; the safe one is still what Escape, a tap outside and Back choose.

### Warning line *(T-222)*

- One line that says why something does not work now or that somebody waits (the live room's card and screens): `small` in `--color-warn` on `--color-warn-tint`, `--radius-chip`, padding `--space-2` `--space-3`, `--space-3` below what it belongs to. It is the class `.warn-line`; the place around it is a `role="status"` when it comes by itself.

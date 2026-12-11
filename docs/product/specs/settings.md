# Settings

- **Status:** approved

## Purpose

One place for what applies to the whole app rather than to one song or setlist. Its first content is a way to start again: the CEO (and any user trying the app out) adds test songs and setlists and needs to get back to the sample data of the very first start without clearing the browser's data by hand. Scope and the CEO's agreements: [M009](../../plan/milestones/M009-settings-data.md); the reset forgetting play mode's places, the failure message and the Songs screen after a reset were confirmed with the spec PR (CEO, 2026-12-05).

## Behavior

### Settings screen *(M009)*

- Rule: **Settings…** is the last item of the More menu on the Songs screen and on the Setlists screen (see [import-export.md — The More menu](import-export.md#the-more-menu)). Choosing it opens the Settings screen. The Setlist screen and the Song view have no Settings item: their menus act on one setlist or one song.
- Rule: the Settings screen has its own address, `#/settings`. Given that address is opened or reloaded, then the Settings screen shows.
- Rule: the heading reads "Settings". Below it the settings are grouped in sections, each with a section heading. The sections, in this order: **Chords** (M010), **Play mode** (T-095), **Theme** (M101), **About** (M101) and **Data** (the danger action stays last).
- Rule: a back button sits at the top left (name "Back"). The back button, Escape, the browser's Back button and the Android back gesture lead to the screen the Settings screen was opened from (the Songs or the Setlists screen, with its search text and scroll position as they were). Given the Settings screen was opened by its address (a reload, a link, a typed address), then the back button shows the Songs screen; the app never leaves to the previous website.
- Rule: the Settings screen has no tab bar (as the Edit setlist screen; it is not one of the two list screens).
- Rule: a setting is saved as soon as it is changed; the screen has no Save or Cancel. (*Show videos in play mode*, T-095, and *Chord notation*, M010.)

### Chord notation *(M010)*

Which letters the musician reads for B and B flat, whatever notation a song was written in. What the setting converts and where: [songs.md — Chord notation](songs.md#chord-notation-m010). Scope and the CEO's agreements: [M010](../../plan/milestones/M010-chord-notation.md).

- Rule: the *Chords* section has one setting, **Chord notation**, a radio choice with three values, in this order:
  - **As written** — "Chords as typed in each song." (the default);
  - **International — B, Bb** — "Songs in German notation show H as B and B as Bb.";
  - **German — H, B** — "Songs in International notation show B as H and Bb as B."
- Rule: below the choice a muted text reads: "Songs keep their own notation; only the display changes. Songs with notation Not sure are always shown as written."
- Rule: the setting is saved as soon as a value is chosen (no Save); every screen shown after it, also the one Back returns to, shows the chords in the new notation ([songs.md — Chord notation](songs.md#chord-notation-m010)).
- Rule: the setting belongs to the device, as the font size: it is remembered across restarts of the app and updates, it is not in exported files or the backup, and *Reset data…* does not change it. Given the stored value cannot be read or is not one of the three, then *As written* is used; given the browser does not allow storing it, then the choice still works for as long as the app stays open.

### Play mode *(T-095)*

- Rule: the *Play mode* section has one setting, a checkbox row **Show videos in play mode**, with a muted text below its label: "Songs with a YouTube link show the video at the end of the song, as in the Song view." Default: off (on stage a video distracts and there is often no network; at home the Song view shows it).
- Rule: given it is on, then play mode shows the video block of a song with a video ([play-mode.md](play-mode.md#content)); given it is off, it shows nothing of the video. The Song view always shows the video block; the setting does not change it.
- Rule: the setting belongs to the device, as the font size: it is remembered across restarts of the app and updates, it is not in exported files or the backup, and *Reset data…* does not change it. Given the stored value cannot be read or is not valid, then it is off; given the browser does not allow storing it, then the checkbox still works for as long as the app stays open.

### Theme *(M101)*

Which colors the app uses. The colors of both themes are in the [design guidelines](../design/guidelines.md); the app has followed the system setting since M001 ([app-shell.md — Theme](app-shell.md#theme)).

- Rule: the *Theme* section has one setting, **Theme**, a radio choice with three values, in this order:
  - **Automatic** — "Follows the system setting." (the default);
  - **Light** — "Light colors, also when the system is dark.";
  - **Dark** — "Dark colors, also when the system is light.".
- Rule: the setting is saved as soon as a value is chosen (no Save), and the whole app takes the new colors at once, also the screens below it and the one Back returns to; no reload is needed.
- Rule: given *Automatic*, then the app follows the system setting and switches with it while it is open (as before M101).
- Rule: given *Light* or *Dark*, then a change of the system setting changes nothing in the app.
- Rule: the colors of the browser's own bar (the theme color of the web page) follow the app's theme, not the system's: also when *Automatic* is on and the system setting changes while the app is open.
- Rule: given a stored *Light* or *Dark*, then the very first picture of the app on every start already has these colors (no flash of the other theme), without an inline script (the Content-Security-Policy forbids it). Given the code that sets the first colors cannot run, then the app still starts, in the system's colors, and applies the stored choice as soon as the app's code runs. Checked by a test that reads the colors before the app's own code has run (T-123).
- Rule: the setting belongs to the device, as the font size: it is remembered across restarts of the app and updates, it is not in exported files or the backup, and *Reset data…* does not change it. Given the stored value cannot be read or is not one of the three, then *Automatic* is used; given the browser does not allow storage, the choice is kept while the app is open.
- Rule: a printed song is always dark on white, whichever theme is chosen ([songs.md — Print a song](songs.md#print-a-song-m101)).

### About and feedback *(M101)*

A place for who makes Setlist, which version this is and where to turn with a problem, a question or an idea. Musicians do not use GitHub, so the contact is an e-mail address.

- Rule: the *About* section of the Settings screen has one row, **About Setlist**, a link row with an arrow. Choosing it opens the About screen, address `#/about`. Given that address is opened or reloaded, then the About screen shows.
- Rule: the About screen has a back button at the top left, as the Settings screen; the back button, Escape, the browser's Back button and the Android back gesture lead to the screen it was opened from (Settings). Given it was opened by its address, then the back button shows Settings. It has no tab bar.
- Rule: the screen shows, from the top: the heading "About Setlist"; a short text (what Setlist is, that it is free and open source under the MIT license, that it has no accounts and no tracking, and that the songs stay on the device); the **version** of the app, e.g. `Version 2026.11.30`; the links; and the block **Help and feedback**.
- Rule: the version moves here from the bottom of the Songs screen ([install-offline.md](install-offline.md#updates)): the Songs screen no longer shows it.
- Rule: the **Homepage** and **Documentation** links open the page in the browser (a new tab). A link shows only when that page exists: until it does, the screen does not show it (no dead link). Each shows a muted note, "Needs an internet connection".
- Rule: **Help and feedback** has three rows, each opening a new e-mail to the contact address in the user's mail app (`mailto:`): **Report a problem**, **Ask a question**, **Suggest a feature**. Each has its own subject ("Setlist: problem", "Setlist: question", "Setlist: idea"). The body starts with an empty line for the user's text, followed by one line with the app version and the browser's name and version (the browser's own user agent text, as the browser reports it; given it is empty, the word "unknown"). The e-mail holds no songs, setlists or other data, and the user sees and can change the whole text before sending.
- Rule: below the rows the address is shown as text with a button **Copy address**, for a phone with no mail app set up. The button reads "Copied" for 2 s (as *Copy to clipboard* of the AI prompt, [songs.md](songs.md#bringing-songs-in-m011)); given the clipboard refuses, then the button's place shows "Could not copy. Select the address and copy it." and the address stays selectable.
- Rule: the app sends nothing by itself. Nothing is stored about a message, and the screen works offline (only the e-mail itself needs a network, which the mail app handles).
- Rule: the back button leads to the Settings screen (a step back, not a new Settings entry); Back from Settings then leads where Settings was opened from, as before.
- Rule: the contact address is **a placeholder until the CEO decides** (`feedback@example.com`); it is kept in one constant in the code (and the same address in the README); the first release to friends waits until it is replaced (M101 note). The CEO replaces it before the first release to friends.

### Reset data *(M009)*

Start again from the sample data, as on the very first start (CEO, 2026-12-05: one visible action behind a confirmation; the app has no accounts, so no admin mode is needed).

- Rule: the *Data* section shows a short text, "Delete all songs and setlists on this device and start again with the sample songs.", and below it the button **Reset data…**.
- Rule: given the user taps Reset data…, then a question asks:
  - title: "Reset data?"
  - text: "All songs and setlists on this device will be deleted, and the sample songs and the sample setlist come back, as on the first start. There is no undo."
  - text: "To keep a copy, choose Back up everything in the ⋯ menu of the Songs screen first."
  - buttons: **Cancel** and **Reset** (danger). Nothing has to be typed to confirm.
- Rule: Cancel, Escape, a tap outside the question, the browser's Back button and the Android back gesture close the question and change nothing. The keyboard focus starts on Cancel.
- Rule: given the user chooses Reset, then all at once (all or nothing):
  - every stored song and every stored setlist is deleted — also songs and setlists the app cannot read (damaged records, which the lists leave out),
  - the seven sample songs ([songs.md — Sample songs](songs.md#sample-songs)) and the sample setlist ([setlists.md — Sample setlist](setlists.md#sample-setlist)) are saved again, exactly as on the very first start: the same ids (so their addresses are the same as before), the same texts, added and last changed at the moment of the reset.
- Rule: the reset also forgets every place remembered by play mode, so no setlist shows **Continue** (see [play-mode.md — Continue](play-mode.md#continue)). Those places belong to the songs and setlists, not to the device; without this, the new sample setlist could show Continue at a song the user never played in it.
- Rule: the reset also forgets the backup reminder's values (when the last backup was sent, whether the data changed since and the last *Not now*; [import-export.md — Backup reminder](import-export.md#backup-reminder-m101), M101): the data are the samples again, so there is nothing to remind of.
- Rule: the reset does not change the preferences of the device: the font size of the song text, the choice of one column or columns, *Show videos in play mode* and the *Chord notation* (M010) stay as they were.
- Rule: after a reset the Songs screen shows, with the sample songs, an empty search field and scrolled to the top. The Setlists screen then shows the sample setlist. An address of a deleted song or setlist (e.g. reached by Back) shows the Songs or the Setlists screen, as after any delete.
- Rule: given the reset cannot be saved (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then nothing is changed — no song, setlist or remembered place — the question closes and a message shows: title "Reset data", text "Could not reset the data. The device's storage is full or not available. Nothing was changed.", one button, Close. The Settings screen stays.
- Rule: a reset never asks for a file and never writes one.

## UX and visual design

The Settings screen is a browse screen ([guidelines](../design/guidelines.md#principles)). It is built from existing components only: the back button, the page header, the pill button, the dialog ([guidelines](../design/guidelines.md)). Sizes, colors and spacing are in `styles/settings-screen.css` and the shared components; no new text style or token.

### Settings screen

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button (round), in the flow
│ │← │                           │
│ └──┘                           │
│ Settings                       │  page header (title only, no count line)
│                                │
│ Chords                         │  section heading (M010)
│ ┌────────────────────────────┐ │
│ │ Chord notation             │ │  group label (legend): row, ink
│ │ ◉ As written               │ │  radio choice (guidelines), each row
│ │   Chords as typed in each  │ │  ≥ 44 px, whole row is the target;
│ │   song.                    │ │  text below each label: small, muted,
│ │ ○ International — B, Bb    │ │  aligned with the label
│ │   Songs in German notation │ │
│ │   show H as B and B as Bb. │ │
│ │ ○ German — H, B            │ │
│ │   Songs in International   │ │
│ │   notation show B as H and │ │
│ │   Bb as B.                 │ │
│ │ Songs keep their own       │ │  note: small, muted, below the choice
│ │ notation; only the display │ │
│ │ changes. Songs with        │ │
│ │ notation Not sure are      │ │
│ │ always shown as written.   │ │
│ └────────────────────────────┘ │
│                                │
│ Play mode                      │  section heading (T-095)
│ ┌────────────────────────────┐ │
│ │ ☐ Show videos in play mode │ │  checkbox row (guidelines), whole row toggles
│ │   Songs with a YouTube     │ │  text: small, muted, aligned with the label
│ │   link show the video at   │ │
│ │   the end of the song, as  │ │
│ │   in the Song view.        │ │
│ └────────────────────────────┘ │
│                                │
│ Theme                          │  section heading (M101)
│ ┌────────────────────────────┐ │
│ │ Theme                      │ │  group label (legend), radio choice as
│ │ ◉ Automatic                │ │  Chord notation; text below each label:
│ │   Follows the system       │ │  small, muted
│ │   setting.                 │ │
│ │ ○ Light                    │ │
│ │   Light colors, also when  │ │
│ │   the system is dark.      │ │
│ │ ○ Dark                     │ │
│ │   Dark colors, also when   │ │
│ │   the system is light.     │ │
│ └────────────────────────────┘ │
│                                │
│ About                          │  section heading (M101)
│ ┌────────────────────────────┐ │
│ │ About Setlist            › │ │  link row, ≥ 44 px, whole row opens #/about
│ └────────────────────────────┘ │
│                                │
│ Data                           │  section heading (an existing text step)
│ ┌────────────────────────────┐ │
│ │ Delete all songs and       │ │  section card (surface, card radius)
│ │ setlists on this device    │ │  text: body, muted
│ │ and start again with the   │ │
│ │ sample songs.              │ │
│ │ ┌────────────────────────┐ │ │
│ │ │     Reset data…        │ │ │  danger outline pill, full card width
│ │ └────────────────────────┘ │ │
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- **Back button and header:** as on the Edit setlist screen. No More button, no tab bar.
- **Sections:** each section is a heading and a card below it; a later section follows with the same gap as the first one has from the header.
- **Show videos in play mode** (T-095): the checkbox row of the guidelines as it is inside a dialog (no row background, also when checked; no side padding inside the card); the label in `row` (wraps, never cut off), the text below it in `small` muted, both starting after the checkbox. The whole row (at least `--touch-min` high) toggles it.
- **About and feedback** (M101): the look of the About screen is chosen in a prototype of 2–3 layouts (T-125); candidate variants in the open questions below.
- **Theme** (M101): the same radio choice and the same rows as Chord notation, with its own section heading; no sample of the colors beside it (the whole screen is the sample). The choice is too small to have real design variants, so it gets no prototype (GM, 2026-12-08).
- **Chord notation** (M010): the radio choice of the guidelines, as the Notation field of the song form (the same labels "International — B, Bb" and "German — H, B", so the two read as one vocabulary); a `fieldset` with the legend "Chord notation" (`row`, ink). Each label in `body` (wraps, never cut off), its text below in `small` muted, starting after the radio; the whole row (label and text) is the target, at least `--touch-min` high. The note below the last row in `small` muted. No new component, token or text style.
- **Reset data…** is a danger **outline** pill, not a filled danger button: the filled danger button is kept for the final step in the question (as Delete song → Delete).

### Reset question and failure message

The dialog component ([guidelines — Dialog](../design/guidelines.md#dialog)): a bottom sheet on a phone, a centered card on wider screens.

```
├────────────────────────────────┤
│ Reset data?                    │  title
│ All songs and setlists on this │  text (body)
│ device will be deleted, and    │
│ the sample songs and the       │
│ sample setlist come back, as   │
│ on the first start. There is   │
│ no undo.                       │
│ To keep a copy, choose Back up │  second paragraph
│ everything in the ⋯ menu of    │
│ the Songs screen first.        │
│              ┌──────┐ ┌──────┐ │
│              │Cancel│ │Reset │ │  Cancel plain, Reset danger (filled);
│              └──────┘ └──────┘ │  right-aligned, focus on Cancel
└────────────────────────────────┘
```

- The failure message: the same dialog with the title "Reset data", the text and one plain Close button.
- On a 320 px phone the page never scrolls sideways; in landscape the bottom sheet's content scrolls inside it, so Cancel and Reset stay reachable.

### Menu item

- **Settings…** is the last item of the More menu of the Songs and the Setlists screen, in the same style as the other items (no separator line, no icon).

## Notes for Design / Engineering

The Settings screen, its closing rule, `resetLibrary`, `forgetResumes` and the wiring of the list screens' `forget()` are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and in the header comments of the modules it names.

Chord notation (M010): the setting is a keyed preference of `settings-repository.js`; see [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the *Chord notation* note in [songs.md](songs.md#notes-for-design--engineering).

About (M101, T-125): a new screen module `ui/screens/about-screen.js` built like the Settings screen (the page header with the back button, section cards, the shared link row), a new address `#/about` in `ui/router.js` and `ui/routes.js` (where Back and Escape lead: Settings; a reload shows About), and the screen list in ARCHITECTURE.md. The version comes from `data/app-version.js`, as on the Songs screen today; the version line is removed there. The mailto addresses are built by one pure function in `domain/` (`feedback-mail.js`: the subject, the body with the version and the browser, URL-encoded; unit-tested) from the address kept in one constant; the links to the homepage and the documentation are two constants, empty until the page exists, and an empty one is not shown. The copy button follows the AI prompt's Copy to clipboard (`ui/ai-prompt.js`). Links open with `target="_blank" rel="noopener noreferrer"`; the CSP is not affected (no request is made by the page).

Theme (M101, T-123): the preference `theme` (`auto` | `light` | `dark`) is read and written by `data/settings-repository.js` like the other device preferences. The page gets `data-theme="light"` or `"dark"` on `<html>` when the user chose one, and none for *Automatic*; `app/styles/tokens.css` repeats the dark values once for `[data-theme="dark"]` and keeps the `prefers-color-scheme: dark` block for `:root:not([data-theme])` (and sets `color-scheme` to match). The Content-Security-Policy forbids inline scripts, so the first picture without a flash needs a small external script in `<head>` (a non-module file that reads the stored value and sets the attribute) or an equivalent that the task decides; the `theme-color` meta is updated from the same place. Where the code goes is decided in the task's plan: a new module `ui/theme.js` (apply the choice) is expected, and the layer rule and rule 5 of `npm run check` must still hold.

Play mode setting (T-095): see the *Video* notes in [songs.md](songs.md#notes-for-design--engineering).

## Out of scope

- A "delete everything and leave the app empty" action (CEO, 2026-12-05: one reset, back to the sample data).
- Typing a word to confirm the reset, an undo or a trash.
- Resetting the preferences of the device (font size, columns, Show videos in play mode, chord notation, theme).
- A backup button inside the reset question (the text points to *Back up everything*).
- Telling other open tabs about a reset: they show their old data until they load a screen again (the app has no sync between tabs).
- About (M101): a licenses list, a changelog or "what's new", a rating prompt, a feedback form inside the app, sending a log or a screenshot, a community link (Facebook group, later), a donation link.
- An accent colour setting, a schedule (dark in the evening) and more than two themes (ideas in the [inbox](../../plan/inbox.md)).
- An example or preview of chords next to *Chord notation* (the labels name the letters, as in the song form).

## Open questions

- **Look of the About screen** (M101, T-125): candidate variants for the prototype: **A** a plain page: the text, the version, the links as rows, then the three feedback rows as a card (recommended: the same look as the Settings screen); **B** a short "business card" first (the name, the one-line pitch, the version), the links and feedback below; **C** feedback first (the three rows at the top, the "about" text and the version at the bottom), for the musician who came to ask something. The words of the texts are decided in the prototype.
- **The contact address** is a placeholder (`feedback@example.com`, CEO, 2026-12-08); the real one (a new address for Setlist, later one on the app's own domain, see the inbox) is the CEO's decision before the first release to friends.

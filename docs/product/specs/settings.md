# Settings

- **Status:** approved

## Purpose

One place for what applies to the whole app rather than to one song or setlist. Its first content is a way to start again: the CEO (and any user trying the app out) adds test songs and setlists and needs to get back to the sample data of the very first start without clearing the browser's data by hand. Scope and the CEO's agreements: [M009](../../plan/milestones/M009-settings-data.md); the reset forgetting play mode's places, the failure message and the Songs screen after a reset were confirmed with the spec PR (CEO, 2026-12-05).

## Behavior

### Settings screen *(M009)*

- Rule: **Settings** is the last item but one of the More menu on the Songs, the Setlists and the Band screen (Band: T-297), before **About Setlist** (M101; see [import-export.md — The More menu](import-export.md#the-more-menu)). Choosing it opens the Settings screen. The Setlist screen and the Song view have no Settings item: their menus act on one setlist or one song.
- Rule: the Settings screen has its own address, `#/settings`. Given that address is opened or reloaded, then the Settings screen shows.
- Rule: the heading reads "Settings". Below it the settings are grouped in sections, each with a section heading. The sections, in this order: **Language** (M310), **Chords** (M010), **Play mode** (T-095), **Theme** (M101), **Sync** (M104, [sync.md](sync.md#where-sync-is-offered)), **Live room** (M300: the nickname and the band access key, [live-room.md](live-room.md#live-room-in-settings)) and **Data** (the danger action stays last).
- Rule: the heading of every section has an icon before its words *(T-270)*, so a section is found at a glance. The icon is decoration: a screen reader reads only the words.
- Rule: a back button sits at the top left (name "Back"). The back button, Escape, the browser's Back button and the Android back gesture lead to the screen the Settings screen was opened from (the Songs, the Setlists or the Band screen, with its search text and scroll position as they were). Given the Settings screen was opened by its address (a reload, a link, a typed address), then the back button shows the Songs screen; the app never leaves to the previous website.
- Rule: the Settings screen has no tab bar (as the Edit setlist screen; it is not one of the three tab screens).
- Rule: a setting is saved as soon as it is changed; the screen has no Save or Cancel. (*Show videos in play mode*, T-095, and *Chord notation*, M010.)

### Language *(M310)*

- Rule: the first section, **Language**: Automatic (the default), English, Slovenčina, Čeština, Deutsch; one row that opens the list. All its rules and its look: [languages.md — Choosing the language](languages.md#choosing-the-language-m310).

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

- Rule: the *Theme* section has the setting **Theme**, a radio choice with three values, in this order:
  - **Automatic** — "Follows the system setting." (the default);
  - **Light** — "Light colors, also when the system is dark.";
  - **Dark** — "Dark colors, also when the system is light.".
- Rule: the setting is saved as soon as a value is chosen (no Save), and the whole app takes the new colors at once, also the screens below it and the one Back returns to; no reload is needed.
- Rule: given *Automatic*, then the app follows the system setting and switches with it while it is open.
- Rule: given *Light* or *Dark*, then a change of the system setting changes nothing in the app.
- Rule: the colors of the browser's own bar (the theme color of the web page) follow the app's theme, not the system's: also when *Automatic* is on and the system setting changes while the app is open.
- Rule: given a stored *Light* or *Dark*, then the very first picture of the app on every start already has these colors (no flash of the other theme), without an inline script (the Content-Security-Policy forbids it). Given the code that sets the first colors cannot run, then the app still starts, in the system's colors, and applies the stored choice as soon as the app's code runs. Checked by a test that reads the colors before the app's own code has run.
- Rule: the setting belongs to the device, as the font size: it is remembered across restarts of the app and updates, it is not in exported files or the backup, and *Reset data…* does not change it. Given the stored value cannot be read or is not one of the three, then *Automatic* is used; given the browser does not allow storage, the choice is kept while the app is open.
- Rule: a printed song is always dark on white, whichever theme is chosen ([songs.md — Print a song](songs.md#print-a-song-m101)).

### Accent colour *(M201)*

So not everyone has to live with orange (CEO, 2026-12-15). The accent is the colour of the main actions, the focus ring, the chords and the marks (today orange); the other colours of the app do not change. The colours were chosen by the CEO from a throwaway prototype of today's screens in every candidate colour (T-154, 2026-12-16), see *UX and visual design*.

- Rule: the *Theme* section has a second setting below *Theme*: **Accent colour**, a choice of ten colours shown as round swatches, each with its name below, in this order: **Orange** (the default), **Blue**, **Teal**, **Violet**, **Pink**, **Graphite** (one colour each), then **Ocean** (navy and sky blue), **Forest** (deep green and mint), **Sunset** (red-orange and yellow) and **Berry** (burgundy and pink), each a pair of a deep and a light colour. The swatch of a pair is split on the diagonal.
- Rule: every colour supplies the accent tokens (`--color-accent`, `--color-chord`, `--color-tint`, `--color-accent-fill` and the end of the fill's blend `--color-accent-fill-end`) for the light and for the dark theme, and in each theme passes the contrast the orange passes ([guidelines — contrast](../design/guidelines.md#contrast)): text on a filled accent button (at both ends of its blend), chords and the key chip, and accent-fill text on the surface at least 4.5 : 1; the focus ring, the marks and a text-sized use of the accent (the active tab) at least 3 : 1 against the background. Checked by a unit test that reads the colours from the tokens.
- Rule: a pair shows its two colours in a quiet way: in the light theme the deep colour fills the buttons and colours the chords, and the light one is the background of the key chip; in the dark theme the light colour colours the chords and the buttons and the deep one is the key chip's background. Filled accent buttons blend from the fill colour to the pair's other colour on the diagonal (CEO, 2026-12-16: *gradient*); a colour of its own has no blend (its end is its fill). Sunset's chords in the dark theme are light orange rather than yellow, so they never look like the warning colour of an unreadable chord.
- Rule: the setting is saved as soon as a colour is chosen (no Save), and the whole app takes the new colour at once, also the screens below it and the one Back returns to; no reload is needed. A change of the theme keeps the chosen accent, in that theme's shade.
- Rule: given a stored colour other than the default, then the very first picture of the app on every start already has it (no flash of orange), by the same means and with the same fallback as the theme.
- Rule: the setting belongs to the device, as the theme: remembered across restarts and updates, not in exported files, the backup or the sync, and *Reset data…* does not change it. Given the stored value cannot be read or is not one of the colours, then the default is used; given the browser does not allow storage, the choice is kept while the app is open.
- Rule: the accent colour does not change the app icon, the page background and the browser bar's colour (`theme-color`, which follows the background, [app-shell.md](app-shell.md#theme)), the danger colour, the warning colour, the mark of a preview ([environments.md](environments.md)) or a printed song.

### About and feedback *(M101)*

A place for who makes Setlist, which version this is and how to write to the author with a problem, a question or an idea. Musicians do not use GitHub, so the contact is an e-mail address.

- Rule: **About Setlist** is the last item of the More menu on the Songs, the Setlists and the Band screen (Band: T-297), after Settings (see [import-export.md — The More menu](import-export.md#the-more-menu)). Choosing it opens the About screen, address `#/about`, as a new history entry. Given that address is opened or reloaded, then the About screen shows. The Setlist screen and the Song view have no About item. The Settings screen has no About row (CEO, 2026-12-11: About is a menu item, not hidden in Settings).
- Rule: the About screen has a back button at the top left (name "Back"). The back button, Escape, the browser's Back button and the Android back gesture lead to the screen it was opened from (the Songs, the Setlists or the Band screen, with its search text and scroll position as they were), as for the Settings screen. Given it was opened by its address, then the back button shows the Songs screen. It has no tab bar and no More button.
- Rule: the screen shows, from the top:
  - a **card**: the app icon, the full name "Play Setlist" (the screen's heading, *Play* in the orange of the logo with every accent colour, T-298; [which name where](../writing-style.md#the-name-of-the-app)), one line "Your songs and setlists, ready for the stage.", a muted line "Made by Slavomir Hudak · Halite Studios" (CEO, 2026-12-13) and the **version** of the app, e.g. `Version 2026.11.30`. Given the version is not known (no service worker yet, e.g. the very first visit or the dev server), then the version is not shown. The last line of the card are the **profiles on social networks** *(T-301)*: three round icon links, YouTube, Instagram and Facebook, in this order;
  - the **User guide card** *(M211; CEO, 2026-12-19)*, right below the card of the app: an accent-framed link with a book icon, the title "User guide", the line "New here? Learn how to use Setlist." and "Open ›" at its end (the whole card is the target);
  - **Links** (a section heading and a card): the row **Homepage** (the Setlist landing page, `https://halitestudios.dev/playsetlist/`, M212), then the row **Terms and privacy** *(M213)*; there is no link to the source code here (CEO, 2026-12-19: the source is linked from the landing page and the guide only);
  - **Feedback** (a section heading and a card; "Help and feedback" until M211), the last section *(CEO, 2026-12-19: after Links)*: the line "If something is missing or not working, write to me. Just have a question, or something isn't clear? Don't hesitate to get in touch." *(T-299)*, below it the contact address as a link, and the button **Copy address**;
  - a short muted **message to musicians** *(T-299; CEO, 2026-12-28)* in two lines: "Play it wrong once, it's a mistake. Play it wrong twice, it's jazz :-)" and "Break a leg!". It is not a translation: each language has a joke and a wish before a gig that musicians say in it (Slovak "Nech ti to dnes hrá!", Czech "Zlom vaz!", German "Toi, toi, toi!"). The license, the price and where the songs are stored are not repeated here: the landing page, *Terms and privacy* and the user guide say them
- Rule: the version is shown here and as a small muted line below the song list of the Songs screen ([install-offline.md](install-offline.md#updates)).
- Rule: the **address link** opens a new e-mail to the contact address in the user's mail app (`mailto:`) with the subject "Setlist feedback". The body starts with an empty line for the user's text, followed by one line with the app version and the browser's name and version (the browser's own user agent text, as the browser reports it; given the version or the user agent is not known, the word "unknown" in its place). The e-mail holds no songs, setlists or other data, and the user sees and can change the whole text before sending. One address, not a row per kind of message (CEO, 2026-12-11: one author, one address; the line and the address are one block, without a separate *Send feedback* row).
- Rule: **Copy address** copies the address. The button reads "Copied" for 2 s (as *Copy to clipboard* of the AI prompt, [songs.md](songs.md#bringing-songs-in-m011)); given the clipboard refuses, then a line below shows "Could not copy. Select the address and copy it." and the address is selected, to copy by hand.
- Rule: the **Homepage** row opens the landing page in the language the app shows *(M311)* ([its addresses](landing-page.md#languages)), in English when it is not translated, in the browser (a new tab); the row has no note below its name (CEO, 2026-12-19). (CEO, 2026-12-11: keep the Links section; 2026-12-19: Source code row removed, Homepage added.)
- Rule *(T-301)*: each **profile link** opens the profile of Play Setlist in the browser (a new tab), the same three addresses as on the [landing page](landing-page.md#sections). An icon has no text beside it, so its name is "Play Setlist on YouTube" (Instagram, Facebook), also as the tooltip; Slovak and Czech "Play Setlist na YouTube", German "Play Setlist auf YouTube". The icons are part of the app: they show offline, and the app asks nothing from a social network. The profiles are linked from no other screen.
- Rule *(M213)*: the **Terms and privacy** row opens the page of the app ([terms-and-privacy.md](terms-and-privacy.md)) in the language the app shows *(M311)*, **in the same window**, also offline; it looks like the Homepage row (the same ↗ icon, CEO, 2026-12-19) but never opens a new tab, for the same reason as the User guide card.
- Rule *(M211)*: the **User guide card** opens the guide of this version of the app ([user-guide.md](user-guide.md#opening-and-leaving-it-m211)), in the language the app shows once it is translated *(M311)*, **in the same window**, also offline; it has no "Needs an internet connection" note and no ↗ sign. It is a card and not a plain row, so a new user sees at once that it can be tapped (CEO, 2026-12-19, chosen from a prototype of four looks). The guide replaces the *Documentation* row planned in M101: the guide is that page. It is never a link row of the guidelines: a link row opens another website in a new tab, and a new tab of the iPhone home screen app opens Safari, which has no offline copy.
- Rule: the app sends nothing by itself. Nothing is stored about a message, and the screen works offline (only the e-mail itself needs a network, which the mail app handles).
- Rule: the contact address is kept in one constant in the code (the same address is written in the README and on the four pages of the guide; a unit test compares the guide with the constant). It is `contact@halitestudios.dev` (CEO, 2026-12-28), an address on the own domain that Cloudflare forwards to the CEO's mailbox.

### Reset data *(M009)*

Start again from the sample data, as on the very first start (CEO, 2026-12-05: one visible action behind a confirmation; the app has no accounts, so no admin mode is needed).

- Rule: the *Data* section shows a short text, "Delete all songs and setlists on this device and start again with the sample songs.", and below it the button **Reset data…**.
- Rule: given the user taps Reset data…, then a question asks:
  - title: "Reset data?"
  - text: "All songs and setlists on this device will be deleted, and the sample songs and the sample setlists come back, as on the first start. There is no undo."
  - text: "To keep a copy, choose Back up everything in the ⋯ menu of the Songs screen first."
  - only while the device keeps a guest setlist (M300, T-223): "The setlist “<name>” from a live room will be deleted too. It is not in the backup."; while the device is in a live room as a member: "… will be deleted too, and this device leaves the room. It is not in the backup."
  - only while a cloud is connected (M104): "This device will also be disconnected from your cloud. The copy in your cloud stays: connect again and sync to bring it back." ([sync.md — Reset data and samples](sync.md#reset-data-and-samples)).
  - buttons: **Cancel** and **Reset** (danger). Nothing has to be typed to confirm.
- Rule: Cancel, Escape, a tap outside the question, the browser's Back button and the Android back gesture close the question and change nothing. The keyboard focus starts on Cancel.
- Rule: given the user chooses Reset, then all at once (all or nothing):
  - every stored song and every stored setlist is deleted — also songs and setlists the app cannot read (damaged records, which the lists leave out); no deletion marks are written, and the stored ones and what was remembered at the last sync are forgotten (M104, [sync.md — Reset data and samples](sync.md#reset-data-and-samples)),
  - the eleven sample songs ([songs.md — Sample songs](songs.md#sample-songs)) and the two sample setlists ([setlists.md — Sample setlist](setlists.md#sample-setlist)) are saved again, exactly as on the very first start: the same ids (so their addresses are the same as before), the same texts, added and last changed at the fixed old time of the samples (1 January 2000).
- Rule *(M300; the guest setlist since T-221, the rooms this device leads since T-222, a room it is in since T-223)*: the reset also forgets the guest setlist and the rooms this device leads, with their leader tokens (all at once with the songs), and leaves every live room of the device, the member's id and secret forgotten; a room it led lives on without its leader until its end; the band access key stays ([live-room.md — Guest setlist](live-room.md#guest-setlist)).
- Rule: the reset also forgets every place remembered by play mode, so no setlist shows **Continue** (see [play-mode.md — Continue](play-mode.md#continue)). Those places belong to the songs and setlists, not to the device; without this, the new sample setlist could show Continue at a song the user never played in it.
- Rule: the reset also disconnects the cloud (M104): the connection is forgotten; the copy in the cloud is not touched ([sync.md](sync.md#reset-data-and-samples)).
- Rule: the reset also forgets the backup reminder's values (when the last backup was sent, whether the data changed since and the last *Not now*; [import-export.md — Backup reminder](import-export.md#backup-reminder-m101), M101): the data are the samples again, so there is nothing to remind of.
- Rule: the reset does not change the preferences of the device: the font size of the song text, the choice of one column or columns, full screen in play mode (M201) and in the Song view (T-157), *Show videos in play mode* and the *Chord notation* (M010) stay as they were.
- Rule: after a reset the Songs screen shows, with the sample songs, an empty search field and scrolled to the top. The Setlists screen then shows the sample setlists. An address of a deleted song or setlist (e.g. reached by Back) shows the Songs or the Setlists screen, as after any delete.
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
│ (icon) Chords                  │  section heading (M010)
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
│ (icon) Play mode               │  section heading (T-095)
│ ┌────────────────────────────┐ │
│ │ ☐ Show videos in play mode │ │  checkbox row (guidelines), whole row toggles
│ │   Songs with a YouTube     │ │  text: small, muted, aligned with the label
│ │   link show the video at   │ │
│ │   the end of the song, as  │ │
│ │   in the Song view.        │ │
│ └────────────────────────────┘ │
│                                │
│ (icon) Theme                   │  section heading (M101)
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
│ │                            │ │
│ │ Accent colour              │ │  legend below Theme (M201)
│ │  ●    ●    ●    ●    ●     │ │  round swatches, five to a row
│ │ Orng Blue Teal Vio. Pink   │ │  on a phone; the name below each
│ │  ●    ◩    ◩    ◩    ◩     │ │  (chip size, muted; the chosen one ink)
│ │ Grph Ocean Frst Snst Berry │ │  a pair's swatch split on the diagonal
│ └────────────────────────────┘ │
│                                │
│ (icon) Data                    │  section heading (an existing text step)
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
- **Section icons** (T-270; chosen by the CEO on the real screen, 2026-12-26): a line icon before the words of each heading, 20 px, 2 px stroke, muted, the same in both themes. Language a globe, Chords a guitar pick (as in the app icon), Play mode the triangle of Play, Theme a palette (the section also has the accent colour), Sync two arrows in a circle, Live room the live signal of the Live room card, Data a storage cylinder. Rejected: a chord diagram (not readable at this size), a music note (it means the Songs tab) and an archive box (it means Backup in the menu).
- **Show videos in play mode** (T-095): the checkbox row of the guidelines as it is inside a dialog (no row background, also when checked; no side padding inside the card); the label in `row` (wraps, never cut off), the text below it in `small` muted, both starting after the checkbox. The whole row (at least `--touch-min` high) toggles it.
- **Theme** (M101): the same radio choice and the same rows as Chord notation, with its own section heading; no sample of the colors beside it (the whole screen is the sample).
- **Accent colour** (T-154): a `fieldset` with the legend "Accent colour" (`row`, ink) below the Theme choice, then the swatch choice of the guidelines (five to a row in a phone's card). Each item is a radio with its name: the native radio is unseen and covers the item, so the whole item (at least `--touch-min` high) is the target and the keyboard moves through it as through any radio. The swatch is a circle with a faint inner line; a colour of its own is one colour, a pair is split on the diagonal (deep top left, light bottom right); the swatch is the same in both themes. The name below it is in the chip size, muted; the chosen item's name in ink, bolder, and its swatch ringed in ink with a gap of the surface; keyboard focus is the accent ring around the swatch. Chosen by the CEO from the prototype (2026-12-16): a compact grid of circles instead of a radio row per colour, as ten rows would make the section long. Rejected in the prototype: Green (too close to Teal and the weakest contrast in the light theme), Amber and Yellow (too little contrast on white, and they read as a warning).
- **Chord notation** (M010): the radio choice of the guidelines, as the Notation field of the song form (the same labels "International — B, Bb" and "German — H, B", so the two read as one vocabulary); a `fieldset` with the legend "Chord notation" (`row`, ink). Each label in `body` (wraps, never cut off), its text below in `small` muted, starting after the radio; the whole row (label and text) is the target, at least `--touch-min` high. The note below the last row in `small` muted. No new component, token or text style.
- **Sync** (M104): its card is described in [sync.md — Sync section](sync.md#sync-section).
- **Live room** (M300): its card is described in [live-room.md — UX and visual design](live-room.md#ux-and-visual-design).
- **Reset data…** is a danger **outline** pill, not a filled danger button: the filled danger button is kept for the final step in the question (as Delete song → Delete).

### About screen *(M101)*

Chosen by the CEO from a prototype (2026-12-11): the **business card** layout. Rejected: a plain page in the look of the Settings screen, and feedback first with the text and the version at the bottom. The profile icons *(T-301; CEO, 2026-12-28, variant E of a prototype; rejected: a section of its own with a link row for each network)*: 44 × 44 px circles with a 1 px `--color-line` border, `--space-2` apart, `--space-4` below the version, each a 22 px icon in `--color-ink`, not in the colours of the networks or the accent; a press dims them, the keyboard focus has the accent ring. Feedback is one block (one author, one address), not a row per kind of message; the entry is a More menu item, not a Settings row.

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button (round), in the flow
│ │← │                           │
│ └──┘                           │
│ ┌────────────────────────────┐ │
│ │          ┌────┐            │ │  card, centered:
│ │          │icon│            │ │  app icon
│ │          └────┘            │ │
│ │        Play Setlist        │ │  h1
│ │ Your songs and setlists,   │ │  muted
│ │   ready for the stage.     │ │
│ │     ┌──────────────────┐   │ │
│ │     │Version 2026.11.30│   │ │  version chip (as the key chip)
│ │     └──────────────────┘   │ │
│ │       (▶)  (◎)  (f)        │ │  profiles (T-301), new tab
│ └────────────────────────────┘ │
│                                │
│ ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓ │  User guide card (M211): accent frame
│ ┃ [▯] User guide      Open › ┃ │  on the tint, book icon; same window,
│ ┃     New here? Learn how... ┃ │  works offline
│ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ │
│                                │
│ Links                          │  section heading (as in Settings)
│ ┌────────────────────────────┐ │
│ │ Homepage                ↗  │ │  link row of the guidelines
│ │ ────────────────────────── │ │
│ │ Terms and privacy       ↗  │ │  same look, opens in this window
│ └────────────────────────────┘ │
│                                │
│ Feedback                       │  last section
│ ┌────────────────────────────┐ │
│ │ If something is missing or │ │
│ │ not working, write to me...│ │
│ │ feedback@example.com       │ │  mailto link, accent;
│ │ ┌──────────────┐           │ │  wraps anywhere
│ │ │ Copy address │           │ │  plain pill
│ │ └──────────────┘           │ │
│ └────────────────────────────┘ │
│                                │
│  Play it wrong once, it's a    │  muted, centered
│  mistake. Play it wrong twice, │
│  it's jazz :-)                 │
│  Break a leg!                  │
└────────────────────────────────┘
```

- The links are the [link row](../design/guidelines.md#link-row) of the guidelines. *Copy address* is a plain pill with a border, so it shows on the card.
- On a 320 px phone the page never scrolls sideways; the address wraps.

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

- **Settings** and then **About Setlist** are the last items of the More menu of the Songs, the Setlists and the Band screen, in the same style as the other items; icons and the divider: [import-export.md](import-export.md#the-more-menu).

## Notes for Design / Engineering

The Settings screen, its closing rule, `resetLibrary`, `forgetResumes` and the wiring of the list screens' `forget()` are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and in the header comments of the modules it names.

Chord notation (M010): the setting is a keyed preference of `settings-repository.js`; see [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the *Chord notation* note in [songs.md](songs.md#notes-for-design--engineering).

Accent colour (T-154): the values in `domain/accent.js`, the colours in `styles/tokens.css` (`data-accent` on `<html>`), the swatches in `styles/settings-screen.css`; see [ARCHITECTURE.md](../../../ARCHITECTURE.md#theme).

About and Theme (M101): the About screen (with the User guide card of M211), its address and `domain/feedback-mail.js`, the theme preference, its first picture (`app/theme-start.js`) and `ui/theme.js` are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md#theme) and the header comments of the modules it names.

Play mode setting (T-095): see the *Video* notes in [songs.md](songs.md#notes-for-design--engineering).

## Out of scope

- A "delete everything and leave the app empty" action (CEO, 2026-12-05: one reset, back to the sample data).
- Typing a word to confirm the reset, an undo or a trash.
- Resetting the preferences of the device (font size, columns, Show videos in play mode, chord notation, theme, accent colour).
- A backup button inside the reset question (the text points to *Back up everything*).
- Telling other open tabs about a reset: they show their old data until they load a screen again (the app has no sync between tabs).
- About (M101): a licenses list, a changelog or "what's new", a rating prompt, a feedback form inside the app, sending a log or a screenshot, a community link (Facebook group, later), a donation link.
- A free colour picker for the accent (only the tested colours, M201), a schedule (dark in the evening) and more than two themes (ideas in the [inbox](../../plan/inbox.md)).
- An example or preview of chords next to *Chord notation* (the labels name the letters, as in the song form).

## Open questions

None.

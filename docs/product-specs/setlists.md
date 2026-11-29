# Setlists

- **Status:** draft

<!-- Based on the CEO's prototype ("playlists" there) — see docs/design/prototype-reference.md. -->

## Purpose

A setlist is the songs of one gig or rehearsal, in the order they are played. The musician builds it before the gig, puts the songs in the right order and opens them one by one while playing (playing a whole setlist song by song comes with play mode, M7). Scope and the CEO's agreements: [M6](../plan/milestones/M6-setlists.md).

## Behavior

### Navigation *(M6)*

- Rule: the Songs screen and the Setlists screen have a tab bar at the bottom with two tabs, Songs and Setlists. The tab of the shown screen is marked as active.
- Rule: tapping the other tab shows its screen; tapping the active tab does nothing.
- Rule: switching tabs does not add to the history: the new screen's address replaces the current one. Back after a switch goes where Back went before the switch (e.g. out of the app), not to the other tab (CEO, 2026-11-29).
- Rule: each of the two screens keeps its state while the app stays open (after a reload or a restart it starts fresh, on the Songs screen): given the Songs screen had a search text and a scroll position, when the user switches to Setlists and back, then the Songs screen shows them again. The same for the scroll position of the Setlists screen.
- Rule: the tab bar is shown only on these two screens — not in a setlist, the song picker, the Song view or the song form.
- Rule: the app still opens on the Songs screen ([app shell](app-shell.md#start-and-address)); the Setlists screen has the address `#/setlists`.

### Setlists screen

- Rule: the Setlists screen lists all setlists, the last changed first. A change is: created, renamed, songs added, removed or moved. Setlists changed at the same moment are sorted by name (as the songs by title), then by id.
- Rule: each row shows the setlist's name and its number of songs, e.g. "4 songs" (singular "1 song", "0 songs" for an empty one). A long name is shortened with an ellipsis on one line.
- Rule: the heading "Setlists" shows the number of setlists below it, e.g. "2 setlists" (singular "1 setlist", "0 setlists").
- Rule: tapping a row opens the setlist (see *Setlist*).
- Rule: given there are no setlists, then instead of the list the empty state reads "No setlists yet. Tap + to add one."
- Rule: the Setlists screen has no search (there are few setlists).

### Create

- Rule: the Setlists screen has an Add button (+), name "New setlist". Tapping it opens the question "New setlist" with one text field, Name, empty, and the buttons Cancel and Create. The field has the focus.
- Rule: given a name is filled in, when the user taps Create (or presses Enter in the field), then an empty setlist with that name is saved and the new setlist opens as a new history entry. Back from it goes to the Setlists screen. A question (create, rename, delete, add to setlist) never adds a history entry.
- Rule: Cancel, Escape, Back or a tap outside the question closes it without saving.

**Name** (for create and rename)

- Rule: a setlist has one field, the name: required, at most 100 characters (counted as in the song form). It is cleaned when saved like the one-line fields of a song (see [Song form](songs.md#manage-songs-m5): spaces at the ends removed, a tab or line break inside becomes one space, invisible control characters removed).
- Rule: given the name is empty or only spaces, when the user taps Create or Save, then nothing is saved, the question stays open, the message "Enter a name." shows below the field and the field gets the focus.
- Rule: given the name is longer than 100 characters (after cleaning), then nothing is saved and the field shows "Too long: 130 characters, at most 100." (with the field's number). Typing is never cut off.
- Rule: two setlists may have the same name; nothing warns about it.
- Rule: the name does not get corrected or capitalized by the phone keyboard's autocorrection.

### Setlist

The screen of one setlist, address `#/setlist/<setlist id>`: its songs in order, ready to be opened one by one. Changes are made on its own screen, *Edit setlist* (CEO, 2026-11-29: a separate screen, like the edit form of a song).

**Open and close**

- Rule: given an address of a setlist that does not exist (e.g. deleted), then the Setlists screen shows and the address becomes `#/setlists`.
- Rule: the screen has a back button (←, name "Back to setlists") at the top. The back button, the browser's Back, the Android back gesture and Escape show the Setlists screen. Given the setlist was opened directly by its address (no Setlists screen before it), the back button and Escape show the Setlists screen too (the app does not leave to the previous website).

**Content**

- Rule: the screen shows the setlist's name as the heading (a long name wraps, it is never shortened) and the number of its songs below it, e.g. "3 songs".
- Rule: the songs are listed in the setlist's order. Each row shows its position (1, 2, 3, …), the song title, the artist ("Unknown artist" when empty) and the key chip when the song has a key, as in the Songs screen.
- Rule: a song can be in a setlist only once.
- Rule: given the setlist has no songs, then instead of the list the empty state reads "No songs yet. Tap Add songs to choose some."
- Rule: tapping a song row opens the Song view of that song. Closing the Song view (×, Back, Escape) returns to the setlist with the same scroll position (see the changed rule in [Song view](songs.md#song-view-m3)).
- Rule: given Setlist → Song view → Edit → Save, then the Song view shows the changes and ×, Back or Escape return to the setlist (the form is not left in the history, as in [Edit](songs.md#manage-songs-m5)).
- Rule: given Setlist → Song view → Edit → Delete song, then the Songs screen shows, as after every delete. Back from there leads to the setlist, which no longer has the song.
- Rule: below the heading are two buttons: Add songs (opens the song picker, see *Choose songs*) and Edit (opens *Edit setlist*). The screen itself has no buttons that change the setlist, so a tap on stage can only open a song.

### Edit setlist

A screen of its own, address `#/setlist/<setlist id>/edit`, opened by Edit: the order of the songs, removing songs, the name, and deleting the setlist.

**Open and close**

- Rule: the heading reads "Edit setlist"; below it the setlist's name and the number of its songs, e.g. "Friday gig · 3 songs" (one line, the name is shortened with an ellipsis, the count stays).
- Rule: the screen has a Done button at the top. Done, the browser's Back, the Android back gesture and Escape (with no question open — an open question takes Escape first and closes) show the setlist again with the changes; the edit screen does not stay in the history. Given the edit screen was opened directly by its address, Done and Escape show the setlist too.
- Rule: every change is saved at once; there is nothing to save or discard when leaving, so leaving never asks a question.
- Rule: given an address of a setlist that does not exist, then the Setlists screen shows, as for the setlist itself.

**Order and remove**

- Rule: the songs are listed in the setlist's order, each row with its position, the title and the artist (no key chip), and the buttons Move up (↑), Move down (↓) and Remove (×). Tapping the row itself does nothing (songs are opened from the setlist, not from here).
- Rule: Move up swaps the song with the one above it, Move down with the one below; the positions update at once. The first song's Move up and the last song's Move down are disabled (shown faded, a tap does nothing).
- Rule: Remove takes the song out of the setlist at once, without a question; the song stays in the library. The positions of the songs below it update.
- Rule: the screen keeps its scroll position after each change. After Move up or Move down the same button of the moved song keeps the keyboard focus (when it became disabled at the top or bottom, the focus goes to the other move button of that song); after Remove the focus goes to the next row's Remove, or to Done when there is none.
- Rule: given the setlist has no songs, then instead of the list the empty state reads "No songs in this setlist." Rename and Delete setlist still show.

**Rename and delete**

- Rule: below the list are the buttons Rename and Delete setlist (danger outline).
- Rule: Rename opens the question "Rename setlist" with the Name field filled with the name, and the buttons Cancel and Save. Save checks the name as in *Name*, saves it and the line below the heading shows the new name. Given the cleaned name is the same as before, then nothing is saved and the time of the last change does not change.
- Rule: Delete setlist asks: title "Delete “<setlist name>”?", text "The songs stay in your library.", buttons Cancel and Delete. Delete removes the setlist from the device (its songs stay) and shows the Setlists screen; an address of the deleted setlist (e.g. reached by Back) then shows the Setlists screen too. Cancel (or Escape, or a tap outside) leaves the setlist as it was. There is no trash and no undo.

### Choose songs (song picker)

A screen, address `#/setlist/<setlist id>/add`, opened by Add songs. It shows the whole library with a checkbox per song, so songs can be added and removed in one go.

- Rule: the heading reads "Choose songs"; below it the name of the setlist and the number of checked songs, e.g. "Friday gig · 3 selected".
- Rule: the list shows all songs, sorted as on the Songs screen. Each row has a checkbox, the title, the artist and the key chip. The songs that are in the setlist are checked when the picker opens. Tapping anywhere on the row checks or unchecks it.
- Rule: a search field above the list filters the list exactly as the search of the Songs screen (same fields, same rules, see [Search](songs.md#search)). A checked song that is filtered out stays checked. The search text starts empty each time the picker opens.
- Rule: given a search with no match, then the list area shows "No songs found."; given the library has no songs at all, it shows "No songs yet." (Cancel and Done still work).
- Rule: the picker has two buttons, always visible at the bottom: Cancel and Done.
- Rule: when the user taps Done, the setlist is saved: songs that stay checked keep their order, songs that were unchecked are removed, newly checked songs are added at the end in the order they were checked. Then the setlist shows again. Given nothing changed, then nothing is saved and the time of the last change does not change.
- Rule: given more than 500 songs are checked, when the user taps Done, then nothing is saved and a message shows at the top: "Too many songs: 530, at most 500." (with the number).
- Rule: Cancel, Escape, Back and the Android back gesture close the picker without saving and without a question; the setlist shows again as it was.
- Rule: Done and Cancel go back to the setlist, so the picker does not stay in the history.
- Rule: given the setlist does not exist (e.g. deleted in another tab), when the picker's address opens, then the Setlists screen shows.
- Rule: given a checked song was deleted in another tab while the picker is open, when the user taps Done, then that song is left out (see *Saved on the device*).

### Add to setlist from a song

- Rule: the Song view has an Add to setlist button at the end of the song, below the song text and the source line.
- Rule: tapping it opens the question "Add to setlist" with a checkbox row for each setlist (sorted as on the Setlists screen; each row shows the name and the number of songs). The setlists that already have the song are checked. Buttons: Cancel and Done.
- Rule: Done adds the song at the end of each newly checked setlist and removes it from each unchecked one; the other songs keep their order. Setlists whose checkbox did not change are not changed. Cancel, Escape, Back or a tap outside closes the question without changes.
- Rule: given the song was deleted in another tab while its Song view is open, when the user taps Done, then no setlist is changed and the Songs screen shows, as for an unknown song.
- Rule: given there are no setlists, then the question reads "No setlists yet. Create one on the Setlists screen." with one button, Close.
- Rule: given a setlist already has 500 songs and not this song, then its checkbox cannot be checked (disabled) and its line reads "500 songs · full". Given a setlist became full in another tab while the question is open, then Done does not add the song to it; the other setlists are changed as checked.
- Rule: given Done fails (see *Save fails*), then the question stays open with its checkboxes as they were and shows the failure message at its top; no setlist is changed. Done with no checkbox changed saves nothing.

### Deleting a song

- Rule: given a song is in setlists, when the song is deleted (see [Delete](songs.md#manage-songs-m5)), then it is gone from all setlists: their lists and song counts no longer contain it, and the positions of the songs below it update. This does not count as a change of those setlists (their order on the Setlists screen stays).
- Rule: the delete question of a song does not change; it does not mention setlists.

### Sample setlist

- Rule: given the very first start (nothing stored yet), then one setlist is saved together with the sample songs: name "Sample setlist", songs in this order: *Amazing Grace*, *Greensleeves*, *House of the Rising Sun*, *When the Saints Go Marching In*. From then on it is an ordinary setlist: it can be changed and deleted, and it never comes back by itself.
- Rule: given the app was used before setlists existed (songs are stored), when the updated app starts, then no sample setlist is added (the sample songs may already be deleted or changed); the Setlists screen shows "No setlists yet. Tap + to add one." The songs stay exactly as they were.

### Saved on the device

- Rule: setlists are saved on the device like the songs ([Saved on the device](songs.md#manage-songs-m5)): they survive closing the app and updates, never leave the device, and a save asks the browser to keep the data for good.
- Rule: every setlist has an id made at random when it is created (it never changes) and remembers when it was created and when it was last changed.
- Rule: a setlist holds at most 500 songs. Why: every stored setlist is checked against fixed limits, so a damaged record or a huge imported file (M8) cannot slow down or freeze the app; the setlist screens draw all rows at once. A real gig has far fewer songs, so the limit is generous on purpose.
- Rule: given the browser does not allow storage at all, then the Setlists screen shows the sample setlist and opening it and its songs works; every change (create, rename, delete, move, remove, choose songs, add to setlist) shows the failure message of that screen (see *Save fails*).
- Rule: given a stored setlist is damaged (the name or the list of songs has the wrong type, the name is empty or longer than its maximum, the list holds more than 500 songs or a song twice, the id is missing, or a time is not one), then it is left out of the app and stays in storage untouched; a warning is logged, without its content.
- Rule: given a setlist names a song that does not exist (any reason), then the song is left out of the list and of the count, as if it had been removed.

**Save fails**

- Rule: given a change of a setlist fails (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then the screen shows the setlist as it is stored, and a message at the top of the screen: "Could not save the change. The device's storage is full or not available." The message stays until the next change or until the screen is left. In a name question, the question stays open with the typed name and shows the message inside it.
- Rule: given the setlist was deleted in another tab while its screen is open, when the user makes a change (move, remove, rename on Edit setlist, Done in the picker), then nothing is saved (the setlist does not come back) and the Setlists screen shows.
- Rule: given the song picker's Done fails, then the picker stays open with its checkboxes as they were, and shows the message at the top.

**The app was updated in another tab**

- Rule: the same as for songs ([The app was updated in another tab](songs.md#manage-songs-m5)): the notice bar with Reload shows, and changes fail with the message above. Changes of setlists in another tab of the same version need nothing: each screen reads the setlists when it opens.

**Security**

- Rule: the setlist name is user input like the song fields: it is shown as plain text everywhere (Setlists screen, Setlist heading, picker, questions, Add to setlist), and it is checked for its type and maximum length when saved and when read.

## UX and visual design

Browse screens ([guidelines](../design/guidelines.md#principles)): full attention, before or between gigs; touch targets ≥ `--touch-min` (44 px), the usual type scale. The page and column come from the [app shell](app-shell.md#ux-and-visual-design). New shared components (tab bar, back button, checkbox row, row buttons, name question) are in the [design guidelines](../design/guidelines.md#components-m6).

### Tab bar

```
┌────────────────────────────────┐
│ …list scrolls under the bar…   │
├────────────────────────────────┤  1 px --color-line
│     ≡≡              ☰☰         │  icon 24 px
│    Songs         Setlists      │  label: small 600; active in --color-accent, other --color-muted
└────────────────────────────────┘  56 px + safe area at the bottom
```

- Fixed at the bottom of the window, full window width; the two tabs share the width of the 720 px column (on wide screens they stay in the column, the bar's background spans the window).
- Background `--color-bg` at 85 % opacity with a 12 px backdrop blur (plain `--color-bg` where blur is not supported), a 1 px `--color-line` top border.
- Each tab: an icon (inline SVG, 24 px, 2 px stroke: three lines for Songs, a numbered list for Setlists) above its label; the whole half is the target (≥ 44 px high). Active: icon and label in `--color-accent`; other: `--color-muted`. Keyboard focus: the 2 px accent outline.
- The page gets extra bottom padding (bar height + safe area + `--space-5`), so the last row can scroll above the bar.

### Setlists screen

Phone, 320 px wide (288 px column):

```
┌────────────────────────────────┐
│ Setlists                 ┌──┐  │  page header + Add button, as on the Songs screen
│ 2 setlists               │+ │  │  (name "New setlist")
│                          └──┘  │  16 px
│ ┌────────────────────────────┐ │
│ │ Friday gig                 │ │  setlist row: name row 600 ink, 1 line, ellipsis
│ │ 12 songs                   │ │  count small muted; looks like a song row without chip
│ └────────────────────────────┘ │  8 px gap
│ ┌────────────────────────────┐ │
│ │ Sample setlist             │ │
│ │ 4 songs                    │ │
│ └────────────────────────────┘ │
│                                │
├────────────────────────────────┤
│    Songs         Setlists      │  tab bar, Setlists active
└────────────────────────────────┘
```

- No search field. Empty: the empty state component with "No setlists yet. Tap + to add one."
- The Songs screen gets the same tab bar (Songs active); nothing else on it changes.

### Setlist screen

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button: round 44 px, surface
│ │← │                           │
│ └──┘                           │  16 px
│ Friday gig                     │  title 28 px display, wraps
│ 3 songs                        │  count small muted
│ ┌────────────┐ ┌──────┐        │  16 px; pills: Add songs (accent), Edit (plain)
│ │+ Add songs │ │ Edit │        │
│ └────────────┘ └──────┘        │  16 px
│ ┌────────────────────────────┐ │
│ │ 1  Amazing Grace      ┌─┐  │ │  song row with the position in front;
│ │    Traditional        │G│  │ │  the whole row opens the Song view
│ └───────────────────────└─┘──┘ │
│ ┌────────────────────────────┐ │
│ │ 2  Greensleeves      ┌──┐  │ │
│ │    Traditional       │Em│  │ │
│ └──────────────────────└──┘──┘ │
│ …                              │
└────────────────────────────────┘
```

- **No tab bar.** The back button sits at the top left in the flow of the page (it scrolls with it), like the heading.
- **Song row:** the song row of the Songs screen with the position in front: a 24 px wide column, right-aligned, `row` step in `--color-muted` (just `10`, no dot), `--space-3` before the text. The whole row opens the Song view.
- **Empty setlist:** the empty state with "No songs yet. Tap Add songs to choose some."
- **No failure message:** the screen makes no changes, so nothing on it can fail (changes fail on *Edit setlist* and in the song picker, which show the message).

### Edit setlist screen

```
┌────────────────────────────────┐
│ Edit setlist          ┌──────┐ │  page header row: title 28 px display left,
│ Friday gig · 3 songs  │ Done │ │  Done (accent pill) right, centered on the header
│                       └──────┘ │  16 px
│ ┌────────────────────────┬───┐ │
│ │ 1  Amazing Grace   ┌──┐│   │ │  edit row: ↑ above ↓ (44 × 44 each,
│ │    Traditional     │↑ ││ × │ │  ↑ faded on the first row),
│ │                    ├──┤│   │ │  × 44 × 44 at the right;
│ │                    │↓ ││   │ │  row about 96 px high
│ │                    └──┘│   │ │
│ └────────────────────────┴───┘ │
│ …                              │
│                                │  24 px
│ ┌────────┐ ┌─────────────────┐ │  Rename (plain pill),
│ │ Rename │ │ Delete setlist  │ │  Delete setlist (danger outline)
│ └────────┘ └─────────────────┘ │
└────────────────────────────────┘
```

- **No tab bar, no back button:** Done is the way back, at the top, so it is always one tap away after scrolling up; Back and Escape work too.
- **Edit row:** the song row with the position in front; the key chip is replaced by the row buttons. Move up and Move down are stacked (44 × 44 each, a `--space-1` gap; the row grows to about 96 px), Remove (×) is to their right. Row buttons: see the [guidelines](../design/guidelines.md#row-buttons); names as tooltips "Move up", "Move down", "Remove from setlist". The title may wrap to two lines (then ellipsis); the artist stays one line. The row itself is not a link (no hover or pressed state).
- **Empty setlist:** the empty state with "No songs in this setlist."
- **Failure message:** at the top, above the header. After a failed change the page scrolls to the top so the message is seen; the keyboard focus stays on the pressed button.

### Name question (create, rename)

```
├────────────────────────────────┤  bottom sheet below 600 px, card from 600 px
│ New setlist                    │  dialog title
│ Name                           │  text field label
│ ┌────────────────────────────┐ │
│ │ Friday gig                 │ │  text field 48 px, focused
│ └────────────────────────────┘ │
│ Enter a name.                  │  error (only after a failed Create)
│              ┌──────┐ ┌──────┐ │
│              │Cancel│ │Create│ │  Cancel plain, Create / Save accent
│              └──────┘ └──────┘ │
└────────────────────────────────┘
```

- The dialog component with a text field inside. On a phone the keyboard opens with the field focused; the sheet stays above the keyboard (the browser moves it).

### Song picker screen

```
┌────────────────────────────────┐
│ Choose songs                   │  title 28 px display
│ Friday gig · 3 selected        │  small muted, 1 line, ellipsis (the name is shortened, the count stays)
│ ┌────────────────────────────┐ │
│ │ Search title, artist, key  │ │  the search field of the Songs screen
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ☑  Amazing Grace      ┌─┐  │ │  checkbox row: native checkbox 22 px (accent-color),
│ │    Traditional        │G│  │ │  --space-3 before the text; otherwise the song row
│ └───────────────────────└─┘──┘ │
│ ┌────────────────────────────┐ │
│ │ ☐  Cabaret            ┌──┐ │ │
│ │    Kander, Ebb        │Dm│ │ │
│ └───────────────────────└──┘─┘ │
│ …                              │
├────────────────────────────────┤  bottom bar, fixed: --color-bg, 1 px top line
│ ┌────────────┐ ┌─────────────┐ │  Cancel (plain) and Done (accent), each half
│ │   Cancel   │ │    Done     │ │  the width, 44 px, padding --space-2 + safe area
│ └────────────┘ └─────────────┘ │
└────────────────────────────────┘
```

- No tab bar and no back button: Cancel is the way back. The page gets extra bottom padding for the bar, like the tab bar.
- A checked row has the `--color-tint` background, so checked songs stand out while scrolling.

### Add to setlist (Song view)

```
│ …last line of the song         │
│ Source: akordy.sk              │  source line (when the song has one)
│                                │  24 px
│ ┌────────────────┐             │  plain pill, left-aligned, name "Add to setlist"
│ │ Add to setlist │             │
│ └────────────────┘             │  24 px bottom padding
```

- The question: the dialog component with checkbox rows (the checkbox row component on the dialog's surface, without the row background; name in `row`, count in `small` muted), then Cancel and Done. A long list scrolls inside the dialog.

### Self-check

- **320 px phone, edit screen header:** 288 − Done (≈ 76) − 12 gap = 200 px for "Edit setlist" (28 px display, ≈ 170 px) and the name line (ellipsis).
- **320 px phone, edit row:** column 288 px; row padding 2 × 16 → 256 px inside; position 24 + 12 → 36; buttons 44 (stacked ↑ ↓) + 4 + 44 (×) + 12 gap → 104; text 256 − 36 − 104 = **116 px** — about 12 characters of the title per line, two lines, with an ellipsis after. Accepted: the edit screen is for moving, the title only needs to be recognizable.
- **320 px phone, normal row:** 256 − 36 − chip (up to ~52 for a 4-character key) − 12 → **≥ 156 px** for the text, more than the Songs screen row minus 52 px — fine.
- **320 px, action row:** Add songs (≈ 130 px) + 8 + Edit (≈ 80 px) = 218 px < 288 px. Rename (≈ 100) + 8 + Delete setlist (≈ 150) = 258 px < 288 px.
- **Picker bottom bar:** two pills of (288 − 8) / 2 = 140 px each.
- **Tab bar:** two tabs of 160 px on a 320 px phone, 56 px high — above the 44 px minimum. In landscape on a phone (≈ 360 px high) the bar takes 56 px + safe area; about two rows show below the header and the page scrolls under the bar — accepted for a browse screen.
- **Touch targets:** every button and row ≥ 44 px; checkbox rows ≥ 66 px; the row buttons 44 × 44.
- **Contrast:** active tab `--color-accent` on `--color-bg`: the accent is already used as text-sized focus color; the label is also 600 weight and has the icon. Muted tab label `--color-muted` on `--color-bg` as the count lines today. The checked row: ink and muted on `--color-tint` keep the contrast of the key chip's background.
- **Landscape and wide screens:** the same layouts in the 720 px column; the tab bar and the picker bar span the window, their content the column.
- **Estimates:** the chip and pill widths are estimates; the e2e tests check at 320 px that the page does not scroll sideways on every M6 screen.
- **Rules still hold:** the page never scrolls sideways (all texts end with an ellipsis or wrap); the heading of a setlist wraps (never shortened); the tab bar is on the two list screens only.

## Notes for Design / Engineering

Working notes for M6; removed when the milestone closes.

**From the M5 architecture check (Engineering lead, 2026-11-29)**

- A second store `setlists` (database version 2, `if (oldVersion < 2)` in the upgrade). The sample setlist is written only in `oldVersion < 1` (a new install), together with the sample songs.
- The refused-storage fallback `readOrSamples` of `data/song-repository.js` moves into `data/database.js`, so the setlist repository does not copy it.
- The setlist screens save at once (dialogs, the picker's Done, row buttons), so they need no leave guard.
- Bottom navigation: a pure component in `ui/components/` that the two list views include, not part of `ui/router.js`.
- The tech-debt entry *Song view closing* is resolved here: "opened from any screen of the app (`navigation.from` not null) → back; otherwise → Songs screen".

**Where the code goes**

| Module | One job |
|---|---|
| `domain/setlists.js` | The `Setlist` type (`id`, `name`, `songIds`, `createdAt`, `updatedAt`), the name rules (`setlistNameErrors`, reusing `cleanLine` from `song-fields.js`), `validateSetlist`, the order of the Setlists screen, the count labels, and pure operations: move up / down, remove, apply a picker selection, toggle a song's membership, and the setlist's songs for a list of known songs (missing ids left out). |
| `domain/song-search.js` | **The song search, separate from `songs.js` (CEO, 2026-11-29: ready for future filters such as categories or tags).** A query object (`{ text }` today; later e.g. `{ text, tags }`), `matchesSong(song, query)` and `searchSongs(songs, query)`. One rule for every place that searches songs; a new filter is a new field of the query and one more condition, without changes in the callers. `foldText` moves with it. |
| `data/database.js` | Version 2 with the `setlists` store; `readOrSamples`; a write over both stores in one transaction (deleting a song removes its id from every setlist). |
| `data/sample-setlists.js` | The sample setlist (fixed id `sample-setlist`, the sample song ids). |
| `data/setlist-repository.js` | `listSetlists()` → `{ setlists, skipped }`, `getSetlist(id)`, `addSetlist(name)`, `renameSetlist(id, name)`, `setSetlistSongs(id, songIds)`, `deleteSetlist(id)`, `setSongSetlists(songId, setlistIds)` (Add to setlist: only the changed setlists are written, in one transaction). Validates every record read and written. |
| `data/song-repository.js` | `deleteSong` uses the two-store write. |
| `ui/routes.js` | `setlists`, `setlist` (`#/setlist/<id>`), `edit-setlist` (`#/setlist/<id>/edit`) and `choose-songs` (`#/setlist/<id>/add`) routes and their hash builders. |
| `ui/components/tab-bar.js` | The tab bar (active tab as a parameter); tabs are links whose action replaces the address. |
| `ui/components/search-field.js` | The search field markup, used by the Songs screen and the picker. |
| `ui/components/back-button.js`, `row-buttons` in `components/` | The round back button; the Move up / Move down / Remove buttons. |
| `ui/components/checkbox-row.js` | A checkbox row (song or setlist content given by the view). |
| `ui/components/action-bar.js` | The bottom action bar (the picker's Cancel and Done). |
| `ui/components/name-dialog.js` | The name question (create, rename): dialog with the Name field and its error. |
| `ui/dialogs.js` | Extended so a dialog with a form can stay open on an invalid submit (the screen checks the name and shows the error; the dialog closes only when the screen says so). |
| `ui/screens/setlists-screen.js` + `views/setlists-view.js` + `styles/setlists-screen.css` | Setlists screen and create. |
| `ui/screens/setlist-screen.js` + `views/setlist-view.js` + `styles/setlist-screen.css` | One setlist: its songs, open a song. |
| `ui/screens/setlist-edit-screen.js` + `views/setlist-edit-view.js` + `styles/setlist-edit-screen.css` | Edit setlist: move, remove, rename, delete. |
| `ui/screens/song-picker-screen.js` + `views/song-picker-view.js` + `styles/song-picker-screen.css` | Choose songs. |
| `ui/screens/song-screen.js`, `views/song-view.js` | The closing rule; the Add to setlist button and its question. |

- From T-050 (QA): a stored setlist may still hold ids of songs deleted meanwhile (they are dropped on its next change of songs). Counts, positions and the picker's checked songs come from `setlistSongs` (the songs shown), never from `songIds.length`.
- From T-050 (QA), resolved in T-056: a full setlist's checkbox is disabled; `setSongSetlists` leaves out a setlist that is full when it is saved (instead of throwing), and a setlist it changes drops the ids of deleted songs.
- The Songs screen and the picker keep their own query object (the Songs screen's survives while the app is open; the picker's starts empty).
- `ARCHITECTURE.md` (layers, database version 2, routes, screens) is updated in the task that changes each part.
- No new dependency and no ADR: the storage follows ADR 0009 (a second store is a data version change it already describes).

## Out of scope

- Drag-and-drop reordering, sets within a setlist (e.g. "Set 1", "Set 2"), breaks, song durations and the length of a setlist.
- A date, venue or notes of a setlist (only the name; CEO, 2026-11-29).
- The same song twice in one setlist (CEO, 2026-11-29).
- Search or sorting choices on the Setlists screen.
- Copying a setlist, sharing it (import and export come in M8).
- Playing a setlist song by song, previous / next (M7).

## Open questions

None.

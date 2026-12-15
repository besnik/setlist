# Setlists

- **Status:** approved

<!-- Based on the CEO's prototype ("playlists" there) — see docs/product/design/prototype-reference.md. -->

## Purpose

A setlist is the songs of one gig or rehearsal, in the order they are played. The musician builds it before the gig, puts the songs in the right order and plays them song by song in play mode (M007, [play-mode.md](play-mode.md)). Scope and the CEO's agreements: [M006](../../plan/milestones/M006-setlists.md).

## Behavior

### Navigation *(M006)*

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

- Rule: a setlist has one field, the name: required, at most 100 characters (counted as in the song form). It is cleaned when saved like the one-line fields of a song (see [Song form](songs.md#manage-songs-m005): spaces at the ends removed, a tab or line break inside becomes one space, invisible control characters removed).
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
- Rule: given the setlist has no songs, then instead of the list the empty state reads "No songs yet. Tap Add songs to choose some." Tapping the empty state does the same as Add songs: it opens *Choose songs*. For the keyboard the Add songs button is the only tab stop (the empty state is not one).
- Rule *(M007)*: tapping a song row starts play mode at that song; closing play mode (×, Back, Escape) returns to the setlist with the same scroll position (see [play-mode.md](play-mode.md#start-m007)). Editing and deleting the current song from play mode: see [Edit the current song](play-mode.md#edit-the-current-song).
- Rule *(Continue)*: given play mode left a place in this setlist (see [Continue](play-mode.md#continue)), then the first pill reads **Continue** and leads to that song, that song's row is marked, and the list opens scrolled so that row is in view, in place of the scroll position kept for closing play mode. Without such a place the pill reads Play and the scroll position is the one kept (see above).
- Rule: below the heading are the buttons Play (or Continue; not shown when the setlist is empty, see [play-mode.md](play-mode.md#start-m007)), Add songs (opens the song picker, see *Choose songs*) and Edit (opens *Edit setlist*). The screen itself has no buttons that change the setlist, so a tap on stage can only play a song.

### Edit setlist

A screen of its own, address `#/setlist/<setlist id>/edit`, opened by Edit: the order of the songs, removing songs, the name, and deleting the setlist.

**Open and close**

- Rule: the heading reads "Edit setlist"; below it the setlist's name and the number of its songs, e.g. "Friday gig · 3 songs" (one line, the name is shortened with an ellipsis, the count stays).
- Rule: the screen has a back button (←, name "Back to setlist") at the top, as the Setlist screen. The back button, the browser's Back, the Android back gesture and Escape (with no question open — an open question takes Escape first and closes) show the setlist again with the changes; the edit screen does not stay in the history. Given the edit screen was opened directly by its address, the back button and Escape show the setlist too.
- Rule: every change is saved at once; there is nothing to save or discard when leaving, so leaving never asks a question. So the screen has no Save, Done or Cancel button: the back button is the way out (CEO, 2026-12-01: a Done that only closes looked like it confirmed something; a Cancel would promise an undo that does not exist).
- Rule: given an address of a setlist that does not exist, then the Setlists screen shows, as for the setlist itself.

**Order and remove**

- Rule: the songs are listed in the setlist's order, each row with the Remove button (×) at its left, then the position, the title and the artist (no key chip), and the buttons Move up (↑) and Move down (↓) at its right: Remove is at the other end of the row than the moves, so a tap meant for a move does not remove a song (CEO, 2026-12-01). Tapping the row itself does nothing (songs are opened from the setlist, not from here).
- Rule: Move up swaps the song with the one above it, Move down with the one below; the positions update at once. The first song's Move up and the last song's Move down are disabled (shown faded, a tap does nothing).
- Rule: Remove takes the song out of the setlist at once, without a question; the song stays in the library. The positions of the songs below it update.
- Rule: the screen keeps its scroll position after each change. After Move up or Move down the same button of the moved song keeps the keyboard focus (when it became disabled at the top or bottom, the focus goes to the other move button of that song); after Remove the focus goes to the next row's Remove, or to the back button when there is none.
- Rule: given the setlist has no songs, then instead of the list the empty state reads "No songs in this setlist." Rename and Delete setlist still show.

**Rename and delete**

- Rule: the Rename button (✎, name "Rename setlist") sits at the right of the heading; the Delete setlist button (danger outline) sits below the list, far from the back button and from Rename.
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

- Rule: the Song view has an Add to setlist button in the song header, at the end of the artist row (after the key) and above the song text, so it is in sight when the song opens; it scrolls away with the header (not in the stage top bar: there is no room for it on a 320 px phone; CEO, 2026-11-30). It reads "+ Setlist"; its name is "Add to setlist" (T-151).
- Rule: tapping it opens the question "Add to setlist" with a checkbox row for each setlist (sorted as on the Setlists screen; each row shows the name and the number of songs). The setlists that already have the song are checked. Buttons: Cancel and Done.
- Rule: Done adds the song at the end of each newly checked setlist and removes it from each unchecked one; the other songs keep their order. Setlists whose checkbox did not change are not changed. Cancel, Escape, Back or a tap outside closes the question without changes.
- Rule: given the song was deleted in another tab while its Song view is open, when the user taps Done, then no setlist is changed and the Songs screen shows, as for an unknown song.
- Rule: given there are no setlists, then the question reads "No setlists yet. Create one on the Setlists screen." with one button, Close.
- Rule: given a setlist already has 500 songs and not this song, then its checkbox cannot be checked (disabled) and its line reads "500 songs · full". Given a setlist became full in another tab while the question is open, then Done does not add the song to it; the other setlists are changed as checked.
- Rule: given Done fails (see *Save fails*), then the question stays open with its checkboxes as they were and shows the failure message at its top; no setlist is changed. Done with no checkbox changed saves nothing.

### Deleting a song

- Rule: given a song is in setlists, when the song is deleted (see [Delete](songs.md#manage-songs-m005)), then it is gone from all setlists: their lists and song counts no longer contain it, and the positions of the songs below it update. This does not count as a change of those setlists (their order on the Setlists screen stays).
- Rule: the delete question of a song does not change; it does not mention setlists.

### Sample setlist

- Rule: given the very first start (nothing stored yet), then one setlist is saved together with the sample songs: name "Sample setlist", songs in this order: *Amazing Grace*, *Greensleeves*, *House of the Rising Sun*, *When the Saints Go Marching In*. From then on it is an ordinary setlist: it can be changed and deleted, and it never comes back by itself — only *Reset data…* in [Settings](settings.md#reset-data-m009) saves it again, together with the sample songs.
- Rule: the sample setlist is saved as created and last changed at a fixed old time, 1 January 2000, like the sample songs ([songs.md](songs.md#manage-songs-m005), M104): so the Setlists screen, which shows the most recently changed first, shows it after every setlist the user created or changed.
- Rule: given the app was used before setlists existed (songs are stored), when the updated app starts, then no sample setlist is added (the sample songs may already be deleted or changed); the Setlists screen shows "No setlists yet. Tap + to add one." The songs stay exactly as they were.

### Saved on the device

- Rule: setlists are saved on the device like the songs ([Saved on the device](songs.md#manage-songs-m005)): they survive closing the app and updates, never leave the device, and a save asks the browser to keep the data for good. As for songs, a new changed time is always later than the stored one and a deleted setlist leaves a deletion mark (M104, [sync.md — Merge](sync.md#merge)).
- Rule: every setlist has an id made at random when it is created (it never changes) and remembers when it was created and when it was last changed.
- Rule: a setlist holds at most 500 songs. Why: every stored setlist is checked against fixed limits, so a damaged record or a huge imported file ([import-export.md](import-export.md)) cannot slow down or freeze the app; the setlist screens draw all rows at once. A real gig has far fewer songs, so the limit is generous on purpose.
- Rule: given the browser does not allow storage at all, then the Setlists screen shows the sample setlist and opening it and its songs works; every change (create, rename, delete, move, remove, choose songs, add to setlist) shows the failure message of that screen (see *Save fails*).
- Rule: given a stored setlist is damaged (the name or the list of songs has the wrong type, the name is empty or longer than its maximum, the list holds more than 500 songs or a song twice, the id is missing, or a time is not one), then it is left out of the app and stays in storage untouched; a warning is logged, without its content.
- Rule: given a setlist names a song that does not exist (any reason), then the song is left out of the list and of the count, as if it had been removed.

**Save fails**

- Rule: given a change of a setlist fails (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then the screen shows the setlist as it is stored, and a message at the top of the screen: "Could not save the change. The device's storage is full or not available." The message stays until the next change or until the screen is left. In a name question, the question stays open with the typed name and shows the message inside it.
- Rule: given the setlist was deleted in another tab while its screen is open, when the user makes a change (move, remove, rename on Edit setlist, Done in the picker), then nothing is saved (the setlist does not come back) and the Setlists screen shows.
- Rule: given the song picker's Done fails, then the picker stays open with its checkboxes as they were, and shows the message at the top.

**The app was updated in another tab**

- Rule: the same as for songs ([The app was updated in another tab](songs.md#manage-songs-m005)): the notice bar with Reload shows, and changes fail with the message above. Changes of setlists in another tab of the same version need nothing: each screen reads the setlists when it opens.

**Security**

- Rule: the setlist name is user input like the song fields: it is shown as plain text everywhere (Setlists screen, Setlist heading, picker, questions, Add to setlist), and it is checked for its type and maximum length when saved and when read.

## UX and visual design

Browse screens ([guidelines](../design/guidelines.md#principles)): full attention, before or between gigs; the usual touch targets and type scale. The page and column come from the [app shell](app-shell.md#ux-and-visual-design). The shared components (tab bar, back button, checkbox row, row buttons, bottom action bar) and their values are in the [design guidelines](../design/guidelines.md#components-m006); the screens' values are in `app/styles/` (one file per screen).

### Tab bar

```
┌────────────────────────────────┐
│ …list scrolls under the bar…   │
├────────────────────────────────┤
│     ≡≡              ☰☰         │  icon above the label
│    Songs         Setlists      │  active tab in the accent color, the other muted
└────────────────────────────────┘  + safe area at the bottom
```

- Fixed at the bottom of the window, full window width; the two tabs share the width of the content column (on wide screens they stay in the column, the bar's background spans the window).
- Icons: three lines for Songs, a numbered list for Setlists; the whole half is the target.
- The page gets extra bottom padding, so the last row can scroll above the bar. In landscape on a phone the bar stays and the page scrolls under it — accepted for a browse screen.

### Setlists screen

```
┌────────────────────────────────┐
│ Setlists                 ┌──┐  │  page header + Add button, as on the Songs screen
│ 2 setlists               │+ │  │  (name "New setlist")
│                          └──┘  │
│ ┌────────────────────────────┐ │
│ │ Friday gig                 │ │  setlist row: name on one line, ellipsis;
│ │ 12 songs                   │ │  count muted; looks like a song row without chip
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ Sample setlist             │ │
│ │ 4 songs                    │ │
│ └────────────────────────────┘ │
├────────────────────────────────┤
│    Songs         Setlists      │  tab bar, Setlists active
└────────────────────────────────┘
```

- No search field. The Songs screen gets the same tab bar (Songs active); nothing else on it changes.

### Setlist screen

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button
│ │← │                           │
│ └──┘                           │
│ Friday gig                     │  title, wraps
│ 3 songs                        │  count muted
│ ┌────────┐ ┌────────────┐ ┌──────┐  pills: Play first (play-mode.md)
│ │▶ Play  │ │+ Add songs │ │ Edit │
│ └────────┘ └────────────┘ └──────┘
│ ┌────────────────────────────┐ │
│ │ 1  Amazing Grace      ┌─┐  │ │  song row with the position in front;
│ │    Traditional        │G│  │ │  the whole row starts play mode
│ └───────────────────────└─┘──┘ │
│ …                              │
└────────────────────────────────┘
```

- **No tab bar.** The back button sits at the top left in the flow of the page (it scrolls with it), like the heading.
- **More button (M008):** the More button (⋯) at the right of the name, with *Export setlist* ([import-export.md](import-export.md#more-on-the-setlist-screen-and-the-song-view)).
- **Song row:** the song row of the Songs screen with the position in front (muted, right-aligned, just `10`, no dot).
- **Continue (play-mode.md):** the Play pill reads "Continue" (same accent pill and ▶). The row to continue with has the tint of a checked row (`--color-tint`) and a 4 px `--color-accent` edge inside its left side, so it stands out while scrolling without a text label; it also has `aria-current="true"`. It is scrolled to the middle of the window.
- **No failure message:** the screen makes no changes, so nothing on it can fail (changes fail on *Edit setlist* and in the song picker, which show the message).

### Edit setlist screen

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button
│ │← │                           │
│ └──┘                     ┌──┐  │
│ Edit setlist             │✎ │  │  title left, Rename (round button) right
│ Friday gig · 3 songs     └──┘  │
│ ┌───┬────────────────────────┐ │
│ │   │ 1  Amazing Grace   ┌──┐│ │  edit row: × at the left,
│ │ × │    Traditional     │↑ ││ │  ↑ above ↓ at the right
│ │   │                    ├──┤│ │  (↑ faded on the first row)
│ │   │                    │↓ ││ │
│ │   │                    └──┘│ │
│ └───┴────────────────────────┘ │
│ …                              │
│ ┌────────────────────────────┐ │  Delete setlist: danger outline pill,
│ │       Delete setlist       │ │  full width
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- **No tab bar.** The back button sits at the top left in the flow of the page, as on the Setlist screen; Back and Escape work too. No Done or Cancel: changes are saved at once (see [leaving an edit screen](../design/guidelines.md#principles)).
- **Header:** the page header ("Edit setlist" and the line "Friday gig · 3 songs" below it) with the Rename button at its right: round, 44 × 44 px, `--color-surface`, a pencil drawn as an inline SVG (20 px, 2 px stroke, `--color-ink`), placed like the More button (top-aligned with the heading, `--space-3` from it); name "Rename setlist" as a tooltip. States as the plain pill.
- **Delete setlist:** the danger outline pill at full column width, 32 px (`--space-6`) below the list, as Delete song in the song form (CEO, 2026-12-01: consistent), so it is far from the back button, Rename and the row buttons.
- **Edit row:** the song row with Remove (×) at its left edge, then the position, the text, and Move up above Move down at its right edge, in place of the key chip (names as tooltips "Move up", "Move down", "Remove from setlist"); the row's padding is 4 px on all sides, so the round buttons sit near its edges. Remove and the moves are at opposite ends of the row, so a thumb on the moves does not hit Remove (CEO, 2026-12-01; × left as in the edit mode of phone lists). The keyboard order follows the row: Remove, Move up, Move down. The title may wrap to two lines (then ellipsis); on a 320 px phone that is about 12 characters per line — accepted: the edit screen is for moving, the title only needs to be recognizable. The artist stays one line. The row itself is not a link (no hover or pressed state).
- **Failure message:** at the top, above the header. After a failed change the page scrolls to the top so the message is seen; the keyboard focus stays on the pressed button.

### Name question (create, rename)

```
├────────────────────────────────┤  bottom sheet on a phone, card on wider screens
│ New setlist                    │  dialog title
│ Name                           │  text field label
│ ┌────────────────────────────┐ │
│ │ Friday gig                 │ │  text field, focused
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
│ Choose songs                   │  title
│ Friday gig · 3 selected        │  muted, 1 line (the name is shortened, the count stays)
│ ┌────────────────────────────┐ │
│ │ Search title, artist       │ │  the search field of the Songs screen
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ☑  Amazing Grace      ┌─┐  │ │  checkbox row
│ │    Traditional        │G│  │ │
│ └───────────────────────└─┘──┘ │
│ …                              │
├────────────────────────────────┤  bottom action bar, fixed
│ ┌────────────┐ ┌─────────────┐ │  Cancel (plain) and Done (accent), each half the width
│ │   Cancel   │ │    Done     │ │
│ └────────────┘ └─────────────┘ │
└────────────────────────────────┘
```

- No tab bar and no back button: Cancel is the way back. The page gets extra bottom padding for the bar, like the tab bar.
- A checked row has a tinted background, so checked songs stand out while scrolling.

### Add to setlist (Song view)

```
│ House of the Rising Sun        │  song header: the title
│ Traditional · ┌────┐ ┌────────┐│  the artist row: artist, key chip, then
│               │Am ⌄│ │+ Setlist││  a small outline pill "+ Setlist" (T-151):
│               └────┘ └────────┘│  44 px high, 1 px --color-line, small 600 ink,
│                                │  name "Add to setlist"; 24 px
│    Am      C        D          │  the song text
```

- The question: the dialog component with checkbox rows (on the dialog's surface, without the row background), then Cancel and Done. A long list scrolls inside the dialog.
- On every screen the page never scrolls sideways at 320 px (texts end with an ellipsis or wrap; the setlist heading wraps, never shortened) — the e2e tests check it.

## Notes for Design / Engineering

The modules, data version 2, routes and the save-at-once screens are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md); the storage follows [ADR P-0009](../decisions/P-0009-song-storage.md).

## Out of scope

- Drag-and-drop reordering, sets within a setlist (e.g. "Set 1", "Set 2"), breaks, song durations and the length of a setlist.
- A date, venue or notes of a setlist (only the name; CEO, 2026-11-29).
- The same song twice in one setlist (CEO, 2026-11-29).
- Search or sorting choices on the Setlists screen.
- Copying a setlist. Sharing a setlist as a file: *Export setlist* in the Setlist screen's More menu ([import-export.md](import-export.md#export-a-setlist)).

## Open questions

None.

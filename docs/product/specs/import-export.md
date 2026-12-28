# Import and export

- **Status:** draft

## Purpose

Move songs and setlists in and out of the app as files: back up the whole songbook and restore it (on the same or another device), and share a song, chosen songs or a setlist with another musician. The data live only on the device ([songs.md — Saved on the device](songs.md#manage-songs-m005)); clearing the browser's data, or Safari removing the data of a website not used for a while, would erase everything — a backup file is the protection. Scope and the CEO's agreements: [M008](../../plan/milestones/M008-import-export.md). File format: [ADR P-0010](../decisions/P-0010-setlist-file.md).

## Behavior

### The More menu

- Rule: a More button (⋯, name "More") sits at the right of a screen's heading. Tapping it opens a menu with the actions for what the screen shows: the whole songbook on the list screens, this setlist, this song; the three tab screens also offer the app's own screens, Settings and About Setlist (one pattern everywhere; CEO, 2026-11-30):

  | Screen | Where the More button is | Items, in this order |
  |---|---|---|
  | Songs | page header, to the right of the Add button (+) | **Import file**, **Export songs**, **Back up everything**, **Settings**, **About Setlist** |
  | Setlists | page header, to the right of the Add button (+) | **Import file**, **Export setlists**, **Settings**, **About Setlist** |
  | Band *(T-297)* | page header | **Settings**, **About Setlist** |
  | Setlist | to the right of the setlist's name | **Export setlist** (above it *Start live room*, [live-room.md](live-room.md#band-tab)) |
  | Song view | last in the stage top bar (T-151) | **Export song**, **Print song** *(M101)*, **Full screen** *(T-157)* |

  Each list screen exports what it lists; Import file is on both. Back up everything (the backup of the whole songbook) is on the Songs screen only: on the Setlists screen "all" read as "all setlists" (CEO, 2026-12-01). Settings and then About Setlist are the last items on both list screens and the only ones on the Band screen: the actions of a room and of the guest setlist stay on their cards ([live-room.md](live-room.md#band-tab); CEO, 2026-12-28); they open the Settings and the About screen ([settings.md](settings.md); CEO, 2026-11-30 and 2026-12-11). Play mode and the Edit setlist screen have no More button. The AI prompt and Paste from clipboard (M011) are not in a More menu: they are only in the New song form ([songs.md — Bringing songs in](songs.md#bringing-songs-in-m011); CEO, 2026-12-07).
- Rule: an export of what the user chooses or of what the screen shows is named *Export …*; the backup of the whole songbook is *Back up everything*. No menu item ends with "…" (CEO, 2026-12-15: the dots looked untidy in the menu); an item that asks for something first (Import file, Export songs, Export setlists) or opens another screen (Settings, About Setlist) is named by its action alone; the other items send the file out at once (**Print song**, M101, opens the system's print dialog, see [songs.md — Print a song](songs.md#print-a-song-m101); **Full screen**, T-157, turns full screen on, see [songs.md — Song view](songs.md#song-view-m003)).
- Rule: every item has an icon before its label, the same icon for the same action on every screen: Import file ↓ (arrow into the tray), Export songs, Export setlists, Export setlist and Export song ↑ (arrow out of the tray), Back up everything (archive box), Settings (gear), About Setlist (circled "i"), Print song (printer), Full screen (the frame of four corners of the stage button, T-157). The icons are decoration (hidden from screen readers; the label is the name). In the Songs and Setlists menus a divider separates Settings and About Setlist from the items above (CEO, 2026-12-15, chosen from a prototype: variant D, the same icons on all four menus). Rejected in the prototype: icons only on some menus and a divider in every menu (the one-group menus have nothing to divide; so has the Band menu, T-297).
- Rule: choosing an item closes the menu and starts the item. A tap outside the menu, Escape and the Android back gesture close it without doing anything; the screen stays as it was and its address does not change. Opening the menu adds nothing to the history, so the browser's Back button acts as on the screen without the menu (as with a question).
- Rule: when the menu opens, the keyboard focus goes to its first item; the up and down arrow keys move between the items (Home and End to the first and the last), Enter or Space chooses the focused one. When the menu closes without a choice, the focus returns to the More button. These rules hold for every More menu.

### The Setlist file

What every export writes and the import reads. Details of the format: [ADR P-0010](../decisions/P-0010-setlist-file.md).

- Rule: there is one file format for everything — one song, chosen songs, a setlist, chosen setlists and a backup: a JSON file with the extension `.json`. It holds a list of songs and a list of setlists (either may be empty), so the import does not need to know what kind of export made it.
- Rule: each song is in the file with all of its stored fields: id, title, artist, key, format, notation, transposition (T-098; only when the song is transposed), text, source and date of import (when it has them), video (T-095; when it has one), tags (M203; when it has any, as a list of texts), private note (T-232; when it has one), and the times it was added and last edited. Each setlist with its id, name, its songs' ids in order, and the times it was created and last changed.
- Rule: a file with a setlist always holds the setlist's songs too, so it works on another device.
- Rule: the font size and other preferences of the device are not in the file (they belong to the device; CEO, 2026-11-30).
- Rule: an export never changes anything in the app (no song or setlist gets a new time).

**File names**

- Rule: the file names are:

  | Export | File name |
  |---|---|
  | Back up everything | `setlist-backup-<date>.json`, e.g. `setlist-backup-2026-11-30.json` |
  | Export songs | `setlist-songs-<date>.json` |
  | Export setlists | `setlist-setlists-<date>.json` (also with one setlist checked) |
  | Export song | `<title>.json`, e.g. `Tichá noc.json` |
  | Export setlist | `<setlist name>.json`, e.g. `Friday gig.json` |

- Rule: the date is today's date on the device, `YYYY-MM-DD`.
- Rule: in a title or a setlist name used as a file name, the characters `\ / : * ? " < > |` and invisible control characters become `-`; spaces and dots at the start and the end are removed; letters with accents stay; a name longer than 80 characters is shortened to 80. Given nothing is left, then the name is `song` or `setlist`.

### Sending the file out

- Rule: given a phone or a tablet (a touch screen is the main input) whose browser can share files, when an export is made, then the system's share menu opens with the file (e.g. to send it by WhatsApp or e-mail, or to save it to Files or Google Drive).
- Rule: otherwise (a computer, or a browser that cannot share files), the file is downloaded as the browser downloads files (usually into Downloads).
- Rule: given the share menu was closed without choosing anything, then nothing else happens and no message shows.
- Rule: given the share menu cannot be opened (the browser refuses it), then the file is downloaded instead.
- Rule: iPhone (Safari and the app on the home screen) is not tested before the release; the CEO tests it later on a real device (CEO, 2026-11-30).

### Back up everything

- Rule: Back up everything is the backup of the songbook. It writes one file with all songs and all setlists of the device (named as in *File names*) and sends it out (see *Sending the file out*). Damaged records that the app leaves out ([songs.md](songs.md#manage-songs-m005), [setlists.md](setlists.md#saved-on-the-device)) are not in the file.
- Rule: given the device has no songs and no setlists, then the file is still written (an empty backup).
- Rule: given the data cannot be read (storage not allowed, or the app was updated in another tab), then nothing is written and a message shows: "Could not read your songs. The device's storage is not available."

### Backup reminder *(M101)*

A reminder so the songbook does not live on one device for months without a backup. It only reminds; it never backs up by itself and sends nothing anywhere.

- Rule: the app remembers when **Back up everything** last sent the file out. It is saved after the file was shared or downloaded, not when the share menu was closed without a choice and not when the data could not be read.
- Rule: the app also remembers whether songs or setlists changed since then: adding, editing and deleting a song or a setlist, changing the songs of a setlist, a song's transposition and notation, and an import. The sample data of the first start is not a change. An import that saved something is a change; one that was cancelled, failed or saved nothing is not.
- Rule: the reference time is the last backup. Given there has been none, it is the time of the first change of the data (kept while later changes follow), so a user who only looks around is not reminded. Given the user changes the data, backs up and changes it again, the reference is the time of that backup.
- Rule: the reminder shows when the data changed since the last backup **and** 30 days or more have passed since the reference time (CEO, 2026-12-08). Given nothing changed, it does not show, however old the backup is.
- Rule: the reminder says how long ago the last backup was ("Last backup: 42 days ago", "Last backup: 1 day ago") or, given there has been none, that there is no backup yet ("No backup yet"). The days are whole days by the device's clock; given the clock is before the reference time (the last backup or the first change), no reminder shows.
- Rule: the reminder is a card on the Songs screen, between the page header and the search field (CEO, 2026-12-11, from the prototype); from T-150 the header and the search field are one top bar that stays at the top, so the card sits right below that bar, above the list, and scrolls with the list: the title says how long ago the last backup was (as above), one line below it says "Back up to keep a copy of your songs off this device.", and two buttons: **Not now** and **Back up**. It shows only on the Songs screen, not on the Setlists screen or anywhere else.
- Rule: **Back up** on the card does what **Back up everything** does (the same file, the same share menu or download, the same message when the data cannot be read). Given the share menu was closed without a choice, the card stays.
- Rule: the reminder disappears as soon as **Back up everything** has sent the file out — from the card or from the More menu of the Songs or the Setlists screen.
- Rule: **Not now** takes the card away and puts the reminder off for **7 days** (CEO, 2026-12-11): it shows again when 7 days have passed since Not now and the reminder is still due. A backup ends the delay: after it, the 30 days count from the backup. Given the clock is before the time of Not now, the delay no longer counts. The 7 days are fixed; there is no setting.
- Rule: the reminder never interrupts: it does not show in play mode, in a form or in a question.
- Rule: the values (the last backup, the first change since it, the last Not now) belong to the device, as the font size: kept across restarts and updates, not in exported files or the backup. *Reset data…* forgets them, as the data are the samples again ([settings.md](settings.md)): then there is no backup and no change, so no reminder shows until the data change again.
- Rule: no network and no clock service: it works offline and uses the device's clock.

### Export songs

- Rule: Export songs (Songs screen) opens a screen to choose songs for an export, address `#/export`: the heading "Export songs", below it the number of checked songs ("0 selected", "3 selected"), the search field and all songs with a checkbox. It looks and works like [Choose songs](setlists.md#choose-songs-song-picker) of a setlist (sorting, the search, tapping a row, a checked song filtered out stays checked), but it is its own screen: the two may change apart later (CEO, 2026-11-30). No song is checked when it opens; the search text starts empty.
- Rule: given the library has no songs, then the list area shows "No songs yet."; given a search with no match, "No songs found."
- Rule: the screen has two buttons, always visible at the bottom: Cancel and Export. Export is disabled while no song is checked.
- Rule: Export writes one file with the checked songs, in the order of the Songs screen, and no setlists; then sends it out. After the file is downloaded or shared, the screen closes and the Songs screen shows again. Given the share menu was closed without a choice, the screen stays open with its songs checked.
- Rule: Cancel, Escape, Back and the Android back gesture close the screen without a question. It does not stay in the history.
- Rule: given a checked song was deleted in another tab, then it is left out of the file.
- Rule: given the songs cannot be read when Export is tapped (storage not allowed, or the app was updated in another tab), then nothing is written and the message of *Back up everything* shows at the top of the screen: "Could not read your songs. The device's storage is not available." The screen stays open with its songs checked.

### Export setlists

- Rule: Export setlists (Setlists screen) opens a screen to choose setlists for an export, address `#/export-setlists`: the heading "Export setlists", below it the number of checked setlists ("0 selected", "2 selected"), and all setlists with a checkbox, in the order of the Setlists screen (the last changed first). Each row shows the setlist's name and the number of its songs that exist, as on the Setlists screen ("12 songs"). Tapping a row checks or unchecks it. No setlist is checked when it opens. There is no search (CEO, 2026-12-01). It works like *Export songs* but is its own screen.
- Rule: given there are no setlists, then the list area shows "No setlists yet."
- Rule: the screen has two buttons, always visible at the bottom: Cancel and Export. Export is disabled while no setlist is checked.
- Rule: Export writes one file (named as in *File names*) with the checked setlists, in the order of the Setlists screen, and the songs of these setlists, each song once, in the order of the Songs screen; then sends it out. A song of a setlist that no longer exists is not in the file, and its id is left out of the setlist in the file (as in *Export a setlist*). A checked empty setlist is in the file too. After the file is downloaded or shared, the screen closes and the Setlists screen shows again. Given the share menu was closed without a choice, the screen stays open with its setlists checked.
- Rule: Cancel, Escape, Back and the Android back gesture close the screen without a question. It does not stay in the history.
- Rule: given a checked setlist was deleted in another tab, then it is left out of the file; given every checked setlist was deleted, then the file holds no setlists and no songs and is still sent.
- Rule: given the data cannot be read when Export is tapped, then nothing is written and the message of *Back up everything* shows at the top of the screen; the screen stays open with its setlists checked.
- Rule: given the address `#/export-setlists` is opened directly (a reload, a bookmark), then the screen shows; Cancel and a finished export then go to the Setlists screen in place of the address.

### Export a song

- Rule: Export song in the More menu of the Song view writes a file with the song (named as in *File names*) and sends it out. Play mode has no More button, so no export.

### Export a setlist

- Rule: Export setlist in the More menu of the Setlist screen writes a file with the setlist and its songs, in the setlist's order (named as in *File names*), and sends it out. An empty setlist is exported too (with no songs).
- Rule: a song of the setlist that no longer exists is not in the file, and its id is left out of the setlist in the file.

### Export a song or a setlist: reading fails

- Rule: given the data cannot be read (storage not allowed, or the app was updated in another tab), then nothing is written and the message of *Back up everything* shows: "Could not read your songs. The device's storage is not available."
- Rule: given the song or the setlist was deleted in another tab meanwhile, then nothing is written and the screen goes where an unknown song or setlist goes: the Songs screen (song) or the Setlists screen (setlist), as with Add to setlist ([setlists.md](setlists.md#add-to-setlist-from-a-song)).

### Import

#### Choosing the file

- Rule: Import file opens the device's file chooser. Given the user chooses a file, then the app reads and checks it (see *Checking the file*); given the user closes the chooser without a file, nothing happens.
- Rule *(M202)*: Import file takes two kinds of file: a **Setlist file** (many songs and setlists, the rest of this section) and a **song text** (one song as ChordPro or chords over lyrics, see *A song text*). The app tells them apart mostly by the content (CEO, 2026-12-16: the item keeps its name, the app finds out what the file is): the file is read as UTF-8 and a byte order mark at its start is dropped; then, given the file's name ends with `.json` (letter case ignored) or its text is JSON (any JSON value, also a list or a number), it is checked as a Setlist file exactly as before — so a damaged backup still gets "This is not a Setlist file.", never the song form; otherwise it is a song text. The name is used only for this choice, never shown or stored. The chooser offers `.json`, `.cho`, `.chordpro`, `.chopro`, `.crd`, `.pro` and `.txt` files; where the device lets the user choose any file, the content still decides.
- Rule: nothing is saved before the file has been checked and, when there are conflicts, the user has chosen what to do. A whole import is saved at once: all of it, or nothing.

#### Checking the file

- Rule: given one of these, then nothing is saved and a message shows, with one button, Close:

  | When | Message |
  |---|---|
  | The file is larger than 20 MB (a megabyte is 1024 × 1024 bytes; checked before it is read) | "The file is too big: 25 MB, at most 20 MB." (with the file's size, rounded up) |
  | The file cannot be read | "Could not read the file." |
  | The file is JSON but not a Setlist file: the marker of [ADR P-0010](../decisions/P-0010-setlist-file.md) is missing, `jsonVersion` is missing or not a whole number from 1, or `songs` or `setlists` is missing or not a list | "This is not a Setlist file." |
  | The file was made by a newer version of the file format | "This file was made by a newer version of Setlist. Update the app, then import it again." |
  | More than 5000 songs or 1000 setlists | "The file holds too many songs: 6200, at most 5000." (or "too many setlists: …, at most 1000.") |
  | No song and no setlist in it can be read | "The file has no songs or setlists." |

- Rule: every song and setlist in the file is checked exactly as a record read from storage ([songs.md — Saved on the device](songs.md#manage-songs-m005), [setlists.md — Saved on the device](setlists.md#saved-on-the-device)): the same types, maximum lengths and allowed values. In addition, the one-line fields (title, artist, key, source, setlist name) are cleaned as the song form cleans them, and the tags as [Song tags](songs.md#song-tags-m203) cleans them (empty and repeated tags dropped, sorted; M203; more than 10 tags or a tag longer than 30 characters after cleaning makes the song damaged) ([Song form](songs.md#manage-songs-m005)), and a song whose title is empty after cleaning is damaged. A song or setlist added or last changed after the year 2999 is damaged too: every later change needs a later time. The text is kept exactly as in the file.
- Rule: a damaged song or setlist is left out of the import (the rest is imported) and counted in the result. A song or setlist whose id is in the file twice: the first one counts, the next ones are damaged (a damaged record does not count as the first: given the first record with an id is damaged, the next good one with that id is imported).
- Rule: fields the app does not know are ignored; an older app ignores the tags (M203), so a file with tags still imports there, without them. A file without tags (made before M203) imports as songs without tags. A missing or bad transposition counts as 0 (T-098). A missing or unknown format or notation gets the fallback of [Song format](songs.md#song-format-m004) (`plain`, `unknown`).
- Rule: a setlist is checked on the ids as they are in the file (so 501 ids, or an id twice, make it damaged); only then are ids left out that name neither a song of the file nor a song on the device. Damaged songs of the file count as not in the file.

#### A song text *(M202)*

One song from a file — e.g. a `.cho` file downloaded from a website or written by the private scripts — comes in as if its text were pasted into the New song form ([songs.md — Bringing songs in](songs.md#bringing-songs-in-m011)). Nothing is saved until the user saves the form.

- Rule: the text is kept exactly as read (UTF-8, without the byte order mark, which marks the file and is not part of the song).
- Rule: given one of these, then nothing changes and a message shows, titled "Import file", with one button, Close:

  | When | Message |
  |---|---|
  | The file holds a zero byte (a picture, a PDF, any binary file) | "This is not a Setlist file or a song text." |
  | The file is not valid UTF-8 (e.g. a text saved in an old Central European encoding) | "Could not read the song text. Save the file as UTF-8 text, then import it again." |
  | The text is empty or only spaces and line breaks | "The file is empty." |
  | The text is longer than the song text's maximum (50 000 characters, [songs.md — Song form](songs.md#manage-songs-m005)) | "The song text is too long: 61 200 characters, at most 50 000." (with the text's length) |

- Rule: otherwise the New song form opens with the file's text in the Text field and autofill runs as for a paste into an empty form: the header fills the fields and the format is selected ([Autofill](songs.md#bringing-songs-in-m011)), and the filled fields are marked "from text". The result line of the start block reads "Text from the file. Filled in: Title, Artist, …" (or "Text from the file. Nothing to fill in.") and offers *Paste again*, not *Undo paste* (an undo would only empty the form; Cancel does that).
- Rule: the form is the ordinary New song form: the text and the filled fields are unsaved changes (Cancel asks *Discard changes?*); Save adds the song as any new song; Cancel and Back return to the screen where Import file was tapped. With a Source from the text (`{x_source}`), the date of import is the day of saving.
- Rule: given the New song form has a draft (it was left by Back with unsaved changes, [songs.md — Unsaved changes](songs.md#manage-songs-m005)), then the song text takes its place: the form opens with the file's text only, and the draft is gone (GM, T-167: the user chose a new song to bring in; an empty form plus the file's text is what a paste into an empty form gives).
- Rule: one file is one song: the whole text goes into the Text field, also when it holds several songs. The file's name is not used (a song without `{title}` gets its title typed by the user).
- Rule: the text is data from outside like a pasted one (see *Security*): shown as plain text, nothing in it runs.

#### Is it the same song?

- Rule: two songs have the **same content** when their title, artist, key, format, notation, transposition (T-098; a missing one counts as 0; it counts also for a song with the notation `unknown`, which keeps it unused), video (T-095; a missing one counts as empty, compared as written: the video is the user's own content, so a different video is a conflict and is never dropped without a question; CEO, 2026-12-06), tags (M203; none counts as an empty list; compared as the sorted lists as written, so `Folk` and `folk` differ: a spelling is the user's content, as the video; the order does not count), private note (T-232; the user's own content, as the video; given the file's song has none, then the note of the device's song does not count, because the file says nothing about it: a setlist saved from a live room never has the notes) and text are the same. Spaces at the start and the end of the text and the kind of line breaks (`\r\n`, `\r`, `\n`) are ignored; letter case and accents count. The source, the dates and the id do not count.
- Rule: two songs have the **same name** when their titles and their artists are the same, ignoring letter case and accents as the search does ([Search](songs.md#search)): *Tichá noc* is the same name as *ticha noc*, and *Straße* as *Strasse* *(M312, T-285)*.
- Rule: each song of the file falls into one of these cases (the first that applies):

  | Case | On the device | What it means | What happens |
  |---|---|---|---|
  | A | a song with the same id and the same content | the same song | skipped |
  | B | a song with the same id, other content | the same song, edited on another device | **conflict** |
  | C | a song with another id and the same content | the same song entered twice | skipped |
  | D | a song with another id and the same name, other content | another version of the song | **conflict** |
  | E | nothing of the above | a new song | added, with its id and times from the file |

- Rule: given several songs on the device have the same name as a song of the file (case D), then the one edited last is "yours" for the choice below.
- Rule: the songs of the file are also matched with each other, in the order of the file: a song with the same content as an earlier song of the file counts as that song (checked before the cases above; case A for the result, "already" — it is not added twice); two songs of the file with the same name and other content are both imported, each by the cases above (two versions in one file are no conflict).
- Rule: a song on the device is replaced at most once in one import: given a second song of the file would replace the same song (Replace mine), then that second song is kept as both (see *Keep both*).
- Rule: given a song is stored on the device but damaged (left out of the app, [songs.md](songs.md#manage-songs-m005)) and a song of the file has its id, then the stored record is never changed: the song of the file is added with a new random id, as in case E (the setlists of the file then point to it). It is still matched by its content and name (cases C and D); only its id is new. The same for a damaged stored setlist.
- Rule: setlists follow the same idea, where the content of a setlist is its name and its songs in order (after the songs of the file are matched, see *Setlists of the file*, as if their conflicts were skipped — so which setlists differ does not depend on the choice), and its name compares as a song's title:
  - the same id and the same content — skipped;
  - the same id, other content — **conflict**;
  - another id, the same name and the same songs — skipped;
  - another id, the same name, other songs — added, with " (2)" after its name (see *Keep both*; no question, CEO 2026-11-30);
  - otherwise — added.

#### Conflicts

- Rule: given the file has no conflicts, then it is imported right away and the result shows.
- Rule: given the file has conflicts (cases B and D, setlists with the same id and other content), then one question shows before anything is saved:
  - title: "Some songs differ from yours" (or "Some items differ from yours" when a setlist is among them),
  - a summary line of the file, e.g. "In the file: 12 new songs, 3 songs you already have, 2 songs that differ." — three parts (new, already on the device, in conflict), each naming its songs and setlists ("2 songs and 1 setlist that differ", "1 song that differs"); a part whose numbers are zero is left out,
  - the list "These differ from your versions:" with one line per conflict: a song as "<title> — <artist>" ("Unknown artist" when empty), a setlist as "<name> (setlist)". At most 20 lines; then "and 5 more".
  - four buttons: **Keep both** (accent), **Replace mine**, **Skip** and **Cancel**.
- Rule: the choice applies to all conflicts of this import (songs and setlists); a choice per song is not offered (CEO, 2026-11-30).
- Rule: Cancel, Escape, Back, the Android back gesture and a tap outside close the question; nothing is saved.

#### Keep both (the recommended choice)

- Rule: the song from the file is added as a new song. Its title gets " (2)" at the end, or " (3)", " (4)" … — the first number that no song on the device or in this import has with the same name. Given the title would then be longer than 200 characters, it is shortened so the number fits.
- Rule: in case B (the same id), the added song gets a new random id; the setlists of the file then point to the added song. In case D it keeps its id from the file.
- Rule: a setlist in conflict is added with a new random id and " (2)" (or the next free number) after its name, shortened to 100 characters the same way.

#### Replace mine

- Rule: your song gets the title, artist, key, format, notation, transposition, text, source, date of import and video (T-095; none when the file's song has none) from the file. It keeps its id and the time it was added; the time of its last edit is now. It stays in all your setlists. The tags (M203) are taken from the file too (none when the file's song has none). The private note (T-232) is taken from the file when its song has one; otherwise yours stays.
- Rule: your setlist gets the name and the songs from the file; it keeps its id and the time it was created; the time of its last change is now.

#### Skip

- Rule: the songs and setlists in conflict are not changed and nothing is added for them.

- Rule: importing the same file again after Keep both finds the same conflicts again and adds one more copy ("(3)"); this is accepted — Skip is the choice for a file imported before.

#### Setlists of the file

- Rule: a setlist of the file always points to the songs it had in the file, wherever they ended up: to the song on the device when the song was skipped (cases A, C), when it was replaced, or when the conflict was skipped (cases B, D); to the added song otherwise.
- Rule: given a song is in a setlist twice after this (two songs of the file became one song of the device), then only its first place stays.

#### Result

- Rule: after the import is saved, a message shows with one button, Close. Its title is "Import done" and it has one line for each number that is not zero:
  - "Added: 12 songs, 1 setlist."
  - "Replaced: 2 songs." (Replace mine)
  - "Already on this device: 3 songs, 1 setlist." (skipped as the same, cases A and C)
  - "Skipped: 2 songs that differ, yours were kept." (Skip)
  - "Left out: 1 damaged song, 1 damaged setlist." (damaged records of the file)
  
  A setlist added with a number after its name without a question counts in "Added". Singular and plural as elsewhere ("1 song", "2 songs", "1 setlist"). Given nothing was added or replaced, then the title is "Nothing to import" and the same lines follow.
- Rule: after Close the screen the import was started from shows the new state (the song list or the setlists, with the new counts), with the keyboard focus on its More button.
- Rule: imported songs and setlists are ordinary songs and setlists: they can be edited and deleted. Their times come from the file (an added song keeps the time it was added and last edited on the other device), so they take their place in the order of the Setlists screen by those times. The one exception (M104): a song or setlist saved under the id of one deleted on this device gets a time of its last change later than that delete, so a sync keeps it ([sync.md — Other features with sync](sync.md#other-features-with-sync)).

#### Saving fails

- Rule: given saving the import fails (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then nothing is saved and a message shows: "Could not import. The device's storage is full or not available. Nothing was changed." with one button, Close.
- Rule: given songs or setlists were changed in another tab after the question showed, then the import is matched again against the stored data when it is saved, with the choice already made (no new question). Given the file had no conflicts when it was checked and a conflict appears only when it is saved, then that conflict is skipped (your version is kept, the result counts it under "Skipped").

#### Security

- Rule: a file is data from outside, like a song typed by the user: every field of an imported song or setlist is shown as plain text everywhere — also in the conflict question and the result. Markup such as `<script>` or `<img src=x onerror=…>` shows as written and nothing in it runs.
- Rule: a Setlist file is read only as JSON and a song text only as text (M202); nothing in either is ever run, and nothing in it is used as an address or a file name on the device.
- Rule: only the known fields of a song and a setlist are taken from the file (see *Checking the file*); the limits of the file size and of the numbers of songs and setlists keep a huge file from freezing the app.

## UX and visual design

The list screens and the Setlist screen are browse screens, the Song view a stage screen ([guidelines](../design/guidelines.md#principles)). Sizes, colors and states of the More button, the menu and the dialog with stacked buttons are in the [design guidelines — Components (M008)](../design/guidelines.md#components-m008); the code holds the exact values.

### Page header with More

Songs screen (the Setlists screen the same):

```
┌────────────────────────────────┐
│ Songs              ┌──┐ ┌──┐   │  page header: title and count left;
│ 12 songs           │+ │ │⋯ │   │  + (accent, round) and ⋯ (plain, round)
│                    └──┘ └──┘   │
│ ┌────────────────────────────┐ │
│ │ Search title, artist, tag  │ │
```

- **More button:** right-most in the header; the Add button moves left of it. On a 320 px phone "Songs" and "Setlists" fit beside both buttons.

### Menu

```
│ Songs              ┌──┐ ┌──┐   │
│ 12 songs           │+ │ │⋯ │   │
│        ┌─────────────────────┐ │  menu card below the button, its right edge
│        │ Import file        │ │  on the button's right edge, just below it
│        │ Export songs       │ │  (Setlists screen: Export setlists
│        │ Back up everything  │ │  and no Back up everything)
│        │ Settings           │ │  (both screens and Band)
│        │ About Setlist       │ │  (both screens and Band, M101)
│        └─────────────────────┘ │
```

- A card never wider than the column. It floats above the page (does not move the list) and scrolls away with the page header if the page scrolls. Every item text fits on one line.
- No backdrop: the page stays visible; a tap outside closes the menu and does nothing else.

### Export setlists screen

The look of the Export songs screen without the search field: heading "Export setlists", the line below it "2 selected", then the checkbox rows in the card list of the song lists (one surface card, a line between the rows; T-169) (the shared checkbox row: the setlist's name as the main line and the song count below it, each on one line with an ellipsis in the muted small text, as on the Setlists screen), the bottom bar Cancel (plain) and Export (accent; faded while disabled). Styles in its own file.

```
┌────────────────────────────────┐
│ Export setlists                │
│ 2 selected                     │
│ ┌────────────────────────────┐ │
│ │☑ Friday gig                │ │
│ │  12 songs                  │ │
│ │☐ Wedding                   │ │
│ │  8 songs                   │ │
│ └────────────────────────────┘ │
│ ┌────────────┐ ┌─────────────┐ │
│ │  Cancel    │ │   Export    │ │  bottom action bar
│ └────────────┘ └─────────────┘ │
└────────────────────────────────┘
```

### Export songs screen

The look of the song picker screen of [setlists.md](setlists.md#song-picker-screen), built from the same shared components (search field, the card list of checkbox rows — one surface card, rows of the card list's height, a line between them, as on every song list (T-160) — bottom action bar), with other texts: heading "Export songs", the line below it "3 selected" (no setlist name), the bottom bar Cancel (plain) and Export (accent; faded while disabled). Styles in its own file.

### More on the Setlist screen and the Song view

The same More button and menu as on the list screens, at the right of the heading, top-aligned with its first line; the heading wraps in the width left beside it.

Setlist screen (a long name wraps beside the button):

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button
│ │← │                           │
│ └──┘                     ┌──┐  │
│ Friday gig at the        │⋯ │  │  name (wraps) and count left; ⋯ right,
│ Old Town Hall            └──┘  │  top-aligned with the name's first line
│ 3 songs    ┌─────────────────┐ │  menu card below ⋯, right edges aligned
│ ┌────────┐ │ Export setlist  │ │
│ │▶ Play  │ └─────────────────┘ │
│ └────────┘                     │  the pills row as before (Play, Add songs, Edit)
```

Song view:

```
┌────────────────────────────────┐
│ ┌──┐┌────┐         ┌──┐  ┌──┐  │  stage top bar, unchanged
│ │× ││Edit│         │A−│  │A+│  │
│ └──┘└────┘         └──┘  └──┘  │
├────────────────────────────────┤
│ Tichá noc                ┌──┐  │  song header: title, artist and key left;
│ Franz X. Gruber  ┌──┐    │⋯ │  │  ⋯ right, top-aligned with the title
│                  │C │    └──┘  │
│                  └──┘          │
│              ┌───────────────┐ │  menu card below ⋯, right edges aligned
│ ┌────────────│ Export song   │ │  (covers Add to setlist while open)
│ │ + Add to se└───────────────┘ │
│ └──────────────────┘           │
```

- **Setlist screen:** the name and the count on the left, the More button right. The name wraps beside the button, never shortened. The pills row below is unchanged.
- **Song view:** the More button at the right of the song header, beside the title, artist and key; it scrolls with the header (not in the sticky stage top bar, which stays as it is). *Add to setlist* stays alone below the header. Why not at the top (CEO, 2026-12-01, T-082 rejected): the stage top bar holds only the controls of the screen — × and Edit one tap away, A− and A+ always visible while the text scrolls, the same bar as in play mode; ⋯ acts on the song, so it sits with the song's title. Swapping it with A− / A+ would hide them when scrolled, a fifth stage button does not fit a 320 px phone, and moving Edit into the menu would make it two taps.
- **Edit setlist:** unchanged — Rename and Delete setlist, no Export.

### Backup reminder card *(M101, T-122)*

Songs screen, when the reminder is due:

```
┌────────────────────────────────┐
│ Songs              ┌──┐ ┌──┐   │
│ 12 songs           │+ │ │⋯ │   │
│                    └──┘ └──┘   │
│ ┃ Last backup: 42 days ago     │  title (body, semibold, ink)
│ ┃ Back up to keep a copy of    │  one line (small, muted)
│ ┃ your songs off this device.  │
│ ┃          Not now  (Back up)  │  plain pill without fill · accent outline pill
│ ┌────────────────────────────┐ │
│ │ Search title, artist, tag  │ │
```

- The [reminder card](../design/guidelines.md#reminder-card) of the guidelines. It is in the flow of the page and scrolls with it; it covers nothing.
- After Not now the focus goes to the search field; after Back up it stays where the share menu or download left it (the search field when the card is gone).
- Chosen by the CEO from a prototype (2026-12-11): the card, because it is seen without opening anything and Back up is one tap away. Rejected: a line in the More menu with a dot on the More button (too easy to miss). *Not now* puts the reminder off for a fixed 7 days, not until the next start: a start of an installed app is not predictable. Not a bar at the top: the top is the update notice's.

### Questions and messages

All use the dialog component ([guidelines](../design/guidelines.md#dialog)).

- **Conflict question:** title, the summary line, the label "These differ from your versions:", then the list (one line each with an ellipsis, no bullets). The four buttons stack, full width, in this order: Keep both (accent), Replace mine (plain), Skip (plain), Cancel (plain). Cancel is the safe choice (Escape, a tap outside and Back choose it). The title gets the focus and the dialog opens scrolled to its top, so the summary is seen and heard first; Tab leads to the buttons. (Not the focus on Cancel: Safari scrolls a dialog to its focused last button.) The content scrolls inside the dialog when it is long; the buttons scroll with it (stacked buttons: [guidelines](../design/guidelines.md#dialog-with-stacked-buttons)).
- **Messages** (result, file errors, read and save failures): title, one or more lines of text, one Close button (plain). The title of a file that cannot be imported and of a failed save is "Import file" (the item's name); the result has its own ("Import done", "Nothing to import"); a read failure of an export has the item's name (e.g. "Back up everything", "Export song").

- The page never scrolls sideways (file names and song names in dialogs end with an ellipsis or wrap).

## Notes for Design / Engineering

The layers and modules of import and export, sending a file out and the transaction of an import are described in [ARCHITECTURE.md — Import and export](../../../ARCHITECTURE.md#import-and-export) and in the header comments of the modules it names; test techniques in [docs/harness/testing.md](../../harness/testing.md).

Song text (M202, T-167): the modules and how the text reaches the form are described in [ARCHITECTURE.md — Import and export](../../../ARCHITECTURE.md#import-and-export) (*A song text*); one e2e test for the flow (`import-song-text.spec.js`), the checks and messages as unit tests (`import-kind`, `import-message`).

Backup reminder (M101): the pure rule, the stored state, the one place that marks a change and where the time of a backup is saved are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and the header comments of `domain/backup-reminder.js`, `data/database.js` and `ui/screens/songs-screen.js`.

## Out of scope

- A choice per song in the conflict question (later, if needed — [inbox](../../plan/inbox.md)).
- A restore that first deletes everything on the device (the import always merges).
- Importing several song texts at once (several files, a folder, a zip) or several songs from one text; texts in encodings other than UTF-8 (the private scripts convert them); the file's name as the song's title (M202). Fetching songs from websites belongs to the private scripts.
- Reading the header of a song's text (`{title}`, `{x_notation}` …) on import: the Setlist file has these as fields ([ChordPro for Setlist](../chordpro-contract.md#two-ways-into-the-app)).
- Automatic or cloud backup, sync between devices.
- A setting for the 30 days, or snoozing the reminder for a chosen time.
- Preferences (font size) in the backup.
- Exporting from play mode.
- Exporting one song as a ChordPro or text file for other apps — later if needed ([inbox](../../plan/inbox.md); CEO, 2026-11-30).

## Open questions

- iPhone sharing is checked later by the CEO on a real device (see *Sending the file out*).

# Live room

- **Status:** approved

## Purpose

A band plays one setlist together from their own phones and tablets. The leader shares a setlist through a temporary **room**; the others join with a PIN, the leader lets them in, they get the setlist on their devices, and when the leader (or a member with the right) moves to the next song, everybody's play mode follows — without accounts. The room is a convenience on top of offline play: once the setlist has arrived it plays without a network. Rooms are for bands invited by the CEO (band access keys). Scope and key decisions: [M300](../../plan/milestones/M300-live-room.md); the decision for a server of ours: [ADR P-0016](../decisions/P-0016-live-room-server.md); how the server works, its API and its tables: the [server reference](../live-room-server.md).

## Behavior

### Words

- **Room** — one live session of a band: one setlist, a PIN, a name, a leader and members; it lives at most 24 hours.
- **Leader** — whoever created the room, on the device that created it.
- **Member** — whoever joined and was let in by the leader. A member with the **right to switch** can move the room to another song.
- **Band access key** — the permission to create rooms, given by the CEO to a band's leader (e.g. `K7QF-2MZD-9XPA`).
- **PIN** — 4 digits, the address of one live room: 1000–9999 (no leading zero, so a phone or a spreadsheet that reads it as a number keeps it whole), chosen at random by the server and unique among the live rooms. Not a secret: a PIN gives only a request to join, never the setlist.
- **Guest setlist** — the setlist received from a room, kept on the device outside the library.

### Band tab

- Rule: **Band** is the third tab at the bottom, after Songs and Setlists, with the address `#/band`. The tab bar rules of [setlists.md — Navigation](setlists.md#navigation-m006) hold for all three tabs (switching replaces the address; each screen keeps its scroll position while the app is open; the tab bar only on these three screens).
- Rule: the Band screen is the home of the band features; it holds cards: **Live room** and, below it, the setlist kept from the last room. No "coming soon" cards.
- Rule: the header of the Band screen has the More button, as the Songs and the Setlists screen, with **Settings** and **About Setlist** ([import-export.md](import-export.md#the-more-menu); CEO, 2026-12-28, T-297). A live room goes on while they are open, and their back button leads back to the Band screen.
- Rule: the Live room card shows one of these states:
  - **nothing yet** — a line of what a live room is, and the buttons **Join a room** and **Start a room**;
  - **rooms you lead** — for each live room this device leads (one: a device is in one room at a time): the room name, the PIN, the number of members let in with "· Locked" while it is locked, who wants to join ("Zuzka wants to join", "3 people want to join") with *Play* (play mode at the room's current song) and *Open room* (the leader's room screen, where requests are answered). Neither *Join a room* nor *Start a room* is shown: a device is in one room at a time and ends it first;
  - **a room you are in** (as a member, also while waiting) — the room name and the state: "Waiting for the leader to let you in…" with *Cancel*; let in, "Connected" with *Play* (at the room's current song; while the app does not know it, e.g. offline, *Play* or *Continue* as for any setlist) and *Leave room*. Before the first answer of the server the state says "Connecting…" (a new request, whose room name is not known yet, reads "Joining a room", with *Cancel*), without a connection "Offline. Connecting again…" (*Play* stays), until the setlist arrives "Getting the setlist…", and given it cannot be kept, "The setlist could not be saved on this device." The setlist of the room shows here, not a second time as a guest setlist; the one of an older room stays in its card until the new one arrives. *Join a room* and *Start a room* are not shown: a device is in one room at a time and leaves it first (CEO, 2026-12-22);
  - **after a room** — the card is again as with nothing yet, so it is clear that the device is in no room; while the user has not seen it yet, a line right below the heading says how the room or the request ended (e.g. "The leader removed you from the room.") (CEO, 2026-12-22).
- Rule: **a guest setlist after the room** has a card of its own below the Live room card: the heading "Setlist from your last room", the text "The leader shared this setlist with you. It stays on this device and plays offline, until you remove it or join another room.", the setlist's name, "From the room <name>, <day and time>", *Play* and *Save to my library* (both outline buttons: *Join a room* is the filled one) and below them, quiet, *Remove* (CEO, 2026-12-22). The day and time are when the setlist arrived, in the device's time zone, in the words of the last sync ("today at 18:04", "12 December at 18:04"). Given play mode left a place in it, *Play* reads **Continue** and opens that song, by the rules of the Setlist screen ([Continue](play-mode.md#continue)).
- Rule: the Band tab works without a network: the card shows its state from the device. Given the device is offline and in no room (as a member or its leader), then the card shows "You are offline. Connect to the internet to join or start a room." below the buttons at once, not only after a tap, and the line goes away when the connection returns; the buttons stay enabled but open no form.
- Rule: the Setlist screen's More menu has **Start live room** (the same flow as *Start a room*, with that setlist chosen). Given no band access key is stored, it opens the key step first (*Band access key*). It shows for a setlist with songs.

### Band access key

- Rule: *Start a room* without a stored key opens the question **Band access key** (a dialog, the same one as in Settings): the text "Starting a room needs a band access key. Joining a room does not.", a field for the key and **Continue**; below them "No key yet?" with how to get one — "Ask for a key by e-mail. It is free for bands invited to try live rooms.", "You get one key for your band.", "Enter it here once. This device keeps it." — and **Request access**; then **Cancel**. The user reads how to ask before tapping (CEO, 2026-12-22). While the device is offline it does not open (*Band tab*).
- Rule: the Live room card says nothing about the key (CEO, 2026-12-22): most of a band only joins, and *Start a room* explains it.
- Rule: the key is entered once, in any letter case, with or without the dashes and spaces; the app keeps it on the device (as a setting, not in the backup and not synced) and sends it with every *create*. Settings show the stored key masked (`K7QF-••••-••••`) with *Remove* (*Live room in Settings*).
- Rule: while the user types, the field shows capitals and the dashes by itself (with a keyboard that composes the text, once it is done). Given the text has not the form of a key (12 characters, without 0, 1, I, L and O), when the user confirms it, then the question says "Invalid key." and stays open; nothing is stored or sent. The line goes away with the next change.
- Rule: every key that cannot be used, but an expired one, gets the same neutral line "Invalid key.", whatever the reason — a typing mistake, an unknown or a revoked key: it tells nothing about the keys and stays true when the rules change (CEO, 2026-12-22).
- Rule: given the server answers that the key is not valid or was revoked, then the question opens again with "Invalid key.", and *Continue* with another key tries to create the room again by itself; given the user cancels, the stored key is kept until the user changes or removes it.
- Rule *(T-300)*: a key can have a **last day**: it creates rooms to the end of that day in UTC (1 or 2 a.m. of the next day in Bratislava). Given the key is past it, when the leader creates a room, then the question opens again with "The key has expired. Request access to extend it." instead of "Invalid key.", so the leader does not look for a typing mistake; only who holds the right key can see it (CEO, 2026-12-28). Given the CEO extends the key, then the same key works again and nothing is entered anew. An expired key never ends a live room: the room goes on to its own end, and members join it as before.
- Rule: **Request access** opens the existing feedback mail ([settings.md — About and feedback](settings.md#about-and-feedback-m101)) with the subject "Live room — band access key" and a body asking for the band's name, the contact person and an e-mail or a phone number. Nothing is sent by the app itself.
- Rule: joining a room never needs a key.

### Start a room

- Rule: the leader chooses a setlist with at least one song (or comes from *Start live room* of a setlist) and a **room name**: filled in with the setlist's name, editable, 1–40 characters after trimming; the field hints "Everyone who enters the PIN sees this name." The name follows the chosen setlist until the user types one; a setlist's longer name is cut to 40 characters. An empty name says "Enter a name." The setlists are listed as on the Setlists screen, the first one chosen, and the one the user comes from is first; those without songs are left out, and with none left the screen says "No setlist with songs".
- Rule: **Create room** sends only that setlist and its songs as a Setlist file with one setlist ([P-0010](../decisions/P-0010-setlist-file.md)), compressed; the songs in the setlist's order, each once. No other song, no settings, nothing else of the library. A song of the setlist that cannot be read (a damaged record) is left out, as in play mode.
- Rule: *Start a room* is a screen of its own, `#/start-room` (`#/start-room/<setlist id>` with that setlist chosen); while the room is being created the button says "Creating…" and a second tap does nothing. The room's screen `#/room/<PIN>` takes its place, so Back leads to where the user came from (the Band screen; a setlist's *Start live room* ends on the Band screen). Given this device leads no live room with that PIN, then the Band screen shows.
- Rule: given the server creates the room, then the leader's room screen shows the **PIN** large, the room name, "Ends tomorrow at 18:04" (24 hours after creation), **Share link** (the system share sheet, or **Copy link** where it is missing) with the text "Join our live room “<name>” in Play Setlist.", on the next line "PIN 4821 (in the app: Band → Join a room)" and on the last "No app? <link>" (*Link to join*; CEO, 2026-12-22), and the list of people (empty: "Nobody yet. Send the link to your band.").
- Rule: given the device's storage refuses the new room (e.g. it is full), then the room is kept while the app is open, so a created room can always be led.
- Rule: the room's setlist is the **snapshot** sent at *Create room*; it never changes in the room. The leader's device keeps the snapshot with the room and plays it (not the library's setlist): a later edit, reorder or delete in the library does not change the room. To play a changed setlist, the leader starts a new room.
- Rule: the leader's device keeps the **leader token** of the room for the room's life; it proves the device created the room. It lives only on that device (another device of the same person cannot lead the room), is never shown, and leaves the device only to our server.
- Rule: one key may lead **at most 3 live rooms** at once (a limit of the server); one device leads one at a time (the next rule).
- Rule (CEO, 2026-12-22): a device is in **one room at a time**, as its leader or as a member: while it leads a live room, *Start a room* is not shown on the Band card, and the Start a room screen (e.g. from *Start live room* of a setlist) says "This device leads the live room “<name>”. End it before you start another one." with **Open room** in place of the form, and asks for no key. The server keeps its limit of 3 live rooms per key: a key belongs to a band, and a leader who lost the device could not start again until the old room ends.
- Rule: one device is in at most one room as a member, and a device that leads a room cannot join another as a member. To join another room it leaves the first one (*Band tab*); leaving keeps the guest setlist until the new one replaces it. On a device that leads a live room the Join screen shows a line in place of the form: "This device leads a live room, so it cannot join another one."; on a device that is in a room or waits for one, the Start a room screen says "This device is in the live room “<name>”. Leave it on the Band screen first." (before the server's first answer "This device is asking to join a live room. Cancel it on the Band screen first.") and asks for no key.
- Rule: given creating fails, then nothing changes on the device and a line says why (see *Messages*).

### Join a room

- Rule: **Join a room** shows the fields **PIN** (4 digits, a number keyboard) and **Nickname** (1–24 characters after trimming; filled in with the nickname of Settings when one is set, and the user may change it for this room — the change does not change the setting) and the button **Join**.
- Rule: it is a screen of its own, `#/join`; Back and Escape lead to the Band screen. The PIN field takes digits only (also from a pasted "48 21"); given the fourth digit is typed and the nickname is empty, the focus moves to the nickname, as a phone's number keyboard has no key to go on. Enter in a field joins. An unfinished PIN says "Enter the 4 digits of the PIN.", an empty nickname (also one of invisible characters only) "Enter a nickname."; nothing is sent then. While the room is being asked the button says "Joining…" and a second tap does nothing.
- Rule: a refusal keeps what was typed, says why above the button and puts the focus on what to correct: the PIN (no such room), the nickname (taken), else the button. The word for the leader in every offered language ("Leader", "Kapelník", "Bandleader"; [languages.md](languages.md#reserved-nicknames-m310)) is accepted in Settings and refused by the room.
- Rule: a request keeps waiting, and a member stays in the room, on every screen while the app is open; the Join and the Band screen show the same state. The next Band or Join screen after a restart brings a member back by itself. A rejection, a removal or the room's end that comes while the user is elsewhere in the app is said on the Band card, once.
- Rule: given the PIN belongs to a live room, then the member sees the room name and "Waiting for the leader to let you in…" with *Cancel*. The name confirms the right room before anything else arrives.
- Rule: given the leader lets the member in, then the guest setlist arrives, replaces the previous guest setlist (*Guest setlist*) and the member's device shows "You are in" with *Play*; play mode opens at the room's current song and follows it (*Following in play mode*). "You are in" names the setlist and its number of songs: "Summer gig, 12 songs. The setlist is on this device and plays offline too."
- Rule: given the leader rejects the request, then the member sees "The leader did not let you in." and the join form again; the member's request is gone.
- Rule: given there is no live room with the PIN, or the room is locked, full or has too many waiting requests, then the member sees the matching line (see *Messages*) and stays on the form.
- Rule: a nickname already used by another person in the room (letter case, invisible characters and the width of a space ignored: two names that differ only in them look the same), or the word for the leader in any offered language ("Leader", "Kapelník", "Bandleader"), is refused: "Somebody in this room already uses this nickname. Choose another."
- Rule: a room takes at most 10 waiting requests and 12 members (*Limits*); a rejected or removed device may ask again (a new request), and the leader can lock the room. No limit counts the requests of one address: the phones of a band on the Wi-Fi of a club share one address (CEO, 2026-12-21).
- Rule: given the leader lets a device in while the room already has its 12 members, then the device sees "The room is full." and the join form again, and the leader is told the room is full.
- Rule: the device keeps the member's id and secret of the room (given by the server once, when the leader lets the member in) for the room's life; so after a lost connection or a restart of the app the member comes back without a new approval. A member's id and secret, or a leader token, that the room does not know (e.g. of an older room whose PIN a new room got) are answered as "no live room with the PIN" (CEO, 2026-12-21).
- Rule: a request to join lives only while its device is connected: the server keeps it with the device's connection, not in its storage. Given the connection of a waiting device is lost, then the app asks again by itself with the same nickname when it reconnects (the new request replaces the old one, also when the room has not noticed the lost connection yet); a request that never reached the room ends with the matching line instead.

### Live room in Settings

- Rule: the Settings screen has a section **Live room** ([settings.md](settings.md#settings-screen-m009)) with two settings of the device: **Nickname** (optional, 1–24 characters after trimming, empty by default; the text below it says "Filled in when you join a room. You can change it there.") and the **band access key** (masked, with *Remove*; given none is stored, "Needed only to start a room. Joining works without it." and **Enter key**, which opens the question *Band access key* with **Save key** in place of Continue).
- Rule: **Remove** asks first ("Remove the band access key?" — "To start a room again, you will need to enter the key again."; Cancel, Remove), as the app never shows the whole key again (CEO, 2026-12-22).
- Rule: both are settings of the device: kept across restarts and updates, not in the backup, exports or sync; *Reset data…* does not change them. Given the stored value cannot be read, it is empty.
- Rule: the nickname is saved while it is typed; the field takes no more than 24 characters; an empty field means no nickname, and Join then starts with an empty field.

### Link to join

- Rule: the link is the app's own address with the PIN, `<origin>/#/join/<PIN>` (on prod `https://playsetlist.halitestudios.dev/#/join/4821`; on a preview, the preview's address). Opening it opens the app on the Join form with the PIN filled in; the nickname as above. The link joins nothing by itself.
- Rule: a link with something other than 4 digits opens the Join form empty.
- Rule: the form opens with the focus on what is left to do: the PIN while it is not complete, then the nickname while it is empty, else **Join**.
- Rule: a link opened on a device that leads a room, or is in one or waits for one, changes nothing there: the Join screen shows what it shows without a link (*Start a room*, *Join a room*).
- Rule: the message gives the PIN first, for who has the app, and then the link, for who does not (CEO, 2026-12-22): an iPhone opens the link in Safari, whose data are separate from the app on the Home Screen, and a chat may open it in a browser of its own, so who has the app types the PIN there.

### Letting people in

- Rule: on the leader's room screen each request opens a question by itself, one at a time, in the order they came: "<nickname> wants to join", how many more wait, the checkbox **Can switch songs for everyone** (off), **Let in**, **Reject** and **Later**. A request disappears, with its question, when the asking device disconnects before an answer. (CEO, 2026-12-22)
- Rule: **Later** (also Escape and a tap outside) answers nobody: everybody who waits now is put off, and a card on the room screen says "3 people want to join" with **Answer**, which asks again. Somebody new still opens the question, a lost connection does not; opening the room's screen again asks again. The next question comes a moment (0.4 s) after an answer, so a double tap never lets in the next person unseen.
- Rule: a question about a request opens by itself **only on the leader's room screen**; the Band screen shows a line (*Band tab*). In play mode nothing opens by itself: the Room button shows how many wait, and the requests with *Let in* and *Reject* are in the room panel (*Following in play mode*; CEO, 2026-12-22). Let in from the panel, a member has no right to switch until the leader gives it there. No other screen shows anything.
- Rule: the leader's connection to a room opens when the Band screen or the room's screen first shows it and stays while the app is open, on every screen, so the band sees the leader online. While it is lost the room's screen says "Offline. Connecting again…", shows the members it knew and changes nothing (the buttons are off); requests show again once it is back.
- Rule: given the room is full when the leader lets somebody in, then the screen says "The room is full." until the leader's next action.
- Rule: each member in the room shows the nickname, online or offline, and whether they can switch songs, with **Can switch** on or off (given or taken at any time) and **Remove**, which asks first "Remove “<nickname>” from the room?" (Cancel, Remove): the member leaves the room, their device keeps the guest setlist, and they can ask to join again.
- Rule: the leader is listed to the members as "Leader" (in the language of their app), online or offline.

### Switching songs

- Rule: the room has one **current song**: a position in the snapshot (the snapshot never changes, so a position always names the same song), at first the first song. The leader and every member with the right to switch move it with play mode's Next, Previous or a swipe, or by tapping a song in the room panel of play mode, the only place with the room's song list (CEO, 2026-12-22); everybody connected gets the new current song within about a second.
- Rule: a member without the right cannot move the room; their moves move only their own view (*Following in play mode*). Given the leader takes the right while the member's move is on its way, then the server refuses the move and it stays the member's own move: the member no longer follows.
- Rule: a device that switches several times quickly shows its last song at once and never jumps back to an earlier one when the room confirms it.
- Rule: the setlist reaches a member once, right after the leader lets the member in, as the room keeps it (the snapshot, compressed). A member coming back after a lost connection or a restart keeps the copy on the device and gets the current song and the right to switch as they are now; the device asks for the setlist again only when it lost it.
- Rule: given the leader goes offline, then the room goes on: a member with the right keeps switching, the others see the leader offline, and the leader comes back with the leader token at the current song. The room never waits for the leader.

### Following in play mode

Two jobs are kept apart (CEO, 2026-12-20): switching songs (the room's control) and showing the chords of the song being played. Play mode stays play mode ([play-mode.md](play-mode.md)) with the guest setlist as its queue; the room adds a button, and everything about the room is in the panel it opens.

- Rule: the guest setlist plays at `#/play/guest/<song id>`, the leader's room at `#/play/room/<PIN>/<song id>`; the other rules of [The play queue](play-mode.md#the-play-queue) hold. The guest setlist has one remembered place, as a setlist ([Continue](play-mode.md#continue)); a new guest setlist forgets it. Given there is no guest setlist, or the song is not in it, then the Band screen shows, and the same for a room this device does not lead; closing play mode leads to the Band screen too, or back to the leader's room screen when it was opened there. The transposition of a song in a room this device leads is kept with the room on this device; the room's setlist on the server never changes.
- Rule: while a room is live, its play mode shows the **Room button**, online with a green dot, offline crossed out; for the leader the number of people who want to join takes the place of the dot. It opens the **room panel**: the room name, the state (**Leading** with the PIN and "Locked" while it is, **Can switch**, **Following**, **On your own**, "Offline. Connecting again…"), for the leader the requests to join, then the songs of the setlist under "Switch the song for everyone" (a member without the right sees only "Song of the room"), then who is in the room, online or offline, where the leader gives and takes the right to switch and locks the room, and last *End room* for the leader and *Leave room* for a member. Offline the panel shows who was in and nothing can be switched. Tapping a song switches it for everybody and closes the panel. Everything else of play mode works as for any setlist (font size, transpose, full screen, screen stays on).
- Rule: *Play* always follows: play mode opened (also after a reload) in a live room shows the room's current song as soon as the app knows it. Until then, e.g. offline after a restart, it shows the song of its address. When a room's setlist arrives while the guest setlist of an older room plays, the new one shows at the room's current song.
- Rule: given a member is **following**, when the room's current song changes, then play mode shows that song at its top — the room's move is the one exception to play mode's rule that the shown song stays until the user's own move.
- Rule: given a member without the right moves to another song on their own (Next, Previous, a swipe), then the member **stops following**: the room's moves no longer change their song, and the button **Follow** shows with the room's current song ("Follow · 5 / 12"). Only Follow (a tap, or [Enter](keyboard-and-pedal.md#live-room)) shows the room's current song and follows again (a member's own move to the same song does not).
- Rule: Follow by Enter, and the way back to play mode with keys: [keyboard-and-pedal.md](keyboard-and-pedal.md#live-room).
- Rule: for the leader and members with the right, a move in play mode is the room's move; they always follow. A member who gets the right while on their own is shown the room's current song.
- Rule: a lost connection never stops or changes play mode: the shown song stays, the Room button is crossed out, and the moves work locally (they do not stop following). Given the connection comes back (the network returns, or the page becomes visible again after the screen was off), then the app reconnects on its own and, given the member is following (or the device leads or may switch), shows the room's current song. Nothing is asked.
- Rule: a member or the leader who comes back is not sent away by a refusal that passes (too many tries of the shared address, a full room's connections, a busy service): the app stays offline and tries again. No live room with the PIN, removed, ended, or an app too old ends it.
- Rule: given the room ends while play mode is open, then play mode stays with its setlist and the moves are local. The Room button and an open panel disappear, and a line at the top says "**The room ended.** You now switch songs only for yourself.", the same for everybody; a removed member reads "**The leader removed you from the room.** …", a member whom the room does not know any more after a lost connection "**You are no longer in the room.** …" (it ended or the leader removed them meanwhile). The line stays, also when another song shows, until its × is tapped; it pushes the song down and never covers it. Said here, it is not said again on the Band card. (CEO, 2026-12-22)
- Rule: the leader can play on after the room ended until play mode is closed, though the device already forgot the room and its setlist.

### Guest setlist

- Rule: the setlist received from a room is stored on the device in its own place, outside the library: it is not in the Songs list, not on the Setlists screen, not in *Back up everything*, exports or sync.
- Rule: *Reset data…* ([settings.md](settings.md#reset-data-m009)) forgets the guest setlist and its place, leaves every room of the device (the member's and the leader's tokens and the leaders' snapshots are forgotten; the server sees the device gone); its question names the guest setlist and says it is not in the backup (CEO, 2026-12-22); and keeps the band access key and the nickname (settings of the device).
- Rule: there is one guest setlist at a time; a setlist from a new room **replaces** it (a band that meets every Friday never collects copies).
- Rule: the guest setlist plays offline in play mode, as long as it is kept: after the room ended, after a restart, without a network. It is read-only: its songs cannot be edited, transposing and the font size work as display settings of the device. Play mode has no Edit button for it; the transposition is kept with the guest setlist and never touches a library song, not even one with the same id.
- Rule: a setlist from a room is checked like an imported file before it is kept and again when it is read; a damaged one is not kept, and a damaged stored one counts as none.
- Rule: **Remove** on its card forgets the guest setlist and its place. It asks first: title "Remove “<setlist name>”?", text "The setlist from the room and its songs will be removed from this device. Your library stays as it is.", buttons Cancel (safe, focused) and Remove (danger). After Remove its card is gone.
- Rule: the leader's rooms do not touch the guest setlist: the leader plays each room's snapshot, kept with the room on the leader's device until the room ends (in play mode until it is closed).

### Save to my library

- Rule: **Save to my library** on the Band card saves the guest setlist and its songs into the library through the import of [import-export.md — Import](import-export.md#import), with its question for songs that already exist (Keep both, Replace mine, Skip). The guest setlist stays until it is removed or replaced. It saves the songs as they are on the device, a transposition made on it included.
- Rule: it shows on the card of the guest setlist *after* the room; the block of a room the device is in has only *Play* and *Leave room* (CEO, 2026-12-22). The card shows as soon as the device left the room or the room ended.
- Rule: its messages are those of the import without a word of a file (CEO, 2026-12-22): the result's title is "Saved to your library", or "Already in your library" when nothing was added or replaced; the question's summary line starts "In the setlist: …"; given saving fails, "Save to my library" — "Could not save the setlist. The device's storage is full or not available. Nothing was changed."
- Rule: saving it again follows the import too: after Keep both the same conflicts show again and Keep both adds one more copy.
- Rule: nothing goes into the library without this tap.

### Lock, end, leave

- Rule: **Lock** at the heading *In the room*, on the leader's room screen and in the room panel of play mode: nobody else can ask to join; waiting requests are rejected ("The room is locked."); members already in stay and reconnect as usual. It is a toggle: **Locked** (pressed) opens the room again. Neither asks. While the room is locked, its screen says "Locked. Nobody else can join." below the PIN and does not offer *Share link*. A request to a locked room is refused as locked before its nickname is checked, so a locked room tells nothing about who is in.
- Rule: **End room**, last on the leader's room screen and in the room panel, asks "End the room for everybody?" ("Nobody can follow any more. The setlist stays on everyone’s device."; Cancel, End room): the room ends at once for everybody; members keep the guest setlist; the PIN is free again. From the room's screen the leader comes to the Band screen; in play mode the setlist plays on. No line says to the leader what they did themselves.
- Rule: while the device is offline, Lock and End room are off: the room could not be told. Given the connection is lost before the room confirms its end, then the room shows again when the device is back, and can be ended again.
- Rule: **Leave room** on a member's card or in the room panel of play mode: asks "Leave the room “<name>”?" ("The setlist stays on this device."; Cancel, Leave); the member's device leaves the room and keeps the guest setlist; the leader sees the member gone. In play mode the setlist plays on, and no line says it. *Cancel* of a waiting request asks nothing. Given the device is offline when it leaves, the room cannot be told: it shows the member offline, and the nickname stays taken there, until the leader removes the member or the room ends.
- Rule: a member who left or was removed is no longer in the room: the device's id and secret no longer let it back, and its nickname is free, so the same person may ask to join again (a new request) unless the room is locked.
- Rule: a member removed by the leader or a room ended by the leader, by its time or by the CEO is told so on the card or, while playing, in play mode ("The room ended." / "The leader removed you from the room."); the guest setlist stays. A member removed while its device was offline learns it when the device comes back, as "No live room has this PIN" (the room keeps no list of removed members).

### Lifetime

- Rule: a room ends **24 hours after it was created**, however active it is (a fixed cap). It can end earlier by *End room*, by the CEO (admin), or when its band access key is revoked.
- Rule: a room's PIN is free again when the room ends, or at the latest when its 24 hours have passed, even if the room failed to unregister. The Lobby also checks its list every hour while any room is live and drops rooms past their time.
- Rule: when a room ends, the server deletes everything of it (the setlist, the members, the room name, the tokens); only the counts of the daily statistics stay. A room's alarm at its end does this; if the room cannot reach the Lobby then, it is deleted all the same and the Lobby drops its entry by its time.
- Rule: the leader's and members' devices forget the room's tokens when they learn that it ended (or at the latest 24 hours after it was created); the guest setlist stays.

### Messages

One line on the screen where it happened; details to the app log ([P-0007](../decisions/P-0007-error-handling-and-logging.md)).

| Situation | Line |
|---|---|
| no network | "You are offline. Connect to the internet to join or start a room." |
| no live room with the PIN | "No live room has this PIN. Check it with your leader." |
| the room is locked | "The room is locked." |
| the room is full (members or waiting requests) | "The room is full." |
| the leader rejected the request | "The leader did not let you in." |
| the leader removed the member | "The leader removed you from the room." |
| the nickname is taken | "Somebody in this room already uses this nickname. Choose another." |
| the key is missing, not valid or revoked | "Invalid key." |
| the key is past its last day | "The key has expired. Request access to extend it." |
| the key leads 3 live rooms / its daily limit | "You already lead 3 live rooms. End one first." / "This key started its rooms for today. Try again tomorrow." |
| the setlist is too big | "This setlist is too big for a live room (at most 50 songs)." |
| too many tries from this address | "Too many tries. Wait a minute and try again." |
| the service is at its limit (global caps, Cloudflare's free limits) | "Live rooms are busy right now. Try again later. Your setlists still play." |
| the app is too old for the server | "Update the app to use live rooms." (the update of [install-offline.md](install-offline.md#updates)) |
| anything else | "Live rooms are not available now. Try again later." |

### Limits

Conservative (CEO, 2026-12-20): the service is free, so it must not waste the free resources of Cloudflare. A value is loosened only when the statistics show a need (the Lobby counts refusals by limit), and only by the CEO. The values live in one place in the server's code (`worker/src/limits.js`); the app maps each error code to its line in *Messages*.

| Limit | Value |
|---|---|
| songs in a room's setlist | 50 (CEO, 2026-12-21: a gig of 3 hours is about 36–50 songs) |
| one song | the limits of the app's song format (its text at most 50,000 characters, as in the library) (CEO, 2026-12-21) |
| upload, compressed / unpacked | 128 KB / 512 KB, unpacking stops at the limit (CEO, 2026-12-21: 50 long songs with chords are about 300 KB) |
| room name / nickname | 40 / 24 characters (the nickname: CEO, 2026-12-21) |
| members in a room / waiting requests | 12 / 10 (CEO, 2026-12-21) |
| open connections (WebSockets) of a room that have not said who they are | 10; one more closes the oldest of them (CEO, 2026-12-23) |
| open connections of one person (the leader, each member) | 3; one more closes the person's oldest (CEO, 2026-12-23) |
| one WebSocket message / messages of one connection | 1 KB in UTF-8 / 20 in 10 seconds; more closes the connection (CEO, 2026-12-21) |
| live rooms per key at once / rooms created per key a day (UTC) | 3 / 10 (CEO, 2026-12-21) |
| how long a new key is valid, unless the CEO says otherwise | 3 months (CEO, 2026-12-28) |
| tries to create a room per address | 5 a minute (CEO, 2026-12-21) |
| PINs of no live room per address | 5 a minute (never more: CEO, 2026-12-20; 2026-12-21) |
| failed key checks per address | 10 an hour (CEO, 2026-12-21) |
| live rooms in total / rooms created in total a day (UTC) | 200 / 1,000 (CEO, 2026-12-21) |
| days the daily statistics are kept | 800 (CEO, 2026-12-21) |
| calls of the admin API per address | 20 a minute, counted before the admin token is checked (CEO, 2026-12-21) |
| a room's life / the Lobby's check of its list | 24 hours from creation, a fixed cap / every 60 minutes while any room is live |

- Rule: the server accepts only a valid Setlist file with exactly one setlist of 1–50 songs, all of them in the file and no other song, and no damaged record (refused, not left out: the app sends only checked records); anything else is refused, so a room cannot store other files. The room keeps the file written again from the checked records, so fields the app does not know are dropped.
- Rule: larger limits, if a band ever needs them, are a matter of a key (individually or paid), not of raising them for everyone ([inbox](../../plan/inbox.md)).
- Rule: a day of the limits is a calendar day in UTC (00:00 UTC, when Cloudflare's free limits start again): it limits how many rooms are *created* that day, never how long a room lives — a room created at 23:00 lives its 24 hours.
- Rule: the limits per address count only what one person does wrong or often: every try to create a room, a key that is not valid or revoked, a PIN of no live room. Joining a room with its right PIN and coming back are never counted, because the phones of a band on one Wi-Fi share one address. An address past a limit is refused `too-many-tries` before its key or PIN is checked, so a lucky guess cannot pass. An IPv6 address counts by its first 64 bits (one device holds all of them) (CEO, 2026-12-21).
- Rule: the counts per address live only in the server's memory, never in its tables; when the server is idle for a minute or two the counts start again from zero. A minute's limits lose nothing by that; only a very slow caller gets past the hourly limit of keys, which a key's ~59 bits of chance make harmless (CEO, 2026-12-21).
- Rule: a connection that sends a message over 1 KB, or more than 20 messages in 10 seconds, is closed (`too-big`, `too-many-tries`); the app does not come near either in normal use, but skipping more than 20 songs in 10 seconds in a room does: the device reconnects by itself and is at the room's last song ([tech debt](../../plan/tech-debt.md)); closing stops a flood before it uses up Cloudflare's free limits. What a closed connection still sends is ignored.
- Rule: connections are limited by who they are (CEO, 2026-12-23), so those that have not said who they are, or one person's many devices or tabs, never keep the leader and the members out. A person with the room open in more than 3 tabs sees them take turns: the tab closed tries again after 15 seconds, or at once when the person opens it.
- Rule: a room is refused first for its key (`key-invalid`, `key-expired`), then for the caps of the whole service (`busy`), then for the key's live rooms and its rooms of the day; so a wrong key learns nothing about the service.

### Security

- Rule: room names, nicknames and the songs of a guest setlist come from other people: the app shows them only as text, never as HTML (the escaping of `ui/html.js`, [ARCHITECTURE.md — Security](../../../ARCHITECTURE.md#security)); the guest songs are read by the same song format code as any song.
- Rule: the band access key, the leader token and a member's secret never go into an address (no query string) and are never written to a log of the app or the server; they are sent in a header or in the first message of the WebSocket. The server keeps only their hashes (SHA-256). A leader token and a member's secret are compared with their one hash in constant time; a band access key is found by its hash (the time of that lookup tells at most something about the hash of the caller's own input, never about a valid key: CEO, 2026-12-21).
- Rule: the server lets only the app's own pages connect to a room: a connection opened by a page of another origin is refused before anything is looked up or counted (CEO, 2026-12-23).
- Rule: a failed key check counts as a try of the address (see *Limits*), as the PIN tries, so keys cannot be guessed. An expired key is the right one, so it does not count as a failed check.

### Privacy

- Rule *(T-232)*: the [private notes](songs.md#private-note-t-232) of the songs never leave the leader's device: the app leaves them out of what it sends to the server, and the server drops a note it is sent all the same, so no member and no server has them. The snapshot kept on the leader's device keeps them, so the leader sees the notes in the room's play mode.
- Rule: the server receives only: the setlist and its songs (without their private notes), the room name, the nicknames, and the technical data of the requests. It keeps the room's data only while the room lives. The server's own tables store no IP address, not even as a hash; the address is counted only in the server's memory for the per-address limits (*Limits*), and Cloudflare keeps the usual data of requests in its logs for up to 7 days (as for the app itself, [terms-and-privacy.md](terms-and-privacy.md)). Cloudflare's point-in-time recovery can restore a Durable Object's storage for up to 30 days, so the page says so.
- Rule: band access keys are stored on the server only as a hash, with a label without personal data (`K-008`). The name and contact of whoever asks for a key are kept by the CEO outside the server, in a private Google Sheet in the folder `Claude/Setlist` of the CEO's Drive (the register of bands), to manage the key, and deleted on request. The register never holds the key itself.
- Rule: the daily statistics are counts only (rooms created and ended, members joined, songs switched, refusals by limit, per key label); no room name, nickname, setlist or address. They are kept 800 days (a little over two years, to compare a month with the same month a year before) and then deleted, so the Lobby's tables never grow without end (CEO, 2026-12-21).
- Rule: the counts per day (UTC) and key label (CEO, 2026-12-21): rooms created and rooms ended; members let in and songs switched; refusals by limit — the caps of the whole service (`busy`), the key's live rooms, the key's rooms of the day, a setlist too big, a full room, a connection closed for a flood of messages, the tries of an address, a key not valid, an expired key (under its own label). A room's own counts (members, songs, a full room, a flood) go to the day the room was **created**, so one day's row tells what the rooms started that day did; the room reports them when it ends. Refusals before any key is known (the tries of an address, a key not valid) count under the label `-`, written at most once a minute so a flood cannot use up Cloudflare's free writes (a flood's last minute may be lost when the server goes idle); a room writes its own refusals the same way. A room that ends without reporting (the Lobby drops it by its time) is not counted as ended, so the difference of created and ended shows rooms that failed.
- Rule: the [Terms and privacy](terms-and-privacy.md) page says this.

### Back office

For the CEO, not in the app; the operations and the data model are in the [server reference](../live-room-server.md).

- Rule: the CEO creates a key (shown once, never stored in the clear; the server gives it the next label, `K-001`, `K-002`, …, so no label holds personal data), lists keys with their use (live rooms, rooms in total, last use), revokes a key (its live rooms end), lists live rooms (PIN, room name, key label, created, ends) and closes one of them (it ends for everybody in it, as *End room*; the key stays valid), and reads the daily statistics for the last N days (1–800, 30 unless said; per day and key label) — through the admin API, guarded by one admin token.
- Rule *(T-300)*: a new key is valid for 3 months, unless the CEO says another last day or no end. The CEO can change the last day of a key at any time, also of an expired one (e.g. a year more after the test), or remove it; the key stays the same. The last day is today or later; to stop a key at once, it is revoked, and a revoked key cannot be extended. The list of keys shows the last day. Keys made before T-300 have no end until the CEO gives them one (CEO, 2026-12-28).
- Rule: the admin API is one area `/api/admin/<domain>/…` for every domain of the server: every call is limited per address first (20 a minute), then needs the admin token (`Authorization: Bearer`, the Worker's secret `ADMIN_TOKEN`, compared by hash in constant time), and only then reaches its domain; without the token every address answers the same refusal. Without the secret (or with one shorter than 32 characters) the area is closed. Every call is logged with its method, path and status, never the token or the caller's address.
- Rule: the skill `live-room-admin` revokes a key or closes a room only after the CEO confirms it in chat, and shows a new key only to the CEO (never written to a file or to the register of bands).
- Rule: the skill creates a key in three steps (CEO, 2026-12-22): it collects the band, the contact person, the contact, an optional note and how long the key is valid (3 months unless said), asking for what is missing; shows a summary; and creates the key only after the CEO confirms it.
- Rule: the same skill keeps the register of bands: one row per key with its label, band, contact person, contact, day of issue, state and a note; a new key adds a row, a revoked one changes its state, a request to delete empties the personal data and keeps the label. The register and the server share only the label (the last day of a key is only on the server); the register never blocks an operation on the server.
- Rule: a room is always created with a band access key; there is no setting that opens rooms to everyone (CEO, 2026-12-21: simplicity first — a wrong setting cannot open the server; it would be its own task if ever wanted).

## UX and visual design

The CEO chose the look of every part from clickable prototypes with 2–3 variants (2026-12-22). Exact values live in the code: `styles/room-screens.css`, `styles/play-room.css`, `styles/tokens.css`. Built from the parts of the [guidelines](../design/guidelines.md): the tab bar, cards, pills, the form fields, the *Dialog with stacked buttons*, the play mode bars. Every screen works on a 320 px phone in portrait and landscape: two buttons side by side go below each other where they do not fit, and long names wrap or end with an ellipsis, never widening the page.

The accent fill marks the button most people need next; the others are plain outline, and what removes or ends something never looks like the main button.

- **Band tab and the Live room card:** one surface card with a live-signal icon at its heading, the line what a live room is, then *Join a room* (accent, first: most of a band only joins) and *Start a room*. The tab has an icon of two people; the header has the More button at the right (T-297) and no Add button.
  - A room is a block of the card: the name, the state in small muted text with a dot, a leader's PIN at the right, then its buttons with *Play* in the accent. Who wants to join, the offline line and how a room ended are warning lines.
  - After the room the guest setlist is a second card with the same look: *Play* and *Save to my library* side by side, *Remove* a quiet text button below them.
  - Rejected: large rows with an explanation (too much room), a PIN field right on the card (the nickname needs a second step anyway), the guest setlist as a block of the first card, *Save* or *Remove* in a More menu (saving is hidden) or as equal buttons (*Remove* right beside *Play*).
- **Start a room:** the room name with its hint, the setlists as the card list with a radio button, *Create room* in the bottom action bar with the line of a failure above it inside the bar, so it is always in view.
- **The leader's room screen:** cards in this order: the PIN, large enough to read across a table, with *Share link* and *Play* (*Share link* is the accent button while nobody is in or waits, then *Play*, also while the room is locked); who wants to join, with an accent ring and *Answer*; *In the room*, a row per person with *Can switch* and × (Remove); last *End room*, danger outline. Warning lines stand above the cards.
  - A request: the *Dialog with stacked buttons*: Let in (accent), Reject, Later last.
  - Lock is a pill with a padlock at the heading *In the room*; pressed it is filled and reads "Locked", the PIN is muted and the padlock with "Locked. Nobody else can join." takes the place of *Share link*.
  - Rejected: three buttons at every request (the right to switch looks like a third answer), a small PIN in a strip, the whole room inside the Band card (tight on a phone), Lock and End room in a More menu (a leader ends a room after every gig and must not search for it), a switch "New people can join" below the PIN.
- **Join and waiting:** a screen of its own. *Join* stands right below the fields, not in the bottom action bar, which a phone's keyboard would cover. Waiting and being in are the same screen with the room name as the heading and one card; the waiting dot pulses, not with reduced motion. The card's heading gets the focus when the step changes, so a screen reader says it.
  - Rejected: a dialog over the Band screen (the keyboard leaves it little room, the wait needs a place that stays) and the form unfolded in the card (the card jumps).
- **Band access key:** one dialog for *Start a room* and for Settings. The title gets the focus, not the field, so a phone's keyboard does not cover how to get a key. The field and the main button show at once on the smallest phone; the rest may scroll. In Settings the masked key or its text stands with *Remove* or *Enter key* at the end of the row.
  - Rejected: the field always shown in the card and in Settings, a screen of its own, a hint about the key on the card.
- **Link to join:** one button, *Share link*, and the Join form as it is with the PIN filled in.
  - Rejected: a QR code (a generator of our own or a dependency; four digits are quickly said) and a second button *Copy link* with a shorter form.
- **The room in play mode:** the room's state is always visible and never covers the song, also in full screen.
  - The Room button is a stage button after Close, where a library setlist has Edit; in full screen it stands left of the Full screen toggle and the song header keeps room for both.
  - *Follow* is an accent pill above the play bar, shown only while the member is on their own and online; the song's bottom padding then grows, so the last line can scroll above it.
  - The room panel is the dialog (from the bottom on a phone); the name and × stay in reach while it scrolls. The people are as on the leader's room screen, without Remove. A tap right after an answer (0.4 s) does nothing, as with the questions (*Letting people in*).
  - The end is a warning line right under the stage top bar with ×; it stays while the song scrolls and pushes the song down.
  - Rejected: a strip that always says the state (takes from every song, and its text keeps changing), the room in the middle of the play bar (competes with the position), the end shown only by the button's dot (easy to miss).

## Notes for Design / Engineering

The code and its rules are in [ARCHITECTURE.md](../../../ARCHITECTURE.md#the-server) (the server) and its [layers of the app](../../../ARCHITECTURE.md#layers-of-the-app) (the client); the messages, tables and addresses in the [server reference](../live-room-server.md).

## Out of scope

- Accounts, lasting bands or a band's library (phase 4).
- Changing the setlist inside a live room: change it locally and start a new room.
- PDFs, images, attachments; any file other than one Setlist file.
- Chat, reactions or notes between members.
- A QR code for joining ([inbox](../../plan/inbox.md)).
- Following across several setlists, or a room longer than 24 hours.
- An admin page (later, on the same admin API, behind Cloudflare Access).
- Turnstile or Google sign-in for *create* (plans B and C of P-0016, only if abuse appears).
- Counting distinct people.

## Open questions

None.

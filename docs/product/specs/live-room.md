# Live room

- **Status:** draft

<!-- M300. Scope, the CEO's agreements of 2026-12-09 and 2026-12-20 and the prototype findings: M300.
     The decision for the server: ADR P-0016. The server's workflows, API and data model: docs/product/live-room-server.md. -->

## Purpose

A band plays one setlist together from their own phones and tablets. The leader shares a setlist through a temporary **room**; the others join with a PIN, the leader lets them in, they get the setlist on their devices, and when the leader (or a member with the right) moves to the next song, everybody's play mode follows — without accounts. The room is a convenience on top of offline play: once the setlist has arrived it plays without a network. Rooms are for bands invited by the CEO (band access keys). Scope and agreements: [M300](../../plan/milestones/M300-live-room.md); the decision for a server of ours: [ADR P-0016](../decisions/P-0016-live-room-server.md).

Based on a throwaway prototype (Worker `room-prototype`, 2026-12-20, tried on phones; findings in [M300](../../plan/milestones/M300-live-room.md#prototype-findings-gm-2026-12-20)). It answered the server's questions; the look of the app's screens is decided by a prototype in each screen's task (see *UX and visual design*).

## Behavior

### Words

- **Room** — one live session of a band: one setlist, a PIN, a name, a leader and members; it lives at most 24 hours.
- **Leader** — whoever created the room, on the device that created it.
- **Member** — whoever joined and was let in by the leader. A member with the **right to switch** can move the room to another song.
- **Band access key** — the permission to create rooms, given by the CEO to a band's leader (e.g. `K7QF-2MZD-9XPA`).
- **PIN** — 4 digits, the address of one live room: 1000–9999 (no leading zero, so a phone or a spreadsheet that reads it as a number keeps it whole), chosen at random by the server and unique among the live rooms. Not a secret: a PIN gives only a request to join, never the setlist.
- **Guest setlist** — the setlist received from a room, kept on the device outside the library.

### Band tab *(M300, planned)*

- Rule: the Songs screen and the Setlists screen get a third tab at the bottom, **Band**, after Songs and Setlists, with the address `#/band`. The tab bar rules of [setlists.md — Navigation](setlists.md#navigation-m006) hold for all three tabs (switching replaces the address; each screen keeps its scroll position while the app is open; the tab bar only on these three screens).
- Rule: the Band screen is the home of the band features; it holds cards: **Live room** and, below it, the setlist kept from the last room. No "coming soon" cards.
- Rule: the Live room card shows one of these states:
  - **nothing yet** — a line of what a live room is, and the buttons **Join a room** and **Start a room**;
  - **rooms you lead** — for each live room this device leads (at most 3): the room name, the PIN, the number of members let in, who wants to join ("Zuzka wants to join", "3 people want to join") with *Play* (play mode at the room's current song, T-224) and *Open room* (the leader's room screen, where requests are answered) *(T-222)*. *Join a room* is not shown, as a leader's device cannot join;
  - **a room you are in** (as a member, also while waiting) *(T-223)* — the room name and the state: "Waiting for the leader to let you in…" with *Cancel*; let in, "Connected" with *Play* (at the room's current song; while the app does not know it, e.g. offline, *Play* or *Continue* as for any setlist) and *Leave room*. Before the first answer of the server the state says "Connecting…" (a new request, whose room name is not known yet, reads "Joining a room", with *Cancel*), without a connection "Offline. Connecting again…" (*Play* stays), until the setlist arrives "Getting the setlist…", and given it cannot be kept, "The setlist could not be saved on this device." The setlist of the room shows here, not a second time as a guest setlist; the one of an older room stays in its card until the new one arrives. *Join a room* and *Start a room* are not shown: a device is in one room at a time and leaves it first (CEO, 2026-12-22);
  - **after a room** — the card is again as with nothing yet, so it is clear that the device is in no room; while the user has not seen it yet, a line right below the heading says how the room or the request ended (e.g. "The leader removed you from the room.") (CEO, 2026-12-22, T-223).
- Rule: **a guest setlist after the room** has a card of its own below the Live room card: the heading "Setlist from your last room", the text "The leader shared this setlist with you. It stays on this device and plays offline, until you remove it or join another room.", the setlist's name, "From the room <name>, <day and time>", *Play* and *Remove* (both outline buttons: *Join a room* is the filled one) and *Save to my library* (CEO, 2026-12-22, T-223). The day and time are when the setlist arrived, in the device's time zone, in the words of the last sync ("today at 18:04", "12 December at 18:04"). Given play mode left a place in it, *Play* reads **Continue** and opens that song, by the rules of the Setlist screen ([Continue](play-mode.md#continue)). *(T-221; Save to my library: T-226)*
- Rule: the Band tab works without a network: the card shows its state from the device. Given the device is offline and in no room as a member, then the card shows "You are offline. Connect to the internet to join or start a room." below the buttons at once, not only after a tap, and the line goes away when the connection returns; the buttons stay enabled but open no form (T-218).
- Rule: the Setlist screen's More menu gets **Start live room** (the same flow as *Start a room*, with that setlist chosen). Given no band access key is stored, it opens the key step first (*Band access key*). It shows for a setlist with songs, *(T-222)*.

### Band access key *(M300, planned)*

- Rule: *Start a room* without a stored key opens the question **Band access key** (a dialog, the same one as in Settings): the text "Starting a room needs a band access key. Joining a room does not.", a field for the key and **Continue**; below them "No key yet?" with how to get one — "Ask for a key by e-mail. It is free for bands invited to try live rooms.", "You get one key for your band.", "Enter it here once. This device keeps it." — and **Request access**; then **Cancel**. The user reads how to ask before tapping (CEO, 2026-12-22). While the device is offline it does not open (*Band tab*).
- Rule: the Live room card says nothing about the key (CEO, 2026-12-22): most of a band only joins, and *Start a room* explains it.
- Rule: the key is entered once, in any letter case, with or without the dashes and spaces; the app keeps it on the device (as a setting, not in the backup and not synced) and sends it with every *create*. Settings show the stored key masked (`K7QF-••••-••••`) with *Remove* (*Live room in Settings*).
- Rule: while the user types, the field shows capitals and the dashes by itself (with a keyboard that composes the text, once it is done). Given the text has not the form of a key (12 characters, without 0, 1, I, L and O), when the user confirms it, then the question says "Invalid key." and stays open; nothing is stored or sent. The line goes away with the next change.
- Rule: every key that cannot be used gets the same neutral line "Invalid key.", whatever the reason — a typing mistake, an unknown or a revoked key: it tells nothing about the keys and stays true when the rules change (CEO, 2026-12-22).
- Rule: given the server answers that the key is not valid or was revoked (T-222), then the question opens again with "Invalid key.", and *Continue* with another key tries to create the room again by itself; given the user cancels, the stored key is kept until the user changes or removes it.
- Rule: **Request access** opens the existing feedback mail ([settings.md — About and feedback](settings.md#about-and-feedback-m101)) with the subject "Live room — band access key" and a body asking for the band's name, the contact person and an e-mail or a phone number. Nothing is sent by the app itself.
- Rule: joining a room never needs a key.

### Start a room *(M300, planned)*

- Rule: the leader chooses a setlist with at least one song (or comes from *Start live room* of a setlist) and a **room name**: filled in with the setlist's name, editable, 1–40 characters after trimming; the field hints "Everyone who enters the PIN sees this name." The name follows the chosen setlist until the user types one; a setlist's longer name is cut to 40 characters. An empty name says "Enter a name." The setlists are listed as on the Setlists screen, the first one chosen, and the one the user comes from is first; those without songs are left out, and with none left the screen says "No setlist with songs".
- Rule: **Create room** sends only that setlist and its songs as a Setlist file with one setlist ([P-0010](../decisions/P-0010-setlist-file.md)), compressed; the songs in the setlist's order, each once. No other song, no settings, nothing else of the library. A song of the setlist that cannot be read (a damaged record) is left out, as in play mode.
- Rule: *Start a room* is a screen of its own, `#/start-room` (`#/start-room/<setlist id>` with that setlist chosen); while the room is being created the button says "Creating…" and a second tap does nothing. The room's screen `#/room/<PIN>` takes its place, so Back leads to where the user came from (the Band screen; a setlist's *Start live room* ends on the Band screen). Given this device leads no live room with that PIN, then the Band screen shows.
- Rule: given the server creates the room, then the leader's room screen shows the **PIN** large, the room name, "Ends tomorrow at 18:04" (24 hours after creation), **Share PIN** (the system share sheet, or **Copy PIN** where it is missing) with the text "Join our live room “<name>” in Setlist: PIN 4821", and the list of people (empty: "Nobody yet. Send the PIN to your band."). The link to join is added to the text with T-227 (*Link to join*).
- Rule: given the device's storage refuses the new room (e.g. it is full), then the room is kept while the app is open, so a created room can always be led.
- Rule: the room's setlist is the **snapshot** sent at *Create room*; it never changes in the room. The leader's device keeps the snapshot with the room and plays it (not the library's setlist): a later edit, reorder or delete in the library does not change the room. To play a changed setlist, the leader starts a new room.
- Rule: the leader's device keeps the **leader token** of the room for the room's life; it proves the device created the room. It lives only on that device (another device of the same person cannot lead the room), is never shown, and leaves the device only to our server.
- Rule: one key may lead **at most 3 live rooms** at once (a limit of the server); the Band card lists every room this device leads, each with its name.
- Rule *(T-225; CEO, 2026-12-22)*: a device is in **one room at a time**, as its leader or as a member: while it leads a live room, *Start a room* is not shown either and *Start live room* leads to a line that says so. It comes with *End room*, since without it the leader would wait 24 hours for the next room. The server keeps its limit of 3 live rooms per key: a key belongs to a band, and a leader who lost the device could not start again until the old room ends.
- Rule: one device is in at most one room as a member, and a device that leads a room cannot join another as a member. To join another room it leaves the first one (*Band tab*); leaving keeps the guest setlist until the new one replaces it. On a device that leads a live room the Join screen shows a line in place of the form: "This device leads a live room, so it cannot join another one."; on a device that is in a room or waits for one, the Start a room screen says "This device is in the live room “<name>”. Leave it on the Band screen first." (before the server's first answer "This device is asking to join a live room. Cancel it on the Band screen first.") and asks for no key *(T-223)*.
- Rule: given creating fails, then nothing changes on the device and a line says why (see *Messages*).

### Join a room *(M300, planned)*

- Rule: **Join a room** shows the fields **PIN** (4 digits, a number keyboard) and **Nickname** (1–24 characters after trimming; filled in with the nickname of Settings when one is set, and the user may change it for this room — the change does not change the setting) and the button **Join**.
- Rule *(T-223)*: it is a screen of its own, `#/join`; Back and Escape lead to the Band screen. The PIN field takes digits only (also from a pasted "48 21"); given the fourth digit is typed and the nickname is empty, the focus moves to the nickname, as a phone's number keyboard has no key to go on. Enter in a field joins. An unfinished PIN says "Enter the 4 digits of the PIN.", an empty nickname "Enter a nickname."; nothing is sent then. While the room is being asked the button says "Joining…" and a second tap does nothing.
- Rule *(T-223)*: a refusal keeps what was typed, says why above the button and puts the focus on what to correct: the PIN (no such room), the nickname (taken), else the button. The word "Leader" is accepted in Settings and refused by the room.
- Rule *(T-223)*: a request keeps waiting, and a member stays in the room, on every screen while the app is open; the Join and the Band screen show the same state. The next Band or Join screen after a restart brings a member back by itself. A rejection, a removal or the room's end that comes while the user is elsewhere in the app is said on the Band card, once.
- Rule: given the PIN belongs to a live room, then the member sees the room name and "Waiting for the leader to let you in…" with *Cancel*. The name confirms the right room before anything else arrives.
- Rule: given the leader lets the member in, then the guest setlist arrives, replaces the previous guest setlist (*Guest setlist*) and the member's device shows "You are in" with *Play*; play mode opens at the room's current song and follows it (*Following in play mode*). "You are in" names the setlist and its number of songs: "Summer gig, 12 songs. The setlist is on this device and plays offline too."
- Rule: given the leader rejects the request, then the member sees "The leader did not let you in." and the join form again; the member's request is gone.
- Rule: given there is no live room with the PIN, or the room is locked, full or has too many waiting requests, then the member sees the matching line (see *Messages*) and stays on the form.
- Rule: a nickname already used by another person in the room (letter case ignored), or the word "Leader", is refused: "Somebody in this room already uses this nickname. Choose another."
- Rule: a room takes at most 10 waiting requests and 12 members (*Limits*); a rejected or removed device may ask again (a new request), and the leader can lock the room. No limit counts the requests of one address: the phones of a band on the Wi-Fi of a club share one address (CEO, 2026-12-21, T-210).
- Rule: given the leader lets a device in while the room already has its 12 members, then the device sees "The room is full." and the join form again, and the leader is told the room is full (T-210).
- Rule: the device keeps the member's id and secret of the room (given by the server once, when the leader lets the member in) for the room's life; so after a lost connection or a restart of the app the member comes back without a new approval. A member's id and secret, or a leader token, that the room does not know (e.g. of an older room whose PIN a new room got) are answered as "no live room with the PIN" (T-207; CEO, 2026-12-21).
- Rule: a request to join lives only while its device is connected: the server keeps it with the device's connection, not in its storage (T-207). Given the connection of a waiting device is lost, then the app asks again by itself with the same nickname when it reconnects (the new request replaces the old one, also when the room has not noticed the lost connection yet); a request that never reached the room ends with the matching line instead (T-219).

### Live room in Settings *(M300, planned)*

- Rule: the Settings screen gets a section **Live room** ([settings.md](settings.md#settings-screen-m009)) with two settings of the device: **Nickname** (optional, 1–24 characters after trimming, empty by default; the text below it says "Filled in when you join a room. You can change it there.") and the **band access key** (masked, with *Remove*; given none is stored, "Needed only to start a room. Joining works without it." and **Enter key**, which opens the question *Band access key* with **Save key** in place of Continue).
- Rule: **Remove** asks first ("Remove the band access key?" — "To start a room again, you will need to enter the key again."; Cancel, Remove), as the app never shows the whole key again (CEO, 2026-12-22).
- Rule: both are settings of the device: kept across restarts and updates, not in the backup, exports or sync; *Reset data…* does not change them. Given the stored value cannot be read, it is empty.
- Rule: the nickname is saved while it is typed; the field takes no more than 24 characters; an empty field means no nickname, and Join then starts with an empty field.

### Link to join *(M300, planned)*

- Rule: the link is the app's own address with the PIN, `<origin>/#/join/<PIN>` (on prod `https://setlist.halitestudios.workers.dev/#/join/4821`; on a preview, the preview's address). Opening it opens the app on the Join form with the PIN filled in; the nickname as above. The link joins nothing by itself.
- Rule: a link with something other than 4 digits opens the Join form empty.

### Letting people in *(M300, planned)*

- Rule: on the leader's room screen each request opens a question by itself, one at a time, in the order they came: "<nickname> wants to join", how many more wait, the checkbox **Can switch songs for everyone** (off), **Let in**, **Reject** and **Later**. A request disappears, with its question, when the asking device disconnects before an answer. *(CEO, 2026-12-22, T-222)*
- Rule: **Later** (also Escape and a tap outside) answers nobody: everybody who waits now is put off, and a card on the room screen says "3 people want to join" with **Answer**, which asks again. Somebody new still opens the question, a lost connection does not; opening the room's screen again asks again. The next question comes a moment (0.4 s) after an answer, so a double tap never lets in the next person unseen.
- Rule: a question about a request opens by itself **only on the leader's room screen**; the Band screen shows a line (*Band tab*). In play mode nothing opens by itself: the Room button shows how many wait, and the requests with *Let in* and *Reject* are in the room panel (*Following in play mode*; CEO, 2026-12-22, T-224). Let in from the panel, a member has no right to switch until the leader gives it there. No other screen shows anything.
- Rule: the leader's connection to a room opens when the Band screen or the room's screen first shows it and stays while the app is open, on every screen, so the band sees the leader online. While it is lost the room's screen says "Offline. Connecting again…", shows the members it knew and changes nothing (the buttons are off); requests show again once it is back.
- Rule: given the room is full when the leader lets somebody in, then the screen says "The room is full." until the leader's next action.
- Rule: each member in the room shows the nickname, online or offline, and whether they can switch songs, with **Can switch** on or off (given or taken at any time) and **Remove**, which asks first "Remove “<nickname>” from the room?" (Cancel, Remove): the member leaves the room, their device keeps the guest setlist, and they can ask to join again.
- Rule: the leader is listed to the members as "Leader", online or offline.

### Switching songs *(M300, planned)*

- Rule: the room has one **current song**: a position in the snapshot (the snapshot never changes, so a position always names the same song), at first the first song. The leader and every member with the right to switch move it with play mode's Next, Previous or a swipe, or by tapping a song in the room panel of play mode, the only place with the room's song list (CEO, 2026-12-22, T-224); everybody connected gets the new current song within about a second.
- Rule: a member without the right cannot move the room; their moves move only their own view (*Following in play mode*). Given the leader takes the right while the member's move is on its way, then the server refuses the move and it stays the member's own move: the member no longer follows (T-208, T-224).
- Rule: a device that switches several times quickly shows its last song at once and never jumps back to an earlier one when the room confirms it (T-224).
- Rule: the setlist reaches a member once, right after the leader lets the member in, as the room keeps it (the snapshot, compressed). A member coming back after a lost connection or a restart keeps the copy on the device and gets the current song and the right to switch as they are now; the device asks for the setlist again only when it lost it (T-208).
- Rule: given the leader goes offline, then the room goes on: a member with the right keeps switching, the others see the leader offline, and the leader comes back with the leader token at the current song. The room never waits for the leader (prototype finding).

### Following in play mode *(M300, planned)*

Two jobs are kept apart (CEO, 2026-12-20): switching songs (the room's control) and showing the chords of the song being played. Play mode stays play mode ([play-mode.md](play-mode.md)) with the guest setlist as its queue; the room adds a button, and everything about the room is in the panel it opens (T-224).

- Rule: the guest setlist plays at `#/play/guest/<song id>`, the leader's room at `#/play/room/<PIN>/<song id>`; the other rules of [The play queue](play-mode.md#the-play-queue) hold. The guest setlist has one remembered place, as a setlist ([Continue](play-mode.md#continue)); a new guest setlist forgets it. Given there is no guest setlist, or the song is not in it, then the Band screen shows, and the same for a room this device does not lead; closing play mode leads to the Band screen too (T-221), or back to the leader's room screen when it was opened there (T-224). The transposition of a song in a room this device leads is kept with the room on this device; the room's setlist on the server never changes.
- Rule *(T-224)*: while a room is live, its play mode shows the **Room button**, online with a green dot, offline crossed out; for the leader the number of people who want to join takes the place of the dot. It opens the **room panel**: the room name, the state (**Leading** with the PIN, **Can switch**, **Following**, **On your own**, "Offline. Connecting again…"), for the leader the requests to join, then the songs of the setlist under "Switch the song for everyone" (a member without the right sees only "Song of the room"), then who is in the room, online or offline, where the leader gives and takes the right to switch, and for a member *Leave room*. Offline the panel shows who was in and nothing can be switched. Tapping a song switches it for everybody and closes the panel. Everything else of play mode works as for any setlist (font size, transpose, full screen, screen stays on).
- Rule: *Play* always follows: play mode opened (also after a reload) in a live room shows the room's current song as soon as the app knows it. Until then, e.g. offline after a restart, it shows the song of its address. When a room's setlist arrives while the guest setlist of an older room plays, the new one shows at the room's current song.
- Rule: given a member is **following**, when the room's current song changes, then play mode shows that song at its top — the room's move is the one exception to play mode's rule that the shown song stays until the user's own move.
- Rule: given a member without the right moves to another song on their own (Next, Previous, a swipe), then the member **stops following**: the room's moves no longer change their song, and the button **Follow** shows with the room's current song ("Follow · 5 / 12"). Only a tap on Follow shows the room's current song and follows again (a member's own move to the same song does not).
- Rule: for the leader and members with the right, a move in play mode is the room's move; they always follow. A member who gets the right while on their own is shown the room's current song.
- Rule: a lost connection never stops or changes play mode: the shown song stays, the Room button is crossed out, and the moves work locally (they do not stop following). Given the connection comes back (the network returns, or the page becomes visible again after the screen was off), then the app reconnects on its own and, given the member is following (or the device leads or may switch), shows the room's current song. Nothing is asked.
- Rule: a member or the leader who comes back is not sent away by a refusal that passes (too many tries of the shared address, a full room's connections, a busy service): the app stays offline and tries again. No live room with the PIN, removed, ended, or an app too old ends it (T-219).
- Rule: given the room ends while play mode is open, then play mode stays with its setlist and the moves are local. The Room button and an open panel disappear, and a line at the top says "**The room ended.** You now switch songs only for yourself.", the same for everybody; a removed member reads "**The leader removed you from the room.** …", a member whom the room does not know any more after a lost connection "**You are no longer in the room.** …" (it ended or the leader removed them meanwhile). The line stays, also when another song shows, until its × is tapped; it pushes the song down and never covers it. Said here, it is not said again on the Band card. *(CEO, 2026-12-22, T-224)*
- Rule *(T-224)*: the leader can play on after the room ended until play mode is closed, though the device already forgot the room and its setlist.

### Guest setlist *(M300, planned)*

- Rule: the setlist received from a room is stored on the device in its own place, outside the library: it is not in the Songs list, not on the Setlists screen, not in *Back up everything*, exports or sync.
- Rule: *Reset data…* ([settings.md](settings.md#reset-data-m009)) forgets the guest setlist and its place, leaves every room of the device (the member's and the leader's tokens and the leaders' snapshots are forgotten; the server sees the device gone); its question names the guest setlist and says it is not in the backup (CEO, 2026-12-22, T-223); and keeps the band access key and the nickname (settings of the device).
- Rule: there is one guest setlist at a time; a setlist from a new room **replaces** it (a band that meets every Friday never collects copies).
- Rule: the guest setlist plays offline in play mode, as long as it is kept: after the room ended, after a restart, without a network. It is read-only: its songs cannot be edited, transposing and the font size work as display settings of the device. Play mode has no Edit button for it; the transposition is kept with the guest setlist and never touches a library song, not even one with the same id (T-221).
- Rule: a setlist from a room is checked like an imported file before it is kept and again when it is read; a damaged one is not kept, and a damaged stored one counts as none (T-221).
- Rule: **Remove** on its card forgets the guest setlist and its place. It asks first: title "Remove “<setlist name>”?", text "The setlist from the room and its songs will be removed from this device. Your library stays as it is.", buttons Cancel (safe, focused) and Remove (danger). After Remove its card is gone (T-221).
- Rule: the leader's rooms do not touch the guest setlist: the leader plays each room's snapshot, kept with the room on the leader's device until the room ends (in play mode until it is closed, T-224).

### Save to my library *(M300, planned)*

- Rule: **Save to my library** on the Band card saves the guest setlist and its songs into the library through the import of [import-export.md — Import](import-export.md#import), with its question for songs that already exist (Keep both, Replace mine, Skip). The guest setlist stays until it is removed or replaced.
- Rule: nothing goes into the library without this tap.

### Lock, end, leave *(M300, planned)*

- Rule: **Lock room** on the leader's room screen: nobody else can ask to join; waiting requests are rejected ("The room is locked."); members already in stay and reconnect as usual. **Unlock** opens it again. A request to a locked room is refused as locked before its nickname is checked, so a locked room tells nothing about who is in (T-209).
- Rule: **End room** (with a question "End the room for everybody?"): the room ends at once for everybody; members keep the guest setlist; the PIN is free again.
- Rule: **Leave room** on a member's card *(T-223)* or in the room panel of play mode *(T-224)*: asks "Leave the room “<name>”?" ("The setlist stays on this device."; Cancel, Leave); the member's device leaves the room and keeps the guest setlist; the leader sees the member gone. In play mode the setlist plays on, and no line says it. *Cancel* of a waiting request asks nothing. Given the device is offline when it leaves, the room cannot be told: it shows the member offline, and the nickname stays taken there, until the leader removes the member or the room ends.
- Rule: a member who left or was removed is no longer in the room: the device's id and secret no longer let it back, and its nickname is free, so the same person may ask to join again (a new request) unless the room is locked (T-209).
- Rule: a member removed by the leader or a room ended by the leader, by its time or by the CEO is told so on the card or, while playing, in play mode ("The room ended." / "The leader removed you from the room."); the guest setlist stays. A member removed while its device was offline learns it when the device comes back, as "No live room has this PIN" (the room keeps no list of removed members; T-209).

### Lifetime *(M300, planned)*

- Rule: a room ends **24 hours after it was created**, however active it is (a fixed cap). It can end earlier by *End room*, by the CEO (admin), or when its band access key is revoked.
- Rule: a room's PIN is free again when the room ends, or at the latest when its 24 hours have passed, even if the room failed to unregister. The Lobby also checks its list every hour while any room is live and drops rooms past their time (T-206).
- Rule: when a room ends, the server deletes everything of it (the setlist, the members, the room name, the tokens); only the counts of the daily statistics stay. A room's alarm at its end does this (T-206); if the room cannot reach the Lobby then, it is deleted all the same and the Lobby drops its entry by its time.
- Rule: the leader's and members' devices forget the room's tokens when they learn that it ended (or at the latest 24 hours after it was created); the guest setlist stays.

### Messages *(M300, planned)*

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
| the key leads 3 live rooms / its daily limit | "You already lead 3 live rooms. End one first." / "This key started its rooms for today. Try again tomorrow." |
| the setlist is too big | "This setlist is too big for a live room (at most 50 songs)." |
| too many tries from this address | "Too many tries. Wait a minute and try again." |
| the service is at its limit (global caps, Cloudflare's free limits) | "Live rooms are busy right now. Try again later. Your setlists still play." |
| the app is too old for the server | "Update the app to use live rooms." (the update of [install-offline.md](install-offline.md#updates)) |
| anything else | "Live rooms are not available now. Try again later." |

### Limits *(M300, planned)*

Conservative (CEO, 2026-12-20): the service is free, so it must not waste the free resources of Cloudflare. The values below are **starting proposals**: each is confirmed with the CEO in the task that implements it (the task's PR updates this table), and loosened later only when the statistics show a need (the Lobby counts refusals by limit). The values live in one place in the server's code (`worker/src/limits.js`, T-202), which also holds the table of error codes and their HTTP statuses; every error answer is `{ "error": { "code": … } }` and the app maps the code to its line in *Messages*.

| Limit | Value |
|---|---|
| songs in a room's setlist | 50 (confirmed, CEO 2026-12-21: a gig of 3 hours is about 36–50 songs) |
| one song | the limits of the app's song format (its text at most 50,000 characters, as in the library) (CEO, 2026-12-21) |
| upload, compressed / unpacked | 128 KB / 512 KB, unpacking stops at the limit (confirmed, CEO 2026-12-21: 50 long songs with chords are about 300 KB) |
| room name / nickname | 40 / 24 characters (the nickname confirmed, CEO 2026-12-21, T-207) |
| members in a room / waiting requests | 12 / 10 (confirmed, CEO 2026-12-21) |
| open connections (WebSockets) of a room | 40 (CEO, 2026-12-21: connections that never say who they are cannot pile up) |
| one WebSocket message / messages of one connection | 1 KB in UTF-8 / 20 in 10 seconds; more closes the connection (confirmed, CEO 2026-12-21) |
| live rooms per key at once / rooms created per key a day (UTC) | 3 / 10 (confirmed, CEO 2026-12-21) |
| tries to create a room per address | 5 a minute (confirmed, CEO 2026-12-21) |
| PINs of no live room per address | 5 a minute (at most, CEO 2026-12-20; confirmed 2026-12-21) |
| failed key checks per address | 10 an hour (confirmed, CEO 2026-12-21) |
| live rooms in total / rooms created in total a day (UTC) | 200 / 1,000 (confirmed, CEO 2026-12-21) |
| days the daily statistics are kept | 800 (CEO, 2026-12-21) |
| calls of the admin API per address | 20 a minute, counted before the admin token is checked (CEO, 2026-12-21, T-212) |
| a room's life / the Lobby's check of its list | 24 hours from creation, a fixed cap / every 60 minutes while any room is live (T-206) |

- Rule: the server accepts only a valid Setlist file with exactly one setlist of 1–50 songs, all of them in the file and no other song, and no damaged record (refused, not left out: the app sends only checked records); anything else is refused, so a room cannot store other files. The room keeps the file written again from the checked records, so fields the app does not know are dropped (T-205).
- Rule: larger limits, if a band ever needs them, are a matter of a key (individually or paid), not of raising them for everyone ([inbox](../../plan/inbox.md)).
- Rule: a day of the limits is a calendar day in UTC (00:00 UTC, when Cloudflare's free limits start again): it limits how many rooms are *created* that day, never how long a room lives — a room created at 23:00 lives its 24 hours.
- Rule: the limits per address count only what one person does wrong or often: every try to create a room, a key that is not valid or revoked, a PIN of no live room. Joining a room with its right PIN and coming back are never counted, because the phones of a band on one Wi-Fi share one address. An address past a limit is refused `too-many-tries` before its key or PIN is checked, so a lucky guess cannot pass. An IPv6 address counts by its first 64 bits (one device holds all of them) (CEO, 2026-12-21, T-210).
- Rule: the counts per address live only in the server's memory, never in its tables; when the server is idle for a minute or two the counts start again from zero. A minute's limits lose nothing by that; only a very slow caller gets past the hourly limit of keys, which a key's ~59 bits of chance make harmless (CEO, 2026-12-21, T-210).
- Rule: a connection that sends a message over 1 KB, or more than 20 messages in 10 seconds, is closed (`too-big`, `too-many-tries`); the app does not come near either in normal use, but skipping more than 20 songs in 10 seconds in a room does: the device reconnects by itself and is at the room's last song (T-224, [tech debt](../../plan/tech-debt.md)); closing stops a flood before it uses up Cloudflare's free limits. A room with 40 open connections refuses one more as full (T-210).
- Rule: a room is refused first for its key (`key-invalid`), then for the caps of the whole service (`busy`), then for the key's live rooms and its rooms of the day; so a wrong key learns nothing about the service.

### Security *(M300, planned)*

- Rule: room names, nicknames and the songs of a guest setlist come from other people: the app shows them only as text, never as HTML (the escaping of `ui/html.js`, [ARCHITECTURE.md — Security](../../../ARCHITECTURE.md#security)); the guest songs are read by the same song format code as any song.
- Rule: the band access key, the leader token and a member's secret never go into an address (no query string) and are never written to a log of the app or the server; they are sent in a header or in the first message of the WebSocket. The server keeps only their hashes (SHA-256). A leader token and a member's secret are compared with their one hash in constant time; a band access key is found by its hash (the time of that lookup tells at most something about the hash of the caller's own input, never about a valid key: CEO, 2026-12-21).
- Rule: a failed key check counts as a try of the address (see *Limits*), as the PIN tries, so keys cannot be guessed.

### Privacy *(M300, planned)*

- Rule: the server receives only: the setlist and its songs, the room name, the nicknames, and the technical data of the requests. It keeps the room's data only while the room lives. The server's own tables store no IP address, not even as a hash; the address is counted only in the server's memory for the per-address limits (*Limits*), and Cloudflare keeps the usual data of requests in its logs for up to 7 days (as for the app itself, [terms-and-privacy.md](terms-and-privacy.md)). Cloudflare's point-in-time recovery can restore a Durable Object's storage for up to 30 days, so the page says so (T-222).
- Rule: band access keys are stored on the server only as a hash, with a label without personal data (`K-008`). The name and contact of whoever asks for a key are kept by the CEO outside the server, in a private Google Sheet in the folder `Claude/Setlist` of the CEO's Drive (the register of bands, T-217), to manage the key, and deleted on request. The register never holds the key itself.
- Rule: the daily statistics are counts only (rooms created and ended, members joined, songs switched, refusals by limit, per key label); no room name, nickname, setlist or address. They are kept 800 days (a little over two years, to compare a month with the same month a year before) and then deleted, so the Lobby's tables never grow without end (CEO, 2026-12-21).
- Rule: the counts per day (UTC) and key label (T-211; CEO, 2026-12-21): rooms created and rooms ended; members let in and songs switched; refusals by limit — the caps of the whole service (`busy`), the key's live rooms, the key's rooms of the day, a setlist too big, a full room, a connection closed for a flood of messages, the tries of an address, a key not valid. A room's own counts (members, songs, a full room, a flood) go to the day the room was **created**, so one day's row tells what the rooms started that day did; the room reports them when it ends. Refusals before any key is known (the tries of an address, a key not valid) count under the label `-`, written at most once a minute so a flood cannot use up Cloudflare's free writes (a flood's last minute may be lost when the server goes idle). A room that ends without reporting (the Lobby drops it by its time) is not counted as ended, so the difference of created and ended shows rooms that failed.
- Rule: the [Terms and privacy](terms-and-privacy.md) page says this in the same pull request that first sends a setlist to the server (T-222).

### Back office *(M300, planned)*

For the CEO, not in the app; the operations and the data model are in the [server reference](../live-room-server.md).

- Rule: the CEO creates a key (shown once, never stored in the clear; the server gives it the next label, `K-001`, `K-002`, …, so no label holds personal data), lists keys with their use (live rooms, rooms in total, last use), revokes a key (its live rooms end), lists live rooms (PIN, room name, key label, created, ends) and closes one of them (it ends for everybody in it, as *End room*; the key stays valid), and reads the daily statistics for the last N days (1–800, 30 unless said; per day and key label) — through the admin API, guarded by one admin token.
- Rule: the admin API is one area `/api/admin/<domain>/…` for every domain of the server (T-212): every call is limited per address first (20 a minute), then needs the admin token (`Authorization: Bearer`, the Worker's secret `ADMIN_TOKEN`, compared by hash in constant time), and only then reaches its domain; without the token every address answers the same refusal. Without the secret (or with one shorter than 32 characters) the area is closed. Every call is logged with its method, path and status, never the token or the caller's address.
- Rule: the skill `live-room-admin` revokes a key or closes a room only after the CEO confirms it in chat, and shows a new key only to the CEO (never written to a file or to the register of bands).
- Rule: the skill creates a key in three steps (CEO, 2026-12-22): it collects the band, the contact person, the contact and an optional note, asking for what is missing; shows a summary; and creates the key only after the CEO confirms it.
- Rule: the same skill keeps the register of bands (T-217): one row per key with its label, band, contact person, contact, day of issue, state and a note; a new key adds a row, a revoked one changes its state, a request to delete empties the personal data and keeps the label. The register and the server share only the label; the register never blocks an operation on the server.
- Rule: a room is always created with a band access key; there is no setting that opens rooms to everyone (CEO, 2026-12-21: simplicity first — a wrong setting cannot open the server; it would be its own task if ever wanted).

## UX and visual design

Built from existing components: the tab bar, cards and pills, the dialog, the form fields, the play mode bars ([guidelines](../design/guidelines.md)). The UI is the key part of the live room (CEO, 2026-12-20): **every** extension or change of the UI in M300 — a new screen, card, bar, section, button or menu item — is decided by a clickable prototype with 2–3 variants **in its task** (`new-feature`, step 3), never written from this spec alone:

- **Band tab and the Live room card** (T-218, chosen by the CEO, 2026-12-22): one surface card, `--space-2` below the top bar: `--radius-card`, padding `--space-4` `--row-inset`.
  - Heading "Live room" (`heading` step) with a 22 px live-signal icon in `--color-chord`; `--space-2` below it the line "Play one setlist together. When the leader changes the song, everyone follows." in `--color-muted`; `--space-4` below it the pills **Join a room** (accent) and **Start a room** (plain outline), `--space-2` apart: they fill the card's width, side by side where both fit, below each other on a 320 px phone. Join is first and filled, as most of a band only joins.
  - The offline line: `--space-3` below the buttons, `small` in `--color-warn` on `--color-warn-tint`, `--radius-chip`, padding `--space-2` `--space-3`.
  - The tab: third, after Setlists, with an icon of two people (24 px, 2 px stroke). The Band screen's header has no Add and no More button.
  - The other states, as tried in the prototype, for the tasks that build them: a room is a block of the card above the buttons, a `--color-line` line between blocks: the name (`row` step, one line with an ellipsis), the state below it in small muted text with a dot, a leader's PIN at the right on `--color-tint`, then its buttons with *Play* in the accent. After the room, *Play* comes first, then *Save to my library* and *Remove*.
  - After the room (T-223, chosen by the CEO, 2026-12-22, over a block below a line in the same card): a second card, `--space-2` below the first and with its look: the heading (`heading` step, no icon), the text in `--color-muted`, the setlist's name (`row` step), "From the room…" in `small` muted, which wraps, and *Play* (with the play icon) and *Remove*, both plain outline, laid out as Join and Start.
  - Rejected: two large rows with an icon and an explanation (take the most room; only their always visible offline line was adopted) and a PIN field right on the card (the nickname needs a second step anyway, and nothing says what a live room is).
- **Start a room and the leader's room screen** (T-222, chosen by the CEO, 2026-12-22: variant B with the large PIN of variant A).
  - Start a room: the screen top bar with Back; the room name (label, field, its hint in `small` muted); the setlists as the card list of checkbox rows with a radio button, the chosen row on `--color-tint`; the bottom action bar with **Create room** (accent, full width) and above it, inside the bar, the line why no room was created (the warning line), so it is always in view.
  - The room: the name as the heading, "Ends tomorrow at 18:04" muted below it; cards `--space-2` apart (`--radius-card`, padding `--space-4` `--row-inset`): the PIN — the label "PIN" in `small` muted, the digits centred, mono 700, 60 px, 0.08 em apart, in `--color-chord` — and at the full width *Share PIN* and below it *Play* (T-224), the first one accent while nobody is in or waits, then the other, the rest plain outline; who wants to join, with a 2 px accent ring and *Answer* (accent); the lines of a lost connection, a refusal or the room's end as warning lines above the cards; "In the room" with rows at least 60 px high: the name (`row` step, one line with an ellipsis), below it an 8 px dot (`--color-online`, muted when offline) and Online or Offline, the small pill **Can switch** (pressed: accent) and × (Remove).
  - A request: the *Dialog with stacked buttons*: Let in (accent), Reject (plain outline), Later last.
  - On the Band card: the name and the number of members with the dot, the PIN at the right (mono 700 on `--color-tint`), the warning line with who wants to join, *Play* (accent) and *Open room* (plain outline; T-224). Below a line, *Start a room* (plain outline).
  - Rejected: three buttons at every request on the screen (long with several requests, and the right to switch looks like a third answer), a small PIN in a strip (hard to read across a table), the whole room inside the Band card (tight on a 320 px phone, and the card grows with every room).
- **Join and waiting** (T-223, chosen by the CEO, 2026-12-22: variant A of three).
  - The form: a screen of its own with Back; the heading "Join a room"; **PIN** (label, field in mono 700, 24 px, 0.2 em apart, number keyboard, placeholder `0000` in `--color-line`, its hint "The leader of the room tells you the PIN."), `--space-4` below it **Nickname** (its hint "The band sees this name."); below the fields the warning line and **Join** (accent, full width). Join stands right below the fields, not in the bottom action bar, which a phone's keyboard would cover.
  - Waiting and in: the same screen with the room name as the heading and one card (as on the leader's room screen): "Waiting for the leader to let you in…" with the dot, which pulses (not with reduced motion), "You asked to join as Zuzka." and *Cancel* (plain outline, full width); then "You are in" with the setlist and *Play* (accent, full width). The card's heading gets the focus when the step changes, so a screen reader says it.
  - On the Band card: the block of a room (T-222) with *Play* (accent) and *Leave room* (plain outline). It is alone in the card. How a room or a request ended is a warning line `--space-3` below the card's heading.
  - Rejected: a dialog over the Band screen (a phone's keyboard leaves it little room, and the wait needs a place that stays) and the form unfolded in the card (the card jumps, and the wait reads as one more block among the others).
- **Band access key and Live room in Settings** (T-220, chosen by the CEO, 2026-12-22, from four variants): one dialog for *Start a room* and for Settings.
  - The question: the *Dialog with stacked buttons* of the [guidelines](../design/guidelines.md#dialog-with-stacked-buttons). The title gets the focus, not the field, so a phone's keyboard does not cover how to get a key. The text in `--color-muted`; `--space-4` below it the field in mono with the placeholder `XXXX-XXXX-XXXX`, its error below it; `--space-4` below it the accent pill (Continue, Save key) at the full width; then after a `--color-line` line "No key yet?" (`row` step), the three numbered steps in `--color-muted` and *Request access* (plain outline, full width); Cancel last. On a 320 × 568 px phone the dialog scrolls; the field and Continue show at once.
  - The section in Settings, after Sync: the nickname (label, field, text below it), then after a line the name *Band access key* (`row` step) with the masked key in mono or the text in `small` muted, and the plain outline button (Remove, Enter key) at the end of the row, below the text where both do not fit.
  - Rejected: the field unfolded in the Live room card and always shown in Settings (much room for something most of a band never needs), a screen of its own (the user leaves the place for one field; its explanation how to get a key was adopted), a hint about the key on the card.
- **Lock, end** (T-225; Lock and End: a More menu on the leader's room screen is the place left for them): the questions and the lines on the card and in play mode.
- **Save to my library and Remove** (T-226): their place on the card.
- **Link to join** (T-227): the Join form opened by a link.
- **The room in play mode** (T-224, chosen by the CEO, 2026-12-22: variant C2).
  - The Room button: a stage button (two people, 24 px, 2 px stroke) after Close, where a library setlist has Edit. A 10 px dot in `--color-online` at the icon's top right with a 2 px ring of the button's surface; the number of requests as a 22 px pill in the accent fill in its place; offline a line across the icon and no dot. In full screen it stands left of the Full screen toggle, `--space-2` apart, and the song header keeps room for both.
  - Follow: an accent pill, 48 px high, centered `--space-3` above the play bar; in full screen above the position. It shows only while the member is on their own and online; the song's bottom padding then grows, so the last line can scroll above it.
  - The room panel: the dialog (from the bottom on a phone) with the name and × that stay in reach while it scrolls; the state in `small` muted with the online dot; a request in a card with a 2 px accent ring, *Reject* (plain outline) and *Let in* (accent) side by side; the songs as rows at least 48 px high with their number, the current one on `--color-tint` in `--color-chord` with "now"; the people as on the leader's room screen, without Remove; *Leave room* (plain outline, full width) last. A tap within 0.4 s after an answer does nothing, as with the questions (*Letting people in*).
  - The end: a line in `--color-warn` on `--color-warn-tint` right under the stage top bar, across the column, with × (44 px); it stays there while the song scrolls. In full screen it is a rounded card (`--radius-card`) left of the Full screen toggle, and the song header follows below it.
  - Rejected: a strip under the stage top bar that always says the state (A: 44 px of every song, and text that keeps changing), the room in the middle of the play bar (B: the position and the room compete for one small place), and the end shown only by the button's dot (C: easy to miss).

The chosen variant and its exact values go into this section in the task's PR. Self-check of every variant: the rules above hold on a 320 px phone in portrait and landscape, and play mode in full screen keeps the room's state visible without covering the song.

## Notes for Design / Engineering

- **The server:** folder `worker/` (a new part, its own row in *Parts and tests* of `ARCHITECTURE.md`), plain JavaScript modules of the Worker `setlist`; static files keep priority, the code runs only on `/api/…` ([P-0016](../decisions/P-0016-live-room-server.md)). Modules, one job each: `worker/src/index.js` (the entry: it exports only the handler and the Durable Object classes, as the runtime requires), `router.js` (the router of `/api/`, the protocol version, the JSON answers; T-200), `limits.js` (all limits and the one format of errors, T-202), `answers.js` (the JSON answers), `create-room.js` (*Create room*, T-205), `join-room.js` (the room's WebSocket `GET /api/room/socket?v=&pin=`, T-207), `messages.js` (the WebSocket messages and the nickname's rules, T-207), `room-file.js` (the upload's rules, with the app's import code), `token.js` (the leader token and later a member's secret: random, kept as SHA-256), `lobby.js` (Durable Object `Lobby`: PINs, keys, per-key and global counts, the tries of each address, statistics, hourly check), `address.js` and `address-tries.js` (the caller's address and its tries in memory, T-210), `room.js` (Durable Object `Room`: the setlist, members, current song, WebSockets with hibernation, the 24-hour alarm), `upload.js` (reading a body up to a limit, unpacking gzip up to a limit), `admin.js` (the admin area `/api/admin/<domain>/…`: its rate limit, one token check and its log line, T-212), `storage.js` only where a second store is ever added.
- **One check of the Setlist file:** the server checks the upload with the app's own pure `domain` code of the import (`readLibraryData` of `app/src/domain/library-file.js`, the part of `readLibraryFile` after parsing; the upload is `{ "name", "file" }`) — an allowed import across parts (`worker/` may import `domain`, P-0004) — plus the room's limits; no second copy of the format.
- **The app:** the folder `data/room/` (T-219): `room-client.js` (the HTTPS call *Create room*), `room-connection.js` (the WebSocket: reconnect after 1, 2, 4, 8 and then every 15 s, a heartbeat `{"type":"ping"}` every 20 s answered without waking the object and lost after 10 s without an answer; on `visibilitychange`, `online` and `offline` it reconnects at once or checks the open socket, lost after 5 s), `room-packing.js` (the setlist packed with `CompressionStream`, unpacked and checked as an imported file), `room-error.js` (the error codes) and `domain/room-protocol.js` (the protocol shared with the server, the check of every message), `data/guest-setlist-repository.js` (the guest setlist; a new store and a new **dbVersion 5**, T-221), the band access key and the nickname as settings (`settings-repository.js`; their rules in `domain/band-key.js` and `domain/nickname.js`, shared with the server; asking for the key: `ui/band-key-flow.js`, which the Start a room screen calls again after a `key-invalid`; T-220), the rooms this device leads (T-222: `data/led-rooms-repository.js`, the store `rooms` of **dbVersion 6** with the token and the snapshot; `data/room/led-room-connections.js`, one connection per room for all screens), the room this device is in (T-223: `data/member-room-repository.js`, one small record in `localStorage`, `setlist.memberRoom`, with the member's id and secret, so no new dbVersion; `data/room/member-room-connection.js`, one connection for all screens), `domain/room-song.js` (the current song while switches are on their way, T-224), `ui/screens/band-screen.js`, the leader's and the join screens, and the room in play mode (T-224: `ui/play-rooms.js`, the leader's and the member's connection seen the same way; `ui/play-room.js`, following and the actions; `ui/components/play-room.js`, the look). Play mode gets two new queues with their own addresses: `#/play/guest/<song id>` and `#/play/room/<PIN>/<song id>` (*Following in play mode*).
- **Hibernation:** everything a room needs lives in its SQLite storage or in a socket's attachment, never only in memory; the constructor runs on every wake and stays cheap. A closing socket is still listed by `getWebSockets()` in its close handler: presence leaves it out.
- **CSP:** none needed — same origin, `connect-src 'self'` covers `https:` and `wss:` of the same host.
- **The protocol version** goes with every call (`x-protocol` header, `v` in the WebSocket address); the server answers a too old app with the code `update` (426), an app newer than the server with `unavailable` (400). `GET /api/room/health` answers without it (T-200).
- **Logs:** Workers Logs records the request headers of every call of the code and redacts only the values of headers whose name holds `token`, `key`, `secret` or `auth`: a header that carries the band access key, a leader token or a member's secret is named with one of these words (e.g. `x-band-key`, `x-leader-token`).
- **Messages, tables and addresses** in detail: the [server reference](../live-room-server.md), kept true by every server task.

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

None. Decided by the CEO (2026-12-20; question 5 on 2026-12-21), all as recommended:

1. The leader goes offline: the room goes on; a member with the right keeps switching (*Switching songs*).
2. *Start live room* from the Band card and from the Setlist screen's More menu (*Band tab*).
3. The Band tab without a network shows the card's state from the device; the forms say they need the internet (*Band tab*).
4. Saving a guest setlist uses the import's own question, Keep both recommended; no special default (*Save to my library*).
5. How the server is tested: Miniflare under `node --test`, the Worker and its Durable Objects in Cloudflare's own runtime (CEO, 2026-12-21, T-201; amendment of P-0016).
6. A nickname used twice in a room is refused, letter case ignored (*Join a room*).

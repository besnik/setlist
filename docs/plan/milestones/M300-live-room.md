# M300 — Live room

- **Status:** not started — only the outline is written (CEO, 2026-12-09). **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)): it is built when real demand for band features shows there. It needs [M213](M213-terms-and-privacy.md) first (the page *Terms and privacy*) and, like [M104](M104-sync.md), the app's hosting on Cloudflare ([M103](M103-deploy-and-environments.md)) — but no separate domain and no Google sign-in. The analysis, the ADR, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** needed, decided by the CEO. A server of ours is an exception to two rules of [ADR P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device), and the Content-Security-Policy needs a `wss:` address.

## Goal

A band shares a setlist and plays it together: one musician creates a temporary room, the others join with a code, they get the setlist, and when the leader moves to the next song, the others follow — without accounts.

## Outline

Agreed in chat (CEO, 2026-12-09; demand seen on a forum):

- **A temporary room, no accounts.** The musician picks a setlist and creates a room. The server gives it an unguessable code (and a QR code). The code goes to the band, for example on WhatsApp. The others enter the code in the app (or open the link) and receive the setlist.
- **What goes to the server:** only the setlist as our JSON (the Setlist file format, [ADR P-0010](../../product/decisions/P-0010-setlist-file.md)), compressed on the way, with a size limit (about 1 MB); after that only small messages such as "now playing song 4". No PDFs, no images.
- **Follow the leader:** the leader's tap on the next song moves the followers. A follower can detach and move on their own. Who may switch is a setting of the room (only the creator, or anyone). The creator keeps a secret token on their device.
- **The received setlist is a guest setlist** (CEO, 2026-12-09), not an import into the library:
  - It is stored on the device in its own place, outside the library, so it plays offline during the gig; it is not in the song list and not in the backup of [M008](M008-import-export.md).
  - A new room **replaces** the guest setlist, so a band that meets every Friday with the same setlist never gets a conflict and never collects copies ("(2)", "(3)") — which an import would do (the same id with other content is a conflict, *Keep both* adds a copy each time).
  - *Save to my library* is explicit and optional. Only then the import of M008 runs, with its conflict question. For a setlist that came from a room, the default choice should be *Replace mine* (not *Keep both*) so a saved copy follows the leader's changes without piling up copies; whether this is needed in the first version is a question for the analysis.
  - *Leave room* removes the guest setlist (or keeps it until the next room — a detail for the analysis).
- **A Band tab (CEO, 2026-12-13):** a third tab at the bottom, *Band*, next to Songs and Setlists, as the home of the band features. It shows them as cards (an icon, a title and a short description); at first only one card, *Live room*. Why a tab and not only a menu item: a follower who joins with a code has no setlist to start from, so *Join room* needs a place of its own, and the guest setlist (it is not in the song list or the library) needs a home too. The *Live room* card is not only a link: it shows the state — the active room or the last guest setlist, with *Play*, *Leave room* and *Save to my library* — so one card does not look empty. No "coming soon" cards. Later band features (e.g. a lasting band in phase 4) add cards, not new navigation. The tab bar rule of the [setlists spec](../../product/specs/setlists.md#navigation-m006) (two tabs) changes to three in this milestone's spec.
- **Lock the room (possible task):** the leader can lock the room when everyone is inside, so nobody joins and the band is not disturbed while playing. One flag on the room; it also eases the worry about guessing the code. Not for the first version unless the analysis says it is needed.
- **A band that meets again** creates a new room each time and sends the new code (two taps). A lasting band code, with a membership, needs accounts and storage on a server, so it belongs to the paid features of phase 4 ([roadmap](../roadmap.md#phases)), not here.
- **Offline first:** the room is a convenience. Once the setlist has arrived it plays without a network as before. A lost connection never breaks play mode; following resumes when the connection returns.
- **Limits that protect the service:** a limit on the size of a room, on the number of members (about 10–20), on rooms created per address per hour; a room is deleted after a period without activity (about 24 hours).
- **No cost by design:** one small server function plus one Durable Object per room (Cloudflare), no database, no e-mails, no personal data. Expected to fit in the free tier; the limits are checked in the analysis.
- **Separate from sync:** sync ([M104](M104-sync.md)) is about one musician's own devices; the room is a shared session of a band. They share only the JSON format and the import.

## Questions for the analysis

- The code: a short code is easy to read aloud in a rehearsal room (like Slido), but it can be guessed. Does a lock, a short lifetime and a limit of tries suffice while the app is small, or does the leader approve who joins? (CEO, 2026-12-09: not worth solving while there are no users; the lock is the one idea that is liked.)
- A throwaway prototype of the room (not part of the app), tried with the CEO's own band, before the milestone is planned in full?
- The code: length and alphabet (unguessable, no look-alike characters), how many wrong tries are allowed.
- The iPhone: a link from WhatsApp opens Safari, and a home screen app has its own storage. So entering the code in the app is the basis and the link and the QR code are extras. Is scanning a QR code in the app worth a library?
- The Band tab: also a shortcut *Start live room* on the Setlist screen, since the leader starts from a setlist (the GM recommends both ways)? What the tab and the card show without a network: playing the guest setlist works; creating and joining a room need a network, and the card says so.
- What does the room do when the leader's connection drops, and who may take over?
- Where does the server code live: a folder in this repository (for example `worker/`), or its own repository? How is it deployed and tested, and kept apart from the app?
- What exactly does the privacy notice and the terms of [M213](M213-terms-and-privacy.md) say about the content that passes through the room (copyright, deletion)?
- The cost: the free limits of Cloudflare Workers and Durable Objects against a realistic use, and what happens when they are reached.

## Depends on

- [M103](M103-deploy-and-environments.md): the app's own address and hosting on Cloudflare.
- [M213](M213-terms-and-privacy.md): the page *Terms and privacy* comes first. It has no way to report content (CEO, 2026-12-19: the app holds none); whether the room needs one is a question for this analysis.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|

# M303 — Live room

- **Status:** not started — only the outline is written (CEO, 2026-12-09). **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)): it is built when real demand for band features shows there. It needs [M204](M204-terms-and-privacy.md) first (the terms and the contact to report content) and, like [M104](M104-sync.md), the app's hosting on Cloudflare ([M103](M103-deploy-and-environments.md)) — but no separate domain and no Google sign-in. The analysis, the ADR, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** needed, decided by the CEO. A server of ours is an exception to two rules of [ADR P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device), and the Content-Security-Policy needs a `wss:` address.

## Goal

A band shares a setlist and plays it together: one musician creates a temporary room, the others join with a code, they get the setlist, and when the leader moves to the next song, the others follow — without accounts.

## Outline

Agreed in chat (CEO, 2026-12-09; demand seen on a forum):

- **A temporary room, no accounts.** The musician picks a setlist and creates a room. The server gives it an unguessable code (and a QR code). The code goes to the band, for example on WhatsApp. The others enter the code in the app (or open the link) and receive the setlist.
- **What goes to the server:** only the setlist as our JSON (the Setlist file format, [ADR P-0010](../../product/decisions/P-0010-setlist-file.md)), compressed on the way, with a size limit (about 1 MB); after that only small messages such as "now playing song 4". No PDFs, no images.
- **Follow the leader:** the leader's tap on the next song moves the followers. A follower can detach and move on their own. Who may switch is a setting of the room (only the creator, or anyone). The creator keeps a secret token on their device.
- **The received setlist is a guest setlist,** shown as temporary. *Save to my library* imports it through the import of [M008](M008-import-export.md) with its conflict dialog, so nothing lands in the library by accident.
- **Offline first:** the room is a convenience. Once the setlist has arrived it plays without a network as before. A lost connection never breaks play mode; following resumes when the connection returns.
- **Limits that protect the service:** a limit on the size of a room, on the number of members (about 10–20), on rooms created per address per hour; a room is deleted after a period without activity (about 24 hours).
- **No cost by design:** one small server function plus one Durable Object per room (Cloudflare), no database, no e-mails, no personal data. Expected to fit in the free tier; the limits are checked in the analysis.
- **Separate from sync:** sync ([M104](M104-sync.md)) is about one musician's own devices; the room is a shared session of a band. They share only the JSON format and the import.

## Questions for the analysis

- The code: length and alphabet (unguessable, no look-alike characters), how many wrong tries are allowed.
- The iPhone: a link from WhatsApp opens Safari, and a home screen app has its own storage. So entering the code in the app is the basis and the link and the QR code are extras. Is scanning a QR code in the app worth a library?
- What does the room do when the leader's connection drops, and who may take over?
- Where does the server code live: a folder in this repository (for example `worker/`), or its own repository? How is it deployed and tested, and kept apart from the app?
- What exactly does the privacy notice and the terms of [M204](M204-terms-and-privacy.md) say about the content that passes through the room (copyright, deletion)?
- The cost: the free limits of Cloudflare Workers and Durable Objects against a realistic use, and what happens when they are reached.

## Depends on

- [M103](M103-deploy-and-environments.md): the app's own address and hosting on Cloudflare.
- [M204](M204-terms-and-privacy.md): the terms, the privacy notice and the contact to report content come first.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|

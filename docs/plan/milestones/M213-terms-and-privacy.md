# M213 — Terms of use and privacy

- **Status:** not started — only the outline is written (CEO, 2026-12-09). Numbered before M300 on purpose: the terms and the report contact must exist before the room puts content on a server. The analysis, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** none expected. The CEO decides the wording and who checks it (a lawyer or not).
- **Not legal advice:** the texts are drafts written by agents. Their final wording is the CEO's decision, ideally after a check by a lawyer who knows Slovak law.

## Goal

Before the app is shown to the public, users can read in plain language what the app is, what it does with their data, and what is and is not the owner's responsibility — in particular for the content they put in, and for a gig where the app does not work.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Terms of use** — a short page: the app is provided *as is*, without a warranty; the user is responsible for the content (songs, lyrics, chords, videos) and for having the rights to it; no liability for damage or lost gig caused by the app, **to the extent the law allows**; a contact and a way to report a problem content; the governing law (Slovakia).
- **Privacy notice** — a short page: today the app keeps all data on the device and collects nothing; the hosting provider may log IP addresses; later the notice grows with each feature that sends data away (the room, sync — see below).
- **Languages:** Slovak and English (to be confirmed): information for Slovak users is expected in Slovak, so the Slovak text is made here and not left to the translations. A Czech version is made in [M311](M311-guide-and-landing-translations.md) if the analysis says it is needed (Czech consumer law may need its own check).
- **Where they live (CEO, 2026-12-09):** in the app, as static pages next to the guide ([M211](M211-user-guide.md)): they change with the features, work offline and sit on the app's own domain. They are linked from *Settings*, from the footer of the landing page ([M212](M212-landing-page.md)) and, when it comes, from the Google sign-in registration of [M104](M104-sync.md). The page that Google checks (the homepage) links to them.
- **Prevention in the app and the guide:** a plain line in the guide: *before a gig open the setlist and check it; keep a backup (the M008 export) or a paper copy*. It lowers real damage more than any clause.
- **Later features extend the notice:** a temporary room with a code (what goes to the server, how long it stays, when it is deleted) and sync through the user's cloud (what the app reads and writes there) add their own lines when they are built.

- **Content strategy (moved here from [M210](M210-starter-content.md), CEO 2026-12-18):** how people get their own songs into the app in phase 2 (friends) and phase 3 (the Facebook group), and what the public app and the community may do without breaking copyright (sharing files between users, a shared room of [M300](M300-live-room.md)). The terms say what follows from it. The app's own starter pack holds only songs free of any rights ([starter-content.md](../../product/specs/starter-content.md#what-may-be-in-the-pack)).

- **Operator and contact (CEO, 2026-12-13):** the operator named in the texts is *Slavomir Hudak · Halite Studios*, and the contact is `skippovic@gmail.com`; the same address is where problem content is reported. Whether this is enough for a private person who runs a free app, and the question about NBS (the employer), stay open — see the questions below.

## Questions for the analysis

- Who is the operator named in the texts, and what must be public about a private person who runs a free app? Is a business registration needed?
- Do the rules of the CEO's employer on side activities and conflicts of interest apply (a question for the CEO, outside the repository)?
- Which exclusions of liability does the law not allow (for example for intent), so that the text does not claim more than it may?
- Does the app need a note about copyright of songs, and a contact to report content, before the temporary room exists?
- The content strategy: how users bring in their own songs, and what the public app and the community may share without breaking copyright?
- Is a lawyer's check needed before the public stage (stage 3 in [inbox](../inbox.md): the Slovak and Czech community)?

## Depends on

- [M103](M103-deploy-and-environments.md) (the app's own address and hosting), [M211](M211-user-guide.md) (the guide) and [M212](M212-landing-page.md) (the landing page): the pages need stable addresses.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|

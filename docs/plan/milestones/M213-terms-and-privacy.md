# M213 — Terms of use and privacy

- **Status:** in progress — the analysis and the spec are in the spec PR [#305](https://github.com/besnik/setlist/pull/305) (2026-12-19). Numbered before M300 on purpose: the terms and the report contact must exist before the room puts content on a server.
- **Spec:** [terms-and-privacy.md](../../product/specs/terms-and-privacy.md) (draft).
- **ADR:** none.

## Goal

Before the app is shown to the public, users can read on one short page what the app is, that it comes with no warranty and no liability, that their songs are their own responsibility, and what happens with their data.

## Key decisions

- **A hobby app, not a business; keep it short (CEO, 2026-12-19).** One page *Terms and privacy* instead of two; no lawyer, no report of content (the app holds no content of ours), no postal address or business ID. The first draft of the spec PR (two long pages, a content and copyright policy, open questions for a lawyer) was dropped.
- **Liability:** excluded for any damage, *to the full extent the law allows*. The qualifier stays: an advance waiver of all liability can be void under the Slovak Civil Code (§ 574(2)), and the qualifier keeps the clause valid as far as the law permits.
- **English only** in M213; Slovak and Czech together in [M311](M311-guide-and-landing-translations.md), at the latest before stage 3 (CEO, 2026-12-19).
- **In the app**, next to the guide ([M211](M211-user-guide.md)): it changes with the features, works offline and sits on the app's domain (CEO, 2026-12-09). Linked from the About screen, the guide and the landing page; its `#privacy` part serves as the privacy policy address for Google ([M214](M214-google-production.md)).
- **Prevention** (check the setlist before a gig, keep a backup) is already in the guide's chapter *Before a gig* (M211); the page repeats it in one line.
- **Operator and contact (CEO, 2026-12-13):** *Slavomir Hudak · Halite Studios*, `skippovic@gmail.com`.

## What leaves the device today

The privacy part says exactly this (checked against the code in the spec PR's QA):

| Flow | When | Who receives what |
|---|---|---|
| Hosting (Cloudflare Workers) | Every download and update check | Cloudflare: IP address and the usual request data; no request logs turned on in `wrangler.jsonc` |
| Sync (Google Drive, scope `drive.appdata`) | Only after *Connect* / *Sync now* | Google: the library file in the app's hidden folder; the device talks to Google directly |
| YouTube player (`youtube-nocookie.com`) | Only after a tap on *Play video* | Google: IP address and the video |

## Depends on

- [M103](M103-deploy-and-environments.md), [M211](M211-user-guide.md) and [M212](M212-landing-page.md): the page needs stable addresses.

## Tasks

Proposed in the spec PR [#305](https://github.com/besnik/setlist/pull/305), approved by its merge.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-196 | The page `app/terms/index.html` with the agreed text, the guide's style sheet, in the service worker's file list, a new `VERSION`; the row *Terms and privacy* on the About screen (`app/src/ui/views/about-view.js`) and the line in the guide's *Help and feedback* (`app/guide/index.html`); `settings.md` and `user-guide.md` updated; steps in the guide's e2e flow test and the build's unit test. Light QA (offline is a risky area). | standard — repeats the guide's page pattern, no new mechanism | [terms-and-privacy.md](../../product/specs/terms-and-privacy.md) | in-progress | — |
| T-197 | The landing page (`halite-studios`, its own PR there) links *Terms and privacy* to the prod page from the answer *Where are my songs stored?*; *Who makes it* becomes a shorter *Author* without the e-mail address, linking the guide's *Help and feedback*; the footer keeps only the © line and the source code moves to the answer *Is it free?*; the guide's *Help and feedback* is cut to the e-mail, a GitHub issue and one tip, its *Terms and privacy* line moves to *Keep your songs safe*, and the chapter *What Setlist does not do* is removed (CEO, 2026-12-19); `landing-page.md`, `user-guide.md` and `terms-and-privacy.md` updated, a new `VERSION`. | standard — one link in another repository | [Where it is linked from](../../product/specs/terms-and-privacy.md#where-it-is-linked-from-m213) | in-progress | [#307](https://github.com/besnik/setlist/pull/307), [halite-studios#7](https://github.com/besnik/halite-studios/pull/7) |

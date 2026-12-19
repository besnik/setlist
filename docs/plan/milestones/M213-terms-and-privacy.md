# M213 — Terms of use and privacy

- **Status:** done — closed 2026-12-19. **Phase 2** (friends; [roadmap](../roadmap.md#phases)). Numbered before M300 on purpose: the terms must exist before the room puts content on a server.
- **Spec:** [terms-and-privacy.md](../../product/specs/terms-and-privacy.md) — the page's rules and its full text; its links in [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101), [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) and [landing-page.md](../../product/specs/landing-page.md).
- **ADR:** none.

## Goal

Before the app is shown to the public, users can read on one short page what the app is, that it comes with no warranty and no liability, that their songs are their own responsibility, and what happens with their data.

## Try it

In the app, *More → About Setlist → Terms and privacy* opens `https://setlist.halitestudios.workers.dev/terms/` in the same window, also offline; `…/terms/#privacy` is the privacy part (the address for Google in [M214](M214-google-production.md)). The guide links it in *Keep your songs safe*, the landing page in the answer *Where are my songs stored?*.

## Key decisions

- **A hobby app, not a business; keep it short (CEO, 2026-12-19).** One page *Terms and privacy* instead of two; no lawyer, no report of content (the app holds no content of ours), no postal address or business ID. The first draft of the spec PR (two long pages, a content and copyright policy, open questions for a lawyer) was dropped.
- **Liability:** excluded for any damage, *to the full extent the law allows*. The qualifier stays: an advance waiver of all liability can be void under the Slovak Civil Code (§ 574(2)), and the qualifier keeps the clause valid as far as the law permits.
- **English only** in M213; Slovak and Czech together in [M311](M311-guide-and-landing-translations.md), at the latest before stage 3 (CEO, 2026-12-19).
- **In the app**, next to the guide ([M211](M211-user-guide.md)): it changes with the features, works offline and sits on the app's domain (CEO, 2026-12-09). Linked from the About screen, the guide and the landing page; its `#privacy` part serves as the privacy policy address for Google ([M214](M214-google-production.md)).
- **Prevention** (check the setlist before a gig, keep a backup) is already in the guide's chapter *Before a gig* (M211); the page repeats it in one line.
- **Operator and contact (CEO, 2026-12-13):** *Slavomir Hudak · Halite Studios*, `skippovic@gmail.com`. Superseded on 2026-12-19 by the short page: it names neither operator nor contact (a unit test checks it); the contact is in the About screen and the guide's *Help and feedback*.
- **What leaves the device** (checked against the code in the spec PR's QA, 2026-12-19): hosting by Cloudflare (IP address and request data; no request logs turned on in `wrangler.jsonc`), Google Drive only after *Connect* (one file in the app's hidden folder, scope `drive.appdata`), YouTube only after *Play video*. The page's *Privacy* part says exactly this.

## Depends on

- [M103](M103-deploy-and-environments.md), [M211](M211-user-guide.md) and [M212](M212-landing-page.md): the page needs stable addresses.

## Tasks

Proposed in the spec PR [#305](https://github.com/besnik/setlist/pull/305), approved by its merge.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-196 | **The page** `app/terms/index.html` with the agreed text in the guide's look, stored for offline use, and the row *Terms and privacy* on the About screen (same window, the Homepage row's look). Tested by unit tests of the page (head, CSP, links, no contact), of the build (preview strip, `noindex`) and of the About view, and e2e steps for the About row and for opening the page offline at every form of its address. Light QA (offline). | standard — repeats the guide's page pattern, no new mechanism | [terms-and-privacy.md](../../product/specs/terms-and-privacy.md) | done | [#306](https://github.com/besnik/setlist/pull/306) |
| T-197 | **Links** from the landing page (the answer *Where are my songs stored?*) and the guide (*Keep your songs safe*). With it the CEO (2026-12-19) cut the landing page's *Who makes it* to a shorter *Author* without the e-mail address, moved the source code link to *Is it free?*, cut the guide's *Help and feedback* to the e-mail, a GitHub issue and one tip, and removed the guide's chapter *What Setlist does not do*. | standard — one link in another repository | [Where it is linked from](../../product/specs/terms-and-privacy.md#where-it-is-linked-from-m213) | done | [#307](https://github.com/besnik/setlist/pull/307), [halite-studios#7](https://github.com/besnik/halite-studios/pull/7) |

## Architecture review

GM, 2026-12-19 (no Engineering lead run: one static page in the guide's pattern and one `sameWindow` option of the link row; no new mechanism). It fits `ARCHITECTURE.md`, which now names `app/terms/`. The page reuses the guide's `.guide-card` class, so the approved cleanup task T-189 ([M311](M311-guide-and-landing-translations.md)) renames it there too; the [tech-debt](../tech-debt.md) entry says so. Two e2e tests added (the About row in the same window, offline at every address form), each a flow a unit test cannot see. No new cleanup tasks.

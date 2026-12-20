# M214 — Google sign-in in Production

- **Status:** in-progress
- **Started:** 2026-12-19. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** no new rules: [sync.md](../../product/specs/sync.md) (its open question answered), [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) (the *Testing* line goes).
- **ADR:** [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md) amended: Production in phase 2, without brand verification.
- **Mostly an action of the CEO:** the Google Cloud console belongs to the CEO's own Google account. The agents prepare the checklist and the text changes; the CEO presses the buttons.

## Goal

Friends can connect their Google Drive for sync without being added to a list of test users and without the weekly new consent: the OAuth consent screen of the sync project is **In production** (External), still on `setlist.halitestudios.workers.dev`. **Brand verification** (the app's name and logo on the consent screen) is **not** part of this milestone: it needs the own domain and comes with it ([inbox](../inbox.md)).

## Decisions (CEO, 2026-12-19)

From the analysis at the start of the milestone:

- **Two steps.** Step 1 (this milestone): publish the same Google project from *Testing* to *In production* without brand verification — no name or logo checked by Google, no new client id, no new sign-in on the CEO's devices, nothing to buy. Step 2 (later, with the own domain before phase 3): brand verification.
- **No operator line on *Terms and privacy* now.** Google checks the privacy policy only in brand verification; the app processes no personal data on a server of ours, and the About screen already names the author and the contact. The line moves to the inbox with brand verification.
- **Small milestone:** one task with the text changes and the CEO's checklist, merged only after the check in the console has passed.

## Analysis (2026-12-19)

- **`workers.dev` cannot be verified.** `workers.dev` is on the Public Suffix List, so the domain Google asks to verify (the "top private domain") is `halitestudios.workers.dev`. Search Console verifies a whole domain only by a DNS record, and the `workers.dev` zone belongs to Cloudflare; the bare address `halitestudios.workers.dev` serves nothing a file or a tag could be put on. Developers report Google's brand check failing on `*.workers.dev` ("not registered to you", 2026-12). Brand verification therefore needs the own domain.
- **Production without a brand.** Google requires no app verification for an app whose scopes are all non-sensitive (`drive.appdata`); brand verification is needed only to show a name and a logo. In Production the *Testing* limits go: no list of test users (cap of 100), no consent that expires after 7 days.
- **Not documented by Google**, so checked in the console by the CEO (task T-198): what the consent screen shows without a verified brand (most likely the app's address instead of its name), and that no "Google hasn't verified this app" warning shows (one unresolved forum report says it did for non-sensitive scopes). Publishing can be undone (*Back to testing*); if the warning shows, the project goes back to *Testing* and the own domain comes first.
- **Result (CEO, 2026-12-20):** the project is *In production* (External; the publish dialog asked for no verification: one domain, no logo, no sensitive scope). *App domain* (home page, privacy policy, terms) had to be filled in before *Publish app* was enabled. A Google account that was never a test user signed in without the "Google hasn't verified this app" warning; the consent screen showed the links to the terms and the privacy policy.
- **Review time** for a later brand verification: minutes for the automatic check, 2–3 business days for a manual one.

## Check after publishing

A Google account that is not a test user connects, syncs two devices and sees no warning; the sign-in still works from the installed app on iPhone and Android (the T-137 devices); a refused consent and a revoked access show the readable messages of [M104](M104-sync.md). The steps: [CEO guide — Google sign-in project](../../harness/ceo-guide.md#google-sign-in-project).

## Depends on

- [M104](M104-sync.md): the sync it publishes (done).
- [M211](M211-user-guide.md): the guide chapter *Sync between devices* drops its line that the app is still in testing at Google (`app/guide/index.html`, anchor `sync`).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-198 | **Production without brand verification**: the CEO publishes the Google project to *In production* and runs the check above from the checklist; the guide chapter *Sync between devices* drops the line that the app is still in testing at Google; the README and the landing page ([landing-page.md](../../product/specs/landing-page.md); `halite-studios`) drop "test mode" from sync; the checklist of the Google project in the CEO guide (publishing, the check, keeping the project healthy, going back to *Testing*); P-0014, sync.md, user-guide.md, roadmap and inbox updated. Merged only after the check has passed. | standard — text and docs, no code or design choice | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211), [sync.md](../../product/specs/sync.md#open-questions) | done | [#309](https://github.com/besnik/setlist/pull/309) |

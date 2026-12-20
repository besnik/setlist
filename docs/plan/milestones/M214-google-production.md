# M214 — Google sign-in in Production

- **Status:** done — closed 2026-12-20. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** no new rules: [sync.md](../../product/specs/sync.md), [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) (the guide has no line about Google's test users).
- **ADR:** [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md) amended: Production in phase 2, without brand verification.
- **Mostly an action of the CEO:** the Google Cloud console belongs to the CEO's own Google account. Its checklist: [CEO guide — Google sign-in project](../../harness/ceo-guide.md#google-sign-in-project).

## Goal

Friends can connect their Google Drive for sync without being added to a list of test users and without the weekly new consent: the OAuth consent screen of the sync project is **In production** (External), still on `setlist.halitestudios.workers.dev`. **Brand verification** (the app's name and logo on the consent screen) is not part of this milestone: it needs the own domain and comes with it ([inbox](../inbox.md)).

## Try it

On prod, *More → Settings → Connect Google Drive* with any Google account (not only a former test user): the consent screen shows no "Google hasn't verified this app" warning and links the terms and the privacy policy; sync works on every device of that account without a new consent after a week.

## Key decisions

- **Two steps (CEO, 2026-12-19).** Now: publish the same Google project from *Testing* to *In production* without brand verification — no new client id, no new sign-in on the CEO's devices, nothing to buy. Later, with the own domain and before phase 3: brand verification. Why: `workers.dev` is on the Public Suffix List, so Google would verify `halitestudios.workers.dev`, which only a DNS record of Cloudflare's zone could prove; an app with only the non-sensitive scope `drive.appdata` needs no app verification.
- **No operator line on *Terms and privacy* now (CEO, 2026-12-19).** Google checks the privacy policy only in brand verification; the line comes with it ([inbox](../inbox.md)).
- **Publishing undone is the fallback:** if the warning had shown, the project would have gone *Back to testing* and the own domain would have come first.
- **Result (CEO, 2026-12-20):** the project is *In production*; the publish dialog asked for no verification (one domain, no logo, no sensitive scope). *App domain* (home page, privacy policy, terms) had to be filled in before *Publish app* was enabled. A Google account that was never a test user signed in without the warning; the consent screen showed the links to the terms and the privacy policy (what it shows in place of the app's name was not noted). A later brand verification takes minutes (automatic check) to 2–3 business days (manual).

## Depends on

- [M104](M104-sync.md): the sync it publishes (done).
- [M211](M211-user-guide.md): the guide chapter *Sync between devices* (done).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-198 | **Production without brand verification**: the CEO published the Google project and ran the check of the CEO guide (a new account with no warning, a refused consent, a revoked access); the guide chapter *Sync between devices*, the README and the landing page dropped "test mode"; the CEO guide got the checklist of the Google project. Text only: the guide's unit test and the e2e `about` and `offline` runs passed. Merged after the CEO's check had passed. | standard — text and docs, no code or design choice | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#309](https://github.com/besnik/setlist/pull/309), [halite-studios#8](https://github.com/besnik/halite-studios/pull/8) |

## Architecture review

GM, 2026-12-20 (no Engineering lead run: no code changed besides one removed line in the guide and the service worker `VERSION`; no new mechanism). Nothing in `ARCHITECTURE.md` changes. No new tech debt, no cleanup tasks.

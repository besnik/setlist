# M214 — Google sign-in in Production (verified app)

- **Status:** not started — only the outline is written (CEO, 2026-12-15). **Phase 2** (friends; [roadmap](../roadmap.md#phases)). The analysis and the tasks are made when the milestone starts.
- **Spec:** none expected — a change to [sync.md](../../product/specs/sync.md) only if the sign-in screen or its messages change.
- **ADR:** none expected; the decision is already taken in [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md) (Testing for phase 1, Production in the same project at the public release). A new ADR only if the analysis changes it (for example, a new domain or a new project).
- **Mostly an action of the CEO:** the Google Cloud console and Google Search Console belong to the CEO's own Google account. The agents prepare the texts, the checklist and the code changes; the CEO presses the buttons.

## Goal

Friends can connect their Google Drive for sync without being added to a list of test users, without the weekly new consent, and without the "Google hasn't verified this app" warning: the OAuth consent screen of the sync project is **In production** and the app is **verified**.

## Outline

From the M104 decisions (CEO, 2026-12-13) and [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md), made a milestone by the CEO (2026-12-15):

- **Publish the same Google project** from *Testing* to *In production* (External). No new project: the client id stays, so the devices of the CEO need no new sign-in design.
- **Brand verification:** the app name, logo, home page, privacy policy and terms must be reachable and match the consent screen; the home page domain is verified in Google Search Console. The scope `drive.appdata` is **non-sensitive**, so no security assessment (CASA) and no demo video of sensitive scopes are expected; the analysis confirms this against Google's current rules before anything is submitted.
- **What the consent screen shows:** the name, the logo, the support e-mail and the developer contact; they must equal the About screen of the app and the landing page (*Slavomir Hudak · Halite Studios*, one e-mail).
- **The operator on the page *Terms and privacy*** (CEO, 2026-12-19, at the M213 close): the page gets one line naming the operator (*Slavomir Hudak · Halite Studios*) and pointing to the contact, so the privacy policy that Google checks says who runs the app. Today the page names neither (M213 kept it short); the line, its place and the change of the unit test that checks "no contact" ([terms-and-privacy.md](../../product/specs/terms-and-privacy.md)) are a task of this milestone.
- **Consent-screen checks:** the authorized domains, the redirect URIs of prod (and no previews), the scope list limited to `drive.appdata`, no unused scopes.
- **Check after publishing:** a Google account that is not a test user connects, syncs two devices and sees no warning; the sign-in still works from the installed PWA on iPhone and Android (the T-137 devices); a refused consent and a revoked access show the readable messages of M104.
- **A checklist for later:** how the CEO keeps the project healthy (contact e-mail, a second owner of the project if possible, what Google e-mails about the app, what to do if verification is lost) — a short note in the guide of the repository, not in the app.

## Questions for the analysis

- **The domain** (the open question of [sync.md](../../product/specs/sync.md#open-questions)): does Google Search Console accept `halitestudios.workers.dev` as the verified domain (it is on the Public Suffix List)? If not, the own domain of the [inbox](../inbox.md) is bought first, and moving the app to it means signing in again on every device and a new redirect URI. This is the question that decides the order of the whole phase.
- What does the consent screen show in *Production* **without** a verified brand (name, logo, a cap of users, a warning)? If an unverified app in Production is acceptable for the first friends, the verification can wait for the public stage.
- How long does Google take to verify, and what can it reject (a privacy policy that does not mention Google Drive, a home page that is only a sign-in)?
- Is the privacy notice of [M213](M213-terms-and-privacy.md) enough for Google? It already says what the app stores in Drive and has the Google API Services User Data Policy statement (*Limited Use*); the analysis checks it against Google's current rules.

## Depends on

- [M104](M104-sync.md): the sync it publishes (done).
- [M212](M212-landing-page.md): the home page that Google checks.
- [M213](M213-terms-and-privacy.md): the privacy policy and the terms that Google checks, on a stable address.
- [M211](M211-user-guide.md): the guide chapter on connecting Google Drive, which says what the user will see on the consent screen. When M214 is done, the chapter *Sync between devices* (`app/guide/index.html`, anchor `sync`) drops its line that the app is still in testing at Google and a friend must ask the author to be added ([user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211)).
- The **own domain**, if the analysis says that `workers.dev` is not accepted (the CEO decides; about 10–15 € a year).

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|

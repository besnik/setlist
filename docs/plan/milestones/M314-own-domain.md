# M314 — Own domain

- **Status:** in-progress — plan approved by the CEO in chat, 2026-12-28. **Phase 3** ([roadmap](../roadmap.md#phases)): done before people install the app, so its address changes for nobody.
- **Spec:** [environments.md — Addresses](../../product/specs/environments.md#addresses-m103), [landing-page.md — Address and place](../../product/specs/landing-page.md#address-and-place), [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101).
- **ADR:** [P-0013](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md), point 10 (amended).

## Goal

The app, the landing page and the contact e-mail are on the own domain `halitestudios.dev`.

## Try it

Open `https://halitestudios.dev/playsetlist/` → *Open the app*: it opens `https://playsetlist.halitestudios.dev/`. Install it, connect Google Drive and start a live room. The addresses `setlist.halitestudios.workers.dev` and `www.halitestudios.workers.dev` no longer answer.

## Key decisions

- **A hard switch, no redirect** (CEO, 2026-12-28): the app has no users yet.
- **The domains are attached in Cloudflare, not in the repository** (CEO, 2026-12-28): why, in [ARCHITECTURE.md](../../../ARCHITECTURE.md#addresses).
- **The names stay:** the app is *Setlist* and the Worker is `setlist`; a new name of the app is an idea in the [inbox](../inbox.md) (CEO, 2026-12-28).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-295 | **Setlist moves to the own domain**: the landing page to `halitestudios.dev/playsetlist/`, the app to `playsetlist.halitestudios.dev`, the contact address to `contact@halitestudios.dev`, the production addresses on `workers.dev` switched off. After the merge: the addresses, the attached domains, the previews and the served pages are checked, and the CEO tries installing, sync and a live room. Outside the repository, only the CEO: the new origin, redirect address and branding addresses in the Google project, and the network secret of *setlist-admin* for the new host | standard — known places, no new mechanism | [Addresses](../../product/specs/environments.md#addresses-m103) | done | [halite-studios#20](https://github.com/besnik/halite-studios/pull/20), [#434](https://github.com/besnik/setlist/pull/434) |

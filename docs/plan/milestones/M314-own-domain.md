# M314 — Own domain

- **Status:** done — plan approved by the CEO in chat, task done 2026-12-28. **Phase 3** ([roadmap](../roadmap.md#phases)): done before people install the app, so its address changes for nobody.
- **Spec:** [environments.md — Addresses](../../product/specs/environments.md#addresses-m103), [landing-page.md — Address and place](../../product/specs/landing-page.md#address-and-place), [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101).
- **ADR:** [P-0013](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md), point 10 (amended).

## Goal

The app, the landing page and the contact e-mail are on the own domain `halitestudios.dev`.

## Try it

Open `https://halitestudios.dev/playsetlist/` → *Open the app*: it opens `https://playsetlist.halitestudios.dev/`. Install it, connect Google Drive and start a live room. The addresses `setlist.halitestudios.workers.dev` and `www.halitestudios.workers.dev` no longer answer.

## Key decisions

Not recorded elsewhere (the hard switch without a redirect and the domains attached in Cloudflare are in the ADR):

- The contact address is on the own domain too, forwarded to the CEO's mailbox (CEO, 2026-12-28).
- Closed without a look at a preview of a pull request after the switch: it waits in the [inbox](../inbox.md) for the next pull request that changes the app (CEO, 2026-12-28).

## Architecture review

Engineering lead, 2026-12-28: the structure is sound, M314 added no layer or module and no old address is left in the code. Cheap fixes in the close PR, texts only: the folder of the landing page, the list of places that hold the contact address, the `cache-control` of `sw.js` confirmed on the own domain by the CEO. No cleanup task, no new tech debt.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-295 | **Setlist moves to the own domain**: the app, the landing page and the contact address; the production addresses on `workers.dev` switched off. One QA run. On prod the CEO tried installing, sync and a live room, then removed the old address from the Google project, the environment *setlist-admin* and *Web Analytics*; the attached domains, the switched-off addresses and the admin token were checked in Cloudflare and by calls | standard — known places, no new mechanism | [Addresses](../../product/specs/environments.md#addresses-m103) | done | [halite-studios#20](https://github.com/besnik/halite-studios/pull/20), [#434](https://github.com/besnik/setlist/pull/434) |

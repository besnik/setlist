# Usage statistics

- **Status:** approved

<!-- How the author sees whether anybody uses Setlist (M313): openings of the app, visits of the landing page, live rooms.
     The live room's own counts: live-room.md, Privacy. Decision: ADR P-0018. -->

## Purpose

The author sees roughly how much Setlist is used, from which countries and on which devices, and where the visitors of the landing page come from. That is enough to decide what to do next. It must cost nothing, need almost no care, and never recognize a person.

## Behavior

### What is counted

| Part | Counted by | What the author sees |
|---|---|---|
| Landing page | Cloudflare Web Analytics, a script in the page | visits, page, country, device, system, browser, the website the visitor came from |
| App | the app's own server (the Worker `setlist`) | openings, country, kind of device, system, browser |
| Live room | the app's server, since M300 | rooms, members, songs switched, refusals ([live-room.md](live-room.md#privacy)) |

### Openings of the app *(planned, T-292)*

An opening is one check of the browser for a new version: it asks the server for `sw.js` when the app is opened. What the app does does not change.

- Rule: given the prod app is opened or reloaded with a network, in a browser tab or installed, when the browser asks for `sw.js`, then one opening is counted.
- Rule: an opening holds only: the time, the country, the kind of device (phone, tablet, computer, other), the system and the browser, both by name without a version. A value that cannot be told is `other`; a country that is not known is `unknown`.
- Rule: no IP address, no `User-Agent` text, no identifier, and nothing about songs, setlists or settings is stored with an opening.
- Rule: only a browser's request for a service worker counts (`GET` with the header `Service-Worker: script`); a request without it gets the file and is not counted.
- Rule: a preview counts nothing.
- Rule: given the counting fails or is not set up, then `sw.js` is served all the same.
- Rule: `sw.js` is served with the same content, status codes (also 304) and headers as before, on prod and on a preview, so [updates](install-offline.md#updates) work as before.
- Rule: given the free daily limit of the server is used up, then the installed app still opens and works; only its update waits.
- Rule: single openings are kept for three months (the limit of the storage), then they are gone.

What the number means: **openings, not people**. Not counted: an opening without a network, and a return to an app that was still running. Counted too: the author's own openings, and probably an opening of the guide or the terms on a device that already has the app. An iPad often says that it is a Mac, so tablets are undercounted.

### Visits of the landing page *(planned, T-293)*

- Rule: the four Setlist pages (`/setlist/` and its `sk`, `cs` and `de` pages) load the script of Cloudflare Web Analytics. The studio home page does not.
- Rule: the script stores no cookie and nothing else in the browser, so the page has no consent banner. This is checked in a browser before the page is published; if it is not true, the script is not published.
- Rule: given the script is blocked or fails, then the page looks and works as before.
- Rule: the app, the guide and *Terms and privacy* never load this script or another one from a third party: they share an address with the user's songs and the sign-in to Google Drive.

What the number means: a visit is a page view that came from another website or directly, not a person. Ad blockers hide a part of the visits.

### Looking at the numbers *(planned, T-294)*

- Rule: the landing page has a ready dashboard with charts in Cloudflare (*Web Analytics*).
- Rule: given the CEO asks in chat for the statistics (e.g. "ukáž štatistiky"), then the agent shows, for the last 30 days or the period asked for: visits of the landing page with their sources, openings of the app per day, by country, device, system and browser, and the live rooms if it can read them.
- Rule: given the CEO asks for charts, then the agent makes one private page with them. It is made from the numbers of that moment and does not refresh itself.
- Rule: every report says that openings are not people, and names what it could not read.
- Rule: the statistics are never written into the repository.

### Privacy text

- Rule: the text of [Terms and privacy](terms-and-privacy.md) says what is counted before or at the moment the counting starts, in all four languages.

With T-292, the line about hosting becomes the first line below, the second is new, and the sentence "and keeps logs of requests for up to 7 days" leaves the line about the live room:

> - The app is hosted by Cloudflare ↗, which receives the usual data of any web request (such as your IP address). It keeps logs of requests to Setlist's server for up to 7 days.
> - When you open the app with a network, Setlist's server counts the opening, with the country, the kind of device, the system and the browser. It stores no IP address and no identifier with it. The author uses these counts only to see how much the app is used; they are deleted after three months.

With T-293, one more line:

> - The Setlist page on the Halite Studios website counts visits with Cloudflare Web Analytics: the page, the country, the device, the system, the browser and the website you came from. It uses no cookies. The app does not contain this tool.

## Notes for Design / Engineering

- **Both T-292 and T-293** change the privacy text: the *Text* part of [terms-and-privacy.md](terms-and-privacy.md#text), the four pages of `app/terms/` with their *Last updated*, and `VERSION` in `sw.js`.
- **T-292.** `wrangler.jsonc`: `assets.binding` (`ASSETS`), `assets.run_worker_first: ["/sw.js"]`, and `analytics_engine_datasets` at the top level only. A preview inherits no binding, so it has no dataset: that is how it counts nothing. Check that a preview does get `ASSETS`, or list it under `previews`: without it `sw.js` would fail there.
- New modules in `worker/src/`: `app-opening.js` (serves `sw.js` through `ASSETS` and writes the data point) and `device.js` (pure: from the `User-Agent` to device, system and browser). `router.js` gets one route. Nothing of the live room changes.
- The country comes from `request.cf.country`. `writeDataPoint` is not awaited; it stands in its own `try`.
- Cloudflare's documentation warns that `_headers` may not apply to answers of a Worker's code: check on the preview and on prod that `sw.js` keeps its 304 and `nosniff`, `frame-ancestors` and, on a preview, `noindex`.
- The runtime tests have no real static files: they use a stub `ASSETS` and check that its answer is passed on unchanged, also when the writing throws.
- A preview counts nothing, so the counting is tried only after the merge: open prod on a computer and on an iPhone and read the openings by SQL (this also confirms that Safari sends `Service-Worker: script`). A test with `curl` must send the header.
- These requests now appear in Workers Logs with their address and headers (7 days), hence the changed line about hosting.
- Requests for `sw.js` now count towards the free 100,000 requests a day, shared with the live room.
- Today `ARCHITECTURE.md` (*Static files keep priority*), [environments.md](environments.md#publishing-prod-m103), `docs/product/live-room-server.md` and the comments of `wrangler.jsonc`, `worker/src/index.js` and `router.js` say that the code runs only for an address that is no file: T-292 corrects them all, and adds the dataset to `ARCHITECTURE.md`.
- **T-293.** The site in Web Analytics is for `www.halitestudios.workers.dev`; Cloudflare's documentation does not say whether a `workers.dev` address is accepted, so this is tried first. Look at what the script sends; if it also sends load times, the privacy text names them. The token in the snippet is public, not a secret. Previews of the page may send visits too: the report filters by the prod address.
- **T-294.** Read through the Cloudflare connector: Analytics Engine by its SQL API (sum `_sample_interval`, do not count rows), Web Analytics by GraphQL (`rumPageloadEventsAdaptiveGroups`). Tried on 2026-12-26: both answer, still empty. Live rooms need the admin token of the skill `live-room-admin`.

## Out of scope

- The number of people, and new or returning users: it needs an identifier on the device, and with it probably a consent.
- What people do in the app (screens, taps, songs), and openings without a network.
- Google Analytics, a consent banner, advertising.
- A statistics screen in the app or on the server, scheduled reports, Power BI, a history longer than three months: when there are users.

## Open questions

None.

# P-0018. Usage statistics

- **Status:** accepted
- **Date:** 2026-12-26
- **Decided by:** CEO
- **Area:** product

## Context

The CEO cannot see whether anybody uses Setlist. Only the live room has counts. Cloudflare's own numbers of served files name neither the file nor the country, and one installation downloads more than a hundred files, so they say nothing about use. Setlist is a hobby app with no users yet: the solution must be free and need almost no care. The app runs no third-party code, next to the user's songs and the sign-in to Google Drive.

## Options considered

**Landing page**

1. **Cloudflare Web Analytics** (chosen): free, a ready dashboard with country, device, browser and source. Cloudflare states that it uses no cookies, local storage or fingerprinting. A third-party script; ad blockers hide a part of the visits.
2. **Google Analytics:** also returning visitors and events. Stores a cookie, so it needs a consent banner, and sends the data to Google.

**App**

1. **The server counts requests for `sw.js`** (chosen): the browser asks for this file whenever the app is opened with a network. No change of the app, no script, no identifier. Counts openings, not people.
2. **The script of Web Analytics in the app:** a ready dashboard and almost no code, but third-party code with access to the songs and the Google sign-in.
3. **A separate Worker:** the app would have to call another address, with one more deployment to care for, and the free daily limit is shared by the account anyway.

**Where the openings are stored**

1. **Workers Analytics Engine** (chosen): nothing to set up or maintain, read with SQL, free. Keeps data for three months.
2. **D1 with daily sums:** no limit of history, but a table and its migrations to care for.

## Decision

Cloudflare Web Analytics on the landing page only. For the app, the Worker `setlist` counts requests for `sw.js` into Workers Analytics Engine, in modules of its own, apart from the live room. Spec: [usage-statistics.md](../specs/usage-statistics.md).

## Consequences

- One file of the app, `sw.js`, is now served through the Worker's code. An error there could stop updates, so the file is served also when the counting fails, and tests cover it.
- *Terms and privacy* changes in four languages.
- A comparison year to year is not possible. If it is needed, daily sums are added; older data cannot be filled in later.
- Cloudflare does not bill for Analytics Engine today, but announces that it will; the free plan includes 100,000 writes a day.

# Install and offline

- **Status:** approved

<!-- Everything else around the screens (address, start, theme, screen sizes) is in app-shell.md. -->

## Purpose

Setlist is a Progressive Web App: it can be installed like an app on the phone, the tablet and the laptop, and it works without a network — at a gig there is often no signal. Updates arrive on their own without disturbing a performance.

## Behavior

### Install

- Rule: given Chrome on Android, when the user opens the app, then the browser offers to install it (its install banner or *Install and create shortcut* in the menu).
- Rule: given Safari on iPhone, when the user taps *Share → Add to Home Screen*, then the home screen gets the icon and the name "Setlist".
- Rule: given Chrome or Edge on Windows, when the user opens the app, then the browser offers to install it (icon in the address bar or *Install Play Setlist* in the menu).
- Rule: the installed app has the full name "Play Setlist", the short name "Setlist" (the label under its icon on a phone; [which name where](../writing-style.md#the-name-of-the-app)) and the Setlist icon, opens in its own window without the browser's address bar, and starts on the Songs screen.
- Rule: the app has no install button of its own; installing is done through the browser.
- Rule: the installed app follows the system light or dark theme like the browser tab.
- Rule: the app can be used in portrait and landscape; the orientation is not locked.

### Offline

- Rule: given the app was opened once with a network and finished loading, when it is opened again without a network (airplane mode), then it starts and everything it offers works — the song list, search and the fonts — in the browser tab and in the installed app. Exception: in a Safari tab on iPhone (not on the home screen), Safari may delete the stored app after about seven days without use; then the next visit needs a network again.
- Rule: everything the app needs to start is stored on the device on the first visit; there are no files that load only later and might be missing offline.
- Rule: the very first visit needs a network; if there is none, the browser shows its own error.
- Rule: offline support covers the whole address of the app: the app is at its root ([environments.md](environments.md#addresses-m103)).

### Updates

- Rule: given a new version was published, when the app is opened with a network, then the new version downloads in the background; the screen the user is on is not interrupted and the page never reloads by itself.
- Rule: the downloaded version is used from the next start of the app: after every window and tab of the app has been closed and the app is opened again. A reload alone keeps the current version, and so does an open browser tab of the app while the installed app restarts.
- Rule: given the download of a new version fails or is incomplete (for example the network drops), then the app keeps working in its current version and tries again on a later start.
- Rule: given there is no network, then the app starts in the version it already has.
- Rule: the About screen shows the app version, e.g. `Version 2026.11.30`, so the user can see that an update has arrived ([settings.md — About and feedback](settings.md#about-and-feedback-m101); M101, T-125). It is also shown as a small muted line at the bottom of the Songs screen, below the song list (the CEO deploys new versions often and wants to see the running one at once; CEO, 2026-12-13). Given the version is not known (no service worker yet, e.g. the very first visit or the dev server), then the line is not shown, as on the About screen.

### Permanent identity

These values are hard to change after the first users install the app: browsers and phones recognize the installed app by them. Changing `id` later creates a second, separate app on the device.

| Value | Setting | Resolves to |
|---|---|---|
| App identity (`id`) | `./` | `https://playsetlist.halitestudios.dev/` |
| Scope (`scope`) | `./` | everything under the root of the address |
| Start address (`start_url`) | `./` | `https://playsetlist.halitestudios.dev/` |
| Offline worker | `app/sw.js` | controls the whole address |

Each preview's address resolves the same settings to its own root: a new origin, so a new app on the device. A change of the prod address is a new origin too: the app is installed once more and the songbook moves with the backup or sync ([environments.md](environments.md#addresses-m103)).

### Good to know (affects M005 and M008)

- On iPhone, the app on the home screen keeps its own data, separate from Safari: songs saved in Safari are not visible in the installed app and the other way round. Removing the app from the home screen deletes its data.
- Safari may delete the data of a website that is not added to the home screen after about seven days without use. Installed apps are not affected.

## UX and visual design

Tokens: [design guidelines](../design/guidelines.md).

### App icon and install

- The icon (drawn by the CEO, T-280, 2026-12-25; it replaces the white "S" of T-155): the outline of a guitar pick with a setlist in it — three lines, a play triangle before the first one and dots before the others — off-white with a soft shadow, on a diagonal blend of orange from light (top left) to deep (bottom right), close to the blend of the filled accent buttons. Rejected: a round blend, a neon glow, other colours. The icon stays orange whatever accent colour is chosen in Settings.
- One drawing for every device: it stays inside the central safe zone, so Android can cut the icon into a circle, a squircle or a rounded square without cutting the pick. There is a rounded icon for browsers and Windows, a full-bleed *maskable* one for Android and a full-bleed one for the iPhone home screen (which rounds the corners itself).
- Rule: the browser tab of the app, the user guide and *Terms and privacy* shows a **small logo** — the same pick with a thicker outline and three plain lines, almost to the edge — because the full drawing cannot be read at 16 px.
- Name: "Play Setlist"; short name, also the name on the iPhone home screen: "Setlist", short enough for the label under the icon ([which name where](../writing-style.md#the-name-of-the-app), T-298).
- Splash screen and window background (Android) are dark — a short dark splash is harmless in daylight and never blinds on a dark stage. The window bar follows the theme. On Windows in light mode the window may show the dark background for a moment while starting — accepted.
- iPhone: status bar in the default style, content below it (no `viewport-fit=cover`).

The exact values (icon sizes, colors) live in `app/manifest.webmanifest`, `app/index.html` and `app/assets/icons/`.

### Version

The version is a chip on the card of the About screen (M101); its look is in [settings.md — About screen](settings.md#about-screen-m101). On the Songs screen it is a small muted line below the song list:

```
│  ...                               │
│  Wonderwall · Oasis           [F#m]│
│                                    │
│          Version 2026.11.30        │   ← small, muted, centered, below the list
└────────────────────────────────────┘
```

## Notes for Design / Engineering

The service worker, the version and the check rules are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md#offline-and-updates).

## Out of scope

- Push notifications, background sync, sharing to the app, an in-app install button, an "update now" button.
- Offline use of the landing page. (The user guide is a page of the app and opens offline: [user-guide.md](user-guide.md#offline-m211).)

## Open questions

None. Decided by the CEO on 2026-11-26: the version line is shown below the song list (since M101 on the About screen); updates arrive silently from the next start (no "Reload" notice); the provisional "S" icon is accepted until the logo is chosen.

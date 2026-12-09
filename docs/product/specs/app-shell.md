# App shell

- **Status:** approved

<!-- Based on the CEO's prototype — see docs/product/design/prototype-reference.md. -->

## Purpose

What surrounds every screen: where the app lives, how it starts, how it adapts to the device and the light. The app must be usable on a phone, a tablet and a laptop, without installation or registration.

## Behavior

### Start and address

- Rule: the app opens at `https://besnik.github.io/setlist/app/` and shows the Songs screen.
- Rule: `https://besnik.github.io/setlist/` redirects to the app (until a signpost page exists).
- Rule: the browser tab and the page title read "Setlist".
- Rule: the app loads nothing from other websites (fonts and all assets come with the app).

### Language

- Rule: all texts of the app are in English. Song content can be in any language.

### Theme

- Rule: by default the app follows the system setting: light colors when the system is light, dark colors when it is dark, and it switches when the system setting changes.
- Rule *(M101)*: the user can choose Light or Dark instead in Settings ([settings.md — Theme](settings.md#theme-m101)); the choice then wins over the system setting on every screen.

### Screen sizes

- Rule: the app works from a 320 px wide phone up to a desktop window, in portrait and landscape; the page never scrolls horizontally.
- Rule: on wide screens the content stays in one centered column.

### Navigation *(M006)*

The Songs and Setlists screens have a bottom tab bar Songs / Setlists; see [setlists.md](setlists.md#navigation-m006).

### Install and offline

See [install-offline.md](install-offline.md).

### Unexpected errors *(M101)*

What the user sees when the app hits an error that nothing handles (a bug). Errors the screens expect (a failed save, a file that cannot be read) keep their own messages. Logging is unchanged ([ADR P-0007](../decisions/P-0007-error-handling-and-logging.md)).

- Rule: given an error nothing caught (a thrown error or a rejected promise) happens while the app is open, then a message tells the user that something went wrong and that reloading the app helps. It names no technical detail (no error text, no file name).
- Rule: the message comes with a way to reload the app in one tap. It does not reload the app by itself, so text in an open form stays on screen to be copied.
- Rule: the screen below the message is not closed, changed or locked by it: no data is deleted and play mode stays where it is.
- Rule: the message shows once per start of the app (a page load): given it is already shown and more errors happen, then it is not shown again and nothing piles up. Given the user reloads and the error happens again, then it shows again.
- Rule: only one of the two notices shows at a time, and the update notice wins: given *The app was updated.* ([install-offline.md](install-offline.md)) is shown, then no error message is added to it (the update is the cause, and its own button reloads the app); given the error message is shown and the update notice then appears, then the update notice takes its place.
- Rule: the message needs no network and nothing is sent anywhere; the log stays on the device. It shows at every screen size (320 px and up), in portrait and landscape, and never covers the actions of the screen below it (the tab bar, the play bar). Its place (the top of the window, as the update notice, or elsewhere) is chosen in the prototype of T-121.
- Rule: a bug that is not an uncaught error (a screen that shows nothing) is not detected.

## UX and visual design

Tokens and components: [design guidelines](../design/guidelines.md).

**Page**

- Light and dark colors switch with the system setting right away, without a reload; the browser's own bar matches the page background in both themes.
- Fonts are self-hosted (see the guidelines); the page is readable in the fallback fonts before they load.

**Column**

```
phone (320–599 px)                     tablet / desktop (≥ 600 px)
┌────────────────────┐                 ┌──────────────────────────────────────────┐
│16│  content    │16 │                 │        │  content, max 720 px  │        │
│  │  column     │   │                 │  auto  │  24 px gutter inside  │  auto  │
└────────────────────┘                 └──────────────────────────────────────────┘
```

- One centered column with a maximum width; a narrower side gutter on phones, a wider one from 600 px.
- The page scrolls vertically only: long words wrap or are shortened with an ellipsis, so nothing widens the page.
- No `viewport-fit=cover`: on phones with a notch in landscape the browser keeps the content inside the safe area by itself.
- No top app bar: the screen heading is the top of the page. The tab bar (M006) is specified in [setlists.md](setlists.md#tab-bar).

The exact values (column width, gutters, paddings, theme colors) live in `app/styles/tokens.css`, `app/styles/base.css` and `app/index.html`.

## Notes for Design / Engineering

### Unexpected errors: notes *(M101, T-121)*

- **The boundary exists:** `logUncaughtErrors()` in `ui/log.js` (ADR P-0007). It keeps its one job, logging; it gets an optional callback called after the error is logged, and `main.js` passes the function that shows the message. `ui/log.js` does not import the notice.
- **New module `ui/error-notice.js`** shows the message once. It shares the notice bar with `ui/update-notice.js` (`.notice-bar`, `app/styles/components.css`): both build the same bar, so the shared part moves into one small function when the second user appears. Only one bar shows at a time, and the update notice wins.
- A test throws an error in a page and checks the message, that it is shown once, and that the update notice is not doubled. The e2e test follows [which kind of test](../../harness/testing.md#which-kind-of-test): one flow.

## Out of scope

- Accessibility work beyond good defaults: ARIA labels, screen reader support, high-contrast modes (CEO decision — audience is everyday musicians).
- User accounts, sync between devices, a backend.
- Translations of the UI (an idea in the inbox).
- Sending errors or logs anywhere, and detecting a bug that throws nothing.
- Install, offline and updates: see [install-offline.md](install-offline.md).

## Open questions

- **Look and behavior of the error message** (M101, T-121): where it shows, whether it can be dismissed, its wording. Candidate variants for the prototype: **A** the notice bar at the top, as *The app was updated.* (recommended: the component and its look already exist); **B** the notice bar with *Copy log* next to *Reload* (the log is copied to the clipboard for a bug report, nothing is sent); **C** a dialog over the screen. Decided in the prototype of T-121; the chosen look goes into *UX and visual design*.


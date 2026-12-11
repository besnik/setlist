# App shell

- **Status:** approved

<!-- Based on the CEO's prototype — see docs/product/design/prototype-reference.md. Unexpected errors (M101): based on the prototype of T-121, see its UX section. -->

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
- Rule: the message is a dialog over the screen: title "Something went wrong", text "Reloading the app usually fixes it. Nothing was deleted. Text you typed stays on screen if you close this.", buttons Close and Reload.
- Rule: when Reload is tapped, the app reloads. It does not reload by itself, so text in an open form stays on screen to be copied.
- Rule: when Close is tapped (or Escape, Back, a tap outside), the dialog closes and the screen below is as it was.
- Rule: the screen below the message is not closed or changed by it: no data is deleted and play mode stays at its song; keys pressed while the message is open (the arrow keys of play mode) do not reach the screen.
- Rule: the message shows once per start of the app (a page load): given it is already shown and more errors happen, then it is not shown again and nothing piles up. Given the user reloads and the error happens again, then it shows again.
- Rule: only one of the two notices shows at a time, and the update notice wins: given *The app was updated.* ([install-offline.md](install-offline.md)) is shown, then no error message is added to it (the update is the cause, and its own button reloads the app); given the error message is shown and the update notice then appears, then the update notice takes its place.
- Rule: the message needs no network and nothing is sent anywhere; the log stays on the device. It shows at every screen size (320 px and up), in portrait and landscape. It covers the screen while open, and one tap (Close) gives the screen back.
- Rule: the update notice (a bar at the top) takes its own room: the screen moves down below it, so the bar covers none of the screen's buttons. It has only Reload (no Later): after the update the tab can neither read nor save, so only a reload makes it work again.
- Rule: a bug that is not an uncaught error (a screen that shows nothing) is not detected.

## UX and visual design

Tokens and components: [design guidelines](../design/guidelines.md).

**Page**

- Light and dark colors switch with the system setting right away, without a reload; the browser's own bar matches the page background in both themes.
- Fonts are self-hosted (see the guidelines); the page is readable in the fallback fonts before they load.

**Unexpected error message** *(M101, T-121)*

```
┌──────────────────────────┐
│ Songs (dimmed)           │
│ ...                      │
├──────────────────────────┤
│ Something went wrong     │  dialog title
│ Reloading the app        │
│ usually fixes it. Nothing│
│ was deleted. Text you    │
│ typed stays on screen if │
│ you close this.          │
│          (Close)(Reload) │  plain pill · accent pill
└──────────────────────────┘
```

- The dialog component of the guidelines (a sheet from the bottom on a phone, a centered card from 600 px): Close (plain pill, the safe choice with the focus) and Reload (accent pill).
- The update notice is the notice bar with Reload as an accent outline pill; the page moves down below it ([guidelines — Notice bar](../design/guidelines.md#notice-bar)).
- Chosen by the CEO from a clickable prototype of three variants (2026-12-11): **A** the notice bar with Reload, **B** the notice bar with *Copy log* and Reload, **C** a dialog. C was chosen: it is clear that something happened, and Close gives the screen back in one tap. A and B were rejected: a bar is easy to miss for an error, and *Copy log* would need the log kept in memory for a rare case. Found in the prototype: the notice bar covered the Add and More buttons of the Songs screen; it now moves the page down. A *Later* button on the update notice was rejected: the tab cannot work without a reload.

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

- **The boundary:** `logUncaughtErrors(afterLog)` in `ui/log.js` (ADR P-0007) keeps its one job, logging, and calls `afterLog` after each error; `main.js` passes `showErrorNotice`. `ui/log.js` does not import the notice.
- **`ui/error-notice.js`** shows the dialog once per start, with the shared dialog component (`components/dialog.js`, `ui/dialogs.js`), in its own holder at the end of `<body>`, so a screen's `closeDialogs()` does not close it; a change of address (Back) closes it, as Close. It shows nothing while the notice bar is there; `main.js` calls `closeErrorNotice()` before `showUpdateNotice()` on `onOutdated`.
- **The notice bar's room:** `ui/update-notice.js` sets `--notice-height` on the root (a ResizeObserver follows the bar); `body` gets that padding and the sticky `.stage-bar` and `.form-bar` that `top`.
- Tests ([which kind of test](../../harness/testing.md#which-kind-of-test)): one e2e flow `error-notice.spec.js` with steps (once per start, play mode keeps its song and keys, Close, Back, Reload); the update notice winning and the page moving down are checks in the existing tests of `update-notice.spec.js`, which got no new test. The logic is a flag and the wiring of browser events, so there is no unit to test apart from the page.

## Out of scope

- Accessibility work beyond good defaults: ARIA labels, screen reader support, high-contrast modes (CEO decision — audience is everyday musicians).
- User accounts, sync between devices, a backend.
- Translations of the UI (an idea in the inbox).
- Sending errors or logs anywhere, and detecting a bug that throws nothing.
- Install, offline and updates: see [install-offline.md](install-offline.md).

## Open questions

None.


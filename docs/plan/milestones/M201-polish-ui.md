# M201 — Polish the user interface

- **Status:** in-progress — the plan and the tasks are in the spec PR [#239](https://github.com/besnik/setlist/pull/239) (2026-12-15); merging it approves them. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** new sections [settings.md — Accent colour](../../product/specs/settings.md#accent-colour-m201) and [play-mode.md — Full screen](../../product/specs/play-mode.md#full-screen-m201); the look of the main screens goes into [songs.md](../../product/specs/songs.md), [setlists.md](../../product/specs/setlists.md) and the [design guidelines](../../product/design/guidelines.md) in each screen's task PR, after the CEO picks a prototype variant.
- **ADR:** none expected; a new icon set or font would be a CEO decision (a dependency or an asset).

## Goal

The app looks and feels more professional: consistent details, clear icons and a careful UX, so a friend who opens it for the first time trusts it as a finished product.

## Outline

Made a milestone by the CEO (2026-12-15):

- **An audit first:** the Design lead goes through every screen (song list, song view, edit, setlists, play mode, settings, sync, about, dialogs and messages) on a phone, a tablet and a laptop, in the light and the dark theme, and writes a short list of findings: inconsistencies, unclear icons, weak spacing and alignment, touch targets that are too small, missing states (empty, loading, error), unclear wording, animations.
- **Icons:** one consistent set (stroke, size, metaphors), each icon checked for meaning without a label; the app icon and the install screen.
- **Details:** spacing, type scale, colours and contrast (WCAG AA), focus and pressed states, transitions, safe areas on phones, the dark theme.
- **UX:** the number of taps for the common flows (find a song, build a setlist, start the play mode), the clarity of the messages, the first launch.
- **Accent colour choice (in, CEO 2026-12-15):** a setting in *Settings* so not everyone has to live with orange. The colours are already CSS custom properties in `app/styles/tokens.css`, so the setting only overrides `--color-accent` and its related tokens (a short list of tested colours, each checked for contrast in the light and the dark theme); the app icon stays fixed. A device preference, kept by *Reset data* like the theme.
- **Play mode in a short landscape window (in, CEO 2026-12-15):** a phone on its side shows only about 2–3 lines of the first screen today; the top bar and the play bar are hidden or made much smaller there, so more lines fit, and the actions stay one tap away.
- **Candidate from the [inbox](../inbox.md):** the *More* button position in the Song view header (T-082). The analysis decides.
- **Rules:** [design guidelines](../../product/design/) stay the source; they are updated with every decision. A look-only change needs no new e2e test; a changed flow does.
- **A check with real use:** the CEO tries the result on the phone he plays with, on a real gig-like session, before the milestone closes.

## Plan (CEO, 2026-12-15)

The outline above was narrowed when the milestone started:

- **Step by step, one main screen at a time.** Each main screen is its own task: the **Songs** screen, the **Song view**, the **Setlists** screens (the list and one setlist). The task session starts with a short audit of that one screen (screenshots on a phone, a tablet and a laptop, light and dark), then a clickable throwaway prototype with 2–3 variants of improvements; the CEO picks, the chosen look goes into the spec and the guidelines, and the same task builds it. The screens are done in this order, so what one decides (icons, spacing, header) carries over to the next.
- **No separate audit of the whole app first:** it is replaced by the audit at the start of each screen task, so the CEO sees and decides one screen at a time.
- **Out of the milestone:** the Settings screen, the About screen and the dialogs and messages — the CEO finds them good enough. They only follow a changed token or component (an icon, a spacing step) without their own redesign.
- **Icons:** our own inline SVG icons stay and are made consistent screen by screen; a ready-made icon set (a dependency or an asset licence) is proposed to the CEO only if our own icons turn out not to be enough.
- **Accent colour:** 5–6 tested colours, today's orange among them, each with a light and a dark shade.
- **Screenshots** of the audit are not committed (they go stale); they are attached to the task's PR as a preview.
- **Order:** T-150 Songs → T-151 Song view → T-152 Setlists → T-153 play mode in landscape → T-154 accent colour → T-155 app icon. T-153 and T-154 do not depend on the screens and may go earlier if the CEO wants.

## Questions for the analysis

Answered at the start (CEO, 2026-12-15): which findings — decided per screen with its prototype; a new icon set — only if needed; screenshots — not committed. Still open, each answered in its task:

- Landscape: answered in T-153 — a Full screen button that hides the bars in any window, remembered on the device (CEO, 2026-12-15; prototype variant D).
- Accent colour: which 5–6 colours (T-154, a prototype of swatches on the real screens).

## Depends on

- Nothing: it comes first in phase 2 (CEO, 2026-12-15), so the later milestones ([M211](M211-user-guide.md), [M212](M212-landing-page.md), [M213](M213-terms-and-privacy.md), [M214](M214-google-production.md)) are built on the polished design guidelines and icons. The guidelines in [docs/product/design/](../../product/design/) are updated with every decision, so new screens follow them from the start.

## Tasks

Approved by merging the spec PR. Every screen task ends with the CEO trying it on a phone; the milestone's check with real use (a gig-like session) comes before the close.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-150 | **Songs screen** polish — a short audit of the screen (phone, tablet, laptop; light and dark), then a prototype first (2–3 variants of improvements: header, search, rows, icons, spacing, empty and no-match states, the Add button); the CEO picks; the chosen look into [songs.md — Songs screen](../../product/specs/songs.md#songs-screen-m001) and the guidelines, then built (`styles/songs-screen.css`, the Songs screen module, shared components only where the guidelines change). A look-only change needs no new e2e test; a changed flow does | hard — open design choice (the look of a main screen), may change shared components | [songs.md — Song list](../../product/specs/songs.md#song-list), [Songs screen](../../product/specs/songs.md#songs-screen-m001) | done | [#240](https://github.com/besnik/setlist/pull/240) |
| T-151 | **Song view** polish — as T-150: audit, a prototype first (2–3 variants: the stage top bar, the song header with key and More, the sheet's spacing and chord colour, the transpose and video blocks), the CEO picks, spec and guidelines, built (`styles/song-screen.css`, `ui/stage.js` shared with play mode). The More button position was decided in T-082 and stays unless the CEO reopens it | hard — open design choice, shared stage components used by play mode | [songs.md — Song view screen](../../product/specs/songs.md#song-view-screen-m003) | done | [#241](https://github.com/besnik/setlist/pull/241) |
| T-152 | **Setlists screens** polish — as T-150, for the list of setlists and one setlist (and the Edit setlist and song picker screens only where they share the changed parts): audit, a prototype first (2–3 variants), the CEO picks, spec and guidelines, built (`styles/setlists-screen.css`, `setlist-screen.css`). The CEO chose the layout of variant B with the look of C (cards, no line under the top bars), and the Songs screen took the same card list (CEO, 2026-12-15). After trying the PR, a second prototype: the CEO kept the card list and the bottom bar (variant D2) with the key chip back, 90 px rows and a position column sized to the setlist (up to three digits) | hard — open design choice across two to four screens | [setlists.md](../../product/specs/setlists.md) | done | [#242](https://github.com/besnik/setlist/pull/242) |
| T-153 | **Play mode in a short landscape window** — the top bar and the play bar are hidden or made much smaller in a short window, so more lines of the song fit; the actions stay one tap away. A prototype first (2–3 variants: compact bars, bars that hide and come back with a tap, side bars), the CEO picks. The CEO chose variant D (2026-12-15): a **Full screen** button in the play mode top bar hides both bars in any window, small Previous / Next buttons, the position and the same toggle (with an accent ring) stay in the corners; on and off only by hand (the toggle, Escape); the choice is remembered on the device. Built in `styles/play-screen.css`, a new `ui/full-screen.js`, the play screen, the stage top bar and play bar components and `data/settings-repository.js`; a unit test of the stored choice and an e2e test of the flow | hard — open design choice, a new state of a stage screen | [play-mode.md — Full screen](../../product/specs/play-mode.md#full-screen-m201) | done | [#244](https://github.com/besnik/setlist/pull/244) |
| T-154 | **Accent colour setting** — the *Accent colour* setting in the Theme section of Settings; a prototype first (the candidate colours as swatches on the Songs screen, the Song view and play mode, light and dark), the CEO picks the 5–6 colours; built as the theme setting is: the stored choice (`data/settings-repository.js`), overriding the accent tokens (`styles/tokens.css`), the first picture without a flash (`theme-start.js`), applied at once (`ui/theme.js`). Unit test of the stored value; a step in the existing theme e2e test that a choice changes the colour and survives a reload (a new e2e test only if no such flow exists) | hard — touches the first-picture script and stored preferences | [settings.md — Accent colour](../../product/specs/settings.md#accent-colour-m201) | proposed | — |
| T-155 | **App icon and install screen** — check the app icon (all sizes, maskable on Android, iPhone home screen) and the name and colours shown when installing, against the look chosen in T-150–T-152; a prototype first (2–3 variants of the icon, or today's one kept); the CEO picks; new PNGs in `app/assets/icons/` and the manifest. Do after T-150–T-152 | standard — assets and the manifest, no app code | [install-offline.md — App icon and install](../../product/specs/install-offline.md#app-icon-and-install) | proposed | — |
| T-156 | **Denser list rows with a mouse** (CEO, 2026-12-16, after using T-152 on a computer): the card list rows are 86 px instead of 90 px when the device has a mouse or touchpad (`(hover: hover) and (pointer: fine)`), touch screens keep 90 px at any size. One media query overrides `--row-height` in `styles/tokens.css`; the setlist cards of the Setlists screen (still 64 px with 16 px padding) take `--row-height` and `--row-inset` too (the Play button 20 px from the right edge instead of 10, like the name from the left), so every list has one row height (CEO, same day); the guidelines, songs.md and setlists.md, the row-height check of the setlist e2e test and the service worker `VERSION` follow | standard — one token value under one media query, no new mechanism | [setlists.md — UX and visual design](../../product/specs/setlists.md#ux-and-visual-design) | done | [#245](https://github.com/besnik/setlist/pull/245) |

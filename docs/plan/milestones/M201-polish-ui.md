# M201 — Polish the user interface

- **Status:** done — closed 2026-12-16. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [settings.md — Accent colour](../../product/specs/settings.md#accent-colour-m201), [play-mode.md — Full screen](../../product/specs/play-mode.md#full-screen-m201), [songs.md — Full screen](../../product/specs/songs.md#song-view-m003) and the looks in [songs.md](../../product/specs/songs.md#ux-and-visual-design), [setlists.md](../../product/specs/setlists.md#ux-and-visual-design), [install-offline.md — App icon](../../product/specs/install-offline.md#app-icon-and-install) and the [design guidelines](../../product/design/guidelines.md).
- **ADR:** none (no new dependency or asset licence).

## Goal

The app looks and feels more professional: consistent details, clear icons and a careful UX, so a friend who opens it for the first time trusts it as a finished product.

## Try it

Open the Songs screen, a song, the Setlists screens and play mode on a phone and a computer, in the light and the dark theme. In play mode or a song's More menu, turn on *Full screen*. In Settings → Theme, choose another *Accent colour*. Install the app to see the new icon.

## Scope

The three main screens (Songs, Song view, Setlists) polished one at a time from prototypes, full screen in play mode and the Song view, an accent colour setting and a new app icon.

## Key decisions

- **One main screen at a time** (CEO, 2026-12-15): each screen task starts with a short audit of that screen and a clickable throwaway prototype of 2–3 variants; the CEO picks, the chosen look goes into the spec and the guidelines, and the same task builds it. No separate audit of the whole app first.
- **Out of the milestone** (CEO, 2026-12-15): the Settings and About screens and the dialogs and messages get no redesign of their own; they only follow a changed token or component.
- **Icons** (CEO, 2026-12-15): our own inline SVG icons stay, made consistent screen by screen; a ready-made icon set (a dependency or an asset licence) only if ours are not enough — it was not needed.
- **Screenshots** of the audits are not committed (they go stale); they are attached to the task's PR.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-150 | **Songs screen** polish: from a prototype of three variants the CEO chose a compact top bar (heading and count on one line, Add and More beside them), the search count "3 of 42", the underlined match and the empty songbook with actions. Look-only change plus unit tests of the count and the match. | hard — open design choice | [songs.md — Songs screen](../../product/specs/songs.md#songs-screen-m001) | done | [#240](https://github.com/besnik/setlist/pull/240) |
| T-151 | **Song view** polish: the CEO chose the grouped stage top bar (shared with play mode) and one header row with the key chip and a small "+ Setlist" pill; the video block at most 360 px wide. Unit and e2e tests of the stage parts updated. | hard — open design choice, shared stage components | [songs.md — Song view screen](../../product/specs/songs.md#song-view-screen-m003) | done | [#241](https://github.com/besnik/setlist/pull/241) |
| T-152 | **Setlists screens** polish: from two prototypes the CEO chose "play first" (a Play button on each setlist card, Play and Add songs in a bottom bar) with the card list for every song list (the Songs screen took it too), the key chip back, taller rows and a position column sized to the setlist. Unit and e2e tests of the four screens. | hard — open design choice across four screens | [setlists.md](../../product/specs/setlists.md) | done | [#242](https://github.com/besnik/setlist/pull/242) |
| T-153 | **Full screen in play mode**: from four variants the CEO chose (2026-12-15) a Full screen toggle that hides both bars in any window, with small Previous / Next buttons and the position in the corners; only by hand (the toggle, Escape); remembered on the device. Unit test of the stored choice, an e2e test of the flow. | hard — a new state of a stage screen | [play-mode.md — Full screen](../../product/specs/play-mode.md#full-screen-m201) | done | [#244](https://github.com/besnik/setlist/pull/244) |
| T-154 | **Accent colour setting**: ten colours chosen by the CEO from a prototype (2026-12-16) — six of one colour and four pairs that blend on filled buttons — picked from round swatches, applied at once and in the first picture. Unit tests of the stored value and of the contrast of every colour; a step in the theme e2e test. | hard — first-picture script and stored preferences | [settings.md — Accent colour](../../product/specs/settings.md#accent-colour-m201) | done | [#249](https://github.com/besnik/setlist/pull/249) |
| T-155 | **App icon**: from four variants the CEO chose (2026-12-16) the same "S" on a diagonal blend of orange, like the filled accent buttons; it stays orange whatever the accent colour. New PNGs and the manifest. | standard — assets and the manifest | [install-offline.md — App icon and install](../../product/specs/install-offline.md#app-icon-and-install) | done | [#250](https://github.com/besnik/setlist/pull/250) |
| T-156 | **One row height, lower with a mouse** (CEO, 2026-12-16): one `--row-height` token for every list (song rows and setlist cards), a little lower with a mouse or touchpad than on a touch screen. The row-height check of the setlist e2e test follows. | standard — one token under one media query | [setlists.md — UX and visual design](../../product/specs/setlists.md#ux-and-visual-design) | done | [#245](https://github.com/besnik/setlist/pull/245) |
| T-157 | **Full screen in the Song view** (CEO, 2026-12-16): the *Full screen* item in the More menu, only the corner toggle in full screen, Escape leaves it first, its own remembered choice; the full screen module and its styles generalized to both stage screens. Unit test of the stored choice, the flow as e2e steps. | hard — refactoring of a shared part | [songs.md — Song view](../../product/specs/songs.md#song-view-m003) | done | [#247](https://github.com/besnik/setlist/pull/247) |

## Architecture review

Engineering lead, 2026-12-16: the full screen module and the accent colour fit `ARCHITECTURE.md`; one new e2e file for one new flow. Fixed in the close PR: the position text `3 / 12` was formatted in three places, now one `positionText` in `components/play-bar.js`. Proposed: split `styles/components.css` (~1930 lines) by area — cleanup task T-159 in [M202](M202-import-testing.md), a [tech-debt](../tech-debt.md) entry. The Export songs screen still had the old rows: task T-160 in M202 (CEO).

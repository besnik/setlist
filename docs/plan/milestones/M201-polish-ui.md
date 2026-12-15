# M201 — Polish the user interface

- **Status:** not started — only the outline is written (CEO, 2026-12-15). **Phase 2** (friends; [roadmap](../roadmap.md#phases)). The analysis, the spec changes and the tasks are made when the milestone starts.
- **Spec:** changes to the screen specs in [docs/product/specs/](../../product/specs/) where a detail changes.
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

## Questions for the analysis

- Which findings are worth the cost, and which are left for later (the list is ordered by effect on a new user)?
- Landscape: what is hidden and how it comes back (a tap on the text, a swipe), and does the play bar keep Previous and Next reachable by thumb?
- Accent colour: how many colours, and are two sets needed for the light and the dark theme?
- Does a new icon set need a dependency or an asset licence (a CEO decision)?
- Is a screenshot of every screen kept as a reference (not committed as test fixtures that go stale)?

## Depends on

- Nothing: it comes first in phase 2 (CEO, 2026-12-15), so the later milestones ([M211](M211-user-guide.md), [M212](M212-landing-page.md), [M213](M213-terms-and-privacy.md), [M214](M214-google-production.md)) are built on the polished design guidelines and icons. The guidelines in [docs/product/design/](../../product/design/) are updated with every decision, so new screens follow them from the start.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|

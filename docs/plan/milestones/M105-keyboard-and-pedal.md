# M105 — Keyboard and foot pedal on stage

- **Status:** not started — only the rough outline is written (CEO, 2026-12-23). The analysis, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet. It changes [play-mode.md](../../product/specs/play-mode.md), [setlists.md](../../product/specs/setlists.md) and, for the follow key, [live-room.md](../../product/specs/live-room.md#following-in-play-mode-m300-planned).
- **ADR:** not expected, unless the analysis finds a reason for one (for example Web MIDI support, which would be a new layer).
- **Order:** **Phase 1** (the CEO's own use on gigs; [roadmap](../roadmap.md#phases)). Its follow-key part depends on [M300](M300-live-room.md) (in progress), so it starts after M300 is done, or that part is split off.

## Goal

A guitarist plays a whole gig with a foot pedal that sends keys: the next and the previous song in play mode, back to the setlist, the choice of another song with the arrows, and its start with one key. No hands needed on the phone.

## Outline

Rough ideas from chat (CEO, 2026-12-23), not yet decided:

- **Play mode:** the arrow keys stay Next and Previous. A second key for each (for example PageDown and PageUp, which many pedals send) may be added; the browser's own scrolling must not move the page.
- **Back to the setlist:** Escape already leaves play mode for the setlist (play-mode spec). Nothing new is needed, but it is part of the pedal's key set.
- **Setlist screen:** the up and down arrows move the keyboard focus from song to song; the focused row scrolls into view. The arrows left and right may do the same, so a pedal with two buttons is enough. After coming back from play mode the focus starts on the song that was being played.
- **Start:** Enter on the focused song starts play mode at that song, as a tap on the row does.
- **Follow in a live room:** a key for the Follow button, for a member who has stepped off the room's order (live-room spec, *Following in play mode*).
- **A list of keys:** the keys are written down in one place for the user (the guide, possibly a short line in Settings).

## Questions for the analysis

- Which keys does a real foot pedal send? Test with the CEO's pedal first, before the mapping is fixed.
- Should the arrows left and right also move on the setlist screen, or only up and down?
- Which key starts the song from the list, and which one follows the room? Enter is clicked by a focused button, so a key that clicks nothing may be better for the follow part.
- Does the set of keys fit in the guide (M211), and is a list of keys needed in the app at all?
- Do the keys work on a phone with a Bluetooth keyboard, not only on a computer?

## Depends on

- [M300](M300-live-room.md) for the follow key.
- The inbox line about page-turner pedals moves here.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|

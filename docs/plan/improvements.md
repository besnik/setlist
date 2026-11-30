# Improvements

Small changes that belong to no milestone: UX polish, bug fixes and small changes of behavior, usually found by the CEO while using the app. This list is never closed and never compacted; one row per task is the record, the specs say what is true now, and the PR holds the details.

- Planned with the `new-feature` skill in 🟢 small mode: the spec change and the task row are approved in one chat message, then one PR holds the code, the spec and the row set to `done`.
- **Too big for this list** — a new screen, several tasks or an open design question: it goes into the scope of a milestone (the next one, or a new one); the GM proposes, the CEO decides.
- **After** is the last `done` milestone when the row was added: it tells which specs and code the change was made against. The date is in the PR.
- IDs, statuses, difficulty and reviews follow the [task rules](README.md#tasks).

| ID | Task | Difficulty | Spec | After | Status | PR |
|---|---|---|---|---|---|---|
| T-064 | Remove the Play button from the Songs screen: only a setlist is played (the song list has no order worth playing). Gone: the button, the `#/play/songs` addresses (an old one shows the Songs screen), the song list queue in the play screen, its e2e and unit tests; specs, guidelines and ARCHITECTURE.md updated | standard — removes code, the setlist play mode unchanged | [Start](../product-specs/play-mode.md#start-m7), [Song list](../product-specs/songs.md#song-list) | M7 | done | [#99](https://github.com/besnik/setlist/pull/99) |
| T-065 | Search no longer looks into the key: only the title and the artist (a one-letter search such as `G` found every song with a `g` in its title; a filter by key may come later as its own control). Placeholder is "Search title, artist"; specs, prototype reference, tests and the service worker version updated | standard — removes one condition in a shared function, UI text unchanged otherwise | [Search](../product-specs/songs.md#search), [Choose songs](../product-specs/setlists.md#choose-songs-song-picker) | M7 | done | [#100](https://github.com/besnik/setlist/pull/100) |
| T-066 | Move the Add to setlist button of the Song view from the end of the song to the song header (below the artist and the key, above the text), a plain pill with the plus; the stage top bar stays as it is (a fifth stage button does not fit a 320 px phone). `stage-song.js` takes optional header actions (none in play mode), `song-view.js` fills them; CSS, tests, specs and the service worker version updated | standard — moves one button, a small optional parameter of a shared component | [Add to setlist from a song](../product-specs/setlists.md#add-to-setlist-from-a-song) | M7 | done | [#102](https://github.com/besnik/setlist/pull/102) |

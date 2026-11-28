# Tech debt

Known shortcuts, workarounds and issues we chose to fix later. Add an entry whenever you take a shortcut; remove it in the PR that fixes it.

| Area | Debt | Why it exists | Added |
|---|---|---|---|
| Check (`tools/check.js`) | Rule 5 (files loaded by HTML and CSS) does not read `srcset` or imports inside inline `<script>` blocks | Neither is used yet; add when the first responsive image or inline module appears | 2026-11-24 |
| Search (`domain/songs.js`) | Letters with no accent to strip (ł, ø, ß, đ) do not fold, so `l` does not find `ł` | Slovak and Czech letters fold correctly; add a mapping when songs in other languages need it | 2026-11-24 |
| Screen lock (`ui/wake-lock.js`) | A lock the browser releases while the page stays visible (e.g. battery saver on some Android browsers) is not requested again until the next app switch | The spec does not cover it; fix by listening to the lock's `release` event (a few lines) if the CEO sees the screen turn off on stage | 2026-11-26 |
| ChordPro sheet (`ui/components/chordpro-sheet.js`) | When the first word of a section is wider than the whole line (it wraps between its pieces), the section mark sits level with the last row of that word instead of the first | The mark is aligned by baseline, and a wrapped word's baseline is its last row; such a word is very rare (no sample song has one). Fix with a grid for marked lines if a real song shows it | 2026-11-27 |
| Outdated storage (`data/database.js`, `ui/router.js`) | After the notice "The app was updated.", opening another screen fails to load its data: the old screen stays and the error is logged as uncaught | The notice asks to reload and nothing else works without storage; a screen-level message is not in the spec. The bar also covers the top bar of a screen (fixed, per the design), so Save and Cancel of an open form are not reachable by touch — they would fail anyway. Fix if the CEO finds it confusing | 2026-11-28 |
| Song view closing (`ui/screens/song-screen.js`) | × goes back only when the Song view was opened from the Songs screen, otherwise it goes to the Songs screen | Design note for M6: when songs open from a setlist, the rule becomes "opened from any screen of the app → back" (one line); not needed before | 2026-11-26 |

# Feature costs

How much AI work each feature took. The CEO uses this to see where the budget goes and to tune the harness.
One row per feature here; the step-by-step breakdown lives in one file per feature in [details/](details/) — click the feature name.

| Feature | Description | Mode | PR | Lead tokens | Lead time | CEO stops | QA findings (blocking / other) |
|---|---|---|---|---|---|---|---|
| [Hello page (trial)](details/hello-page-trial.md) | Static sample view of a setlist (HTML + CSS) to test the harness | small | [#5](https://github.com/besnik/setlist/pull/5) | 282,794 | 10:32 | 4 | 4 / 6 |
| [Gig mode (trial)](details/gig-mode-trial.md)* | Static gig mode screen (HTML + CSS) to test the harness after its improvements | small | [#10](https://github.com/besnik/setlist/pull/10) | 83,112 | 0:49 | 1 | 0 / 4 |
| [MVP plan](details/mvp-plan.md)* | MVP milestones, architecture and tooling ADRs, M1 specs and tasks | big (spec PR) | [#14](https://github.com/besnik/setlist/pull/14) | 92,953 | 1:09 | 3 | — (engineering review: 2 / 13) |
| [M1 — Foundation and song list](details/m1-foundation-song-list.md) | Design foundation, project skeleton and tooling, deployment, app shell, safe rendering, song list | big (task PRs) | [#15](https://github.com/besnik/setlist/pull/15), [#16](https://github.com/besnik/setlist/pull/16), [#19](https://github.com/besnik/setlist/pull/19), [#23](https://github.com/besnik/setlist/pull/23), [#25](https://github.com/besnik/setlist/pull/25) | 528,643 | 14:28 | 0 | 3 / 29 (so far) |
| [M2 spec — Install and offline](details/m2-spec.md)* | Spec of install, offline and updates, tasks T-021–T-023 | big (spec PR) | [#30](https://github.com/besnik/setlist/pull/30) | 94,316 | 1:34 | 0 | 2 / 10 |
| [M3 spec — Song view](details/m3-spec.md)* | Spec of the song view, tasks T-024–T-027 | big (spec PR) | [#36](https://github.com/besnik/setlist/pull/36) | 95,312 | 1:36 | 1 | 1 / 8 |
| [M3 — Song view](details/m3-song-view.md)* | Song view tasks T-024–T-027 | big (task PRs) | [#41](https://github.com/besnik/setlist/pull/41), [#42](https://github.com/besnik/setlist/pull/42) | 359,062 | 2:37 | 0 | 0 / 2 (architecture checks: 0 / 6; milestone check: 3 cleanup tasks) |
| [Error handling and logging](details/error-handling-logging.md) | Rules, ADR P-0007, app log, narrowed catches, check rules (T-031) | small (task PR) | [#44](https://github.com/besnik/setlist/pull/44) | 100,357 | 1:29 | 1 | 1 / 4 |
| [M4 spec — Song format](details/m4-spec.md)* | ADR P-0008, song format spec (plain and ChordPro, notation, source line), tasks T-033–T-037 | big (spec PR) | [#47](https://github.com/besnik/setlist/pull/47) | 36,033 | 0:46 | 4 | 2 / 6 |
| [M4 — Song format](details/m4-song-format.md)* | Song format tasks T-033–T-037 | big (task PRs) | [#48](https://github.com/besnik/setlist/pull/48), [#51](https://github.com/besnik/setlist/pull/51), [#52](https://github.com/besnik/setlist/pull/52), [#53](https://github.com/besnik/setlist/pull/53), [#54](https://github.com/besnik/setlist/pull/54) | 168,622 | 2:38 | 0 | 1 / 6 (milestone check: 0 new cleanup tasks, 1 tech-debt note) |
| [M5 spec — Manage songs](details/m5-spec.md)* | ADR P-0009 (IndexedDB), manage songs spec (form, help, add, edit, delete, unsaved changes, security), M5 components, tasks T-039–T-047 | big (spec PR) | [#57](https://github.com/besnik/setlist/pull/57) | 53,583 | 1:25 | 0 | 2 / 9 |
| [M5 — Manage songs](details/m5-manage-songs.md) | Manage songs tasks T-039–T-049 and the M5 close (rows for tasks whose PRs used leads) | big (task PRs) | [#64](https://github.com/besnik/setlist/pull/64), [#65](https://github.com/besnik/setlist/pull/65), [#66](https://github.com/besnik/setlist/pull/66), [#67](https://github.com/besnik/setlist/pull/67), [#70](https://github.com/besnik/setlist/pull/70), [#71](https://github.com/besnik/setlist/pull/71), [#73](https://github.com/besnik/setlist/pull/73), [#74](https://github.com/besnik/setlist/pull/74), M5 close | 405,249 | 8:31 | 0 | 1 / 35 (milestone check: 0 new cleanup tasks, 1 tech-debt entry) |
| [M6 spec — Setlists](details/m6-spec.md)* | Setlists spec (navigation, setlists, Edit setlist screen, song picker, add to setlist, sample setlist, storage), M6 components, tasks T-050–T-056 | big (spec PR) | [#80](https://github.com/besnik/setlist/pull/80) | 31,915 | 0:19 | 1 | 2 / 9 |
| [M6 — Setlists](details/m6-setlists.md) | Setlists tasks T-050–T-056 and the M6 close (rows for tasks whose PRs used leads) | big (task PRs) | [#81](https://github.com/besnik/setlist/pull/81), [#82](https://github.com/besnik/setlist/pull/82), [#83](https://github.com/besnik/setlist/pull/83), [#84](https://github.com/besnik/setlist/pull/84), [#85](https://github.com/besnik/setlist/pull/85), [#86](https://github.com/besnik/setlist/pull/86), [#87](https://github.com/besnik/setlist/pull/87), M6 close | 381,792 | 8:00 | 0 | 1 / 24 (milestone check: 1 new cleanup task proposed) |
| [M7 spec — Play mode](details/m7-spec.md) | Play mode spec (start, queue and addresses, previous / next, swipe, close, edit and delete), play bar, tasks T-058–T-063 | big (spec PR) | [#89](https://github.com/besnik/setlist/pull/89) | 45,965 | 1:00 | 1 | 3 / 10 |
| [M7 — Play mode](details/m7-play-mode.md) | Play mode tasks T-058–T-063, the cleanup tasks T-029, T-057 and the M7 close (rows for tasks whose PRs used leads) | big (task PRs) | [#90](https://github.com/besnik/setlist/pull/90), [#91](https://github.com/besnik/setlist/pull/91), [#93](https://github.com/besnik/setlist/pull/93), [#94](https://github.com/besnik/setlist/pull/94), [#95](https://github.com/besnik/setlist/pull/95), M7 close | 302,465 | 6:20 | 0 | 2 / 23 (milestone check: 0 new cleanup tasks) |
| [M8 spec — Import and export](details/m8-spec.md)* | Import and export spec (More menu, Setlist file and ADR P-0010, backup, exports, import with matching and conflicts), tasks T-070–T-079 | big (spec PR) | [#108](https://github.com/besnik/setlist/pull/108) | 47,142 | 1:06 | 4 | 2 / 8 |
| [M8 — Import and export](details/m8-import-export.md) | T-064 (the Play button removed from the Songs screen), T-070 (the Setlist file), T-071 (the import plan), T-073 (import without conflicts), T-079 (import conflicts), T-075 (the Export songs screen), T-076 (export of a song and a setlist) and the M8 close (rows for tasks whose PRs used leads) | big (task PRs) | [#99](https://github.com/besnik/setlist/pull/99), [#110](https://github.com/besnik/setlist/pull/110), [#113](https://github.com/besnik/setlist/pull/113), [#116](https://github.com/besnik/setlist/pull/116), [#117](https://github.com/besnik/setlist/pull/117), [#118](https://github.com/besnik/setlist/pull/118), [#119](https://github.com/besnik/setlist/pull/119), M8 close | 410,119 | 11:47 | 0 | 0 / 24 (milestone check: 0 new cleanup tasks) |
| [CI: check only on markdown-only pull requests](details/ci-markdown-only-check.md)* | A pull request that changes only markdown files runs only the check in CI (ADR P-0005 amended) | small (harness PR) | [#122](https://github.com/besnik/setlist/pull/122) | 18,979 | 0:24 | 0 | 0 / 1 |
| [T-081 — Export setlists](details/t-081-export-setlists.md)* | Export setlists… on the Setlists screen: a screen to choose setlists, the file with them and their songs | small (task PR) | [#125](https://github.com/besnik/setlist/pull/125) | 48,738 | 0:38 | 1 | 0 / 5 |
| [T-086 — Continue in play mode](details/t-086-continue-in-play-mode.md)* | Play mode remembers the song a setlist was left at; Continue on the Setlist screen | small (task PR) | [#131](https://github.com/besnik/setlist/pull/131) | 39,745 | 0:26 | 1 | 1 / 4 |
| [T-087 — Settings screen](details/t-087-settings-screen.md)* | Settings… in the More menus of the Songs and Setlists screens opens the Settings screen (back button, heading, Data section) | big (task PR) | [#138](https://github.com/besnik/setlist/pull/138) | 36,876 | 1:45 | 0 | 1 / 3 |
| [M9 spec — Settings and data](details/m9-spec.md)* | Settings spec (Settings screen, Reset data back to the samples), tasks T-087, T-090 | big (spec PR) | [#137](https://github.com/besnik/setlist/pull/137) | 44,595 | 0:55 | 0 | 2 / 6 |
| [T-090 — Reset data](details/t-090-reset-data.md)* | Reset data… on the Settings screen: back to the sample songs and setlist after a question; forgets play mode's places, keeps the font size | big (task PR) | [#139](https://github.com/besnik/setlist/pull/139) | 103,013 | 0:48 | 0 | 0 / 4 |
| [M9 close](details/m9-close.md) | Architecture check, statuses, compaction of the M9 spec and milestone notes | big (close PR) | [#140](https://github.com/besnik/setlist/pull/140) | 94,887 | 1:24 | 0 | 0 / 2 (milestone check: 0 new cleanup tasks) |
| [T-093 — Columns on a wide screen](details/t-093-columns-on-a-wide-screen.md) | Song view and play mode in several columns on a wide screen: Columns toggle, count from the window, font size and longest line, blocks never split | small (task PR) | [#146](https://github.com/besnik/setlist/pull/146) | 43,645 | 2:26 | 2 | 0 / 3 |
| [T-098 spec — Transposition](details/t-098-transposition-spec.md)* | Analysis, clickable prototype and spec of song transposition (−1 / +1 in a panel from the key chip, stored shift, key table), tasks T-099, T-100 | big (spec PR) | [#150](https://github.com/besnik/setlist/pull/150) | 37,837 | 1:20 | 5 | 0 / 10 |
| [T-099 — Chord model and transposer](details/t-099-chord-model-transposer.md) | Part 1 of transposition: one chord pattern (`chord-name.js`) and the transposer (`transpose.js`) as pure modules with unit tests | small (task PR) | [#151](https://github.com/besnik/setlist/pull/151) | 38,067 | 0:31 | 0 | 0 / 3 |
| [T-100 — Transpose in the Song view and play mode](details/t-100-transpose-song-view.md) | Part 2 of transposition: the stored `transpose` field, the key chip button and the transpose panel in the Song view and play mode, transposed sheets | small (task PR) | [#152](https://github.com/besnik/setlist/pull/152) | 40,947 | 0:49 | 0 | 1 / 5 |

Lead tokens count every token a lead read, and most of them are cheap cache reads, so they are **not a price** — compare them only with each other. The real price is in the session costs below. In the detail files, GM steps show `n/a`.

## Session costs

What a whole session cost (the main session and its leads together), at list prices in USD. The source is `total_cost_usd` in the session's last `result` event (session tools: `list_events` with kinds `result`); it is cumulative for the session. Filled in at each cost review, not in every session — reading the numbers costs tokens too.

| Date | Session | PRs | Leads | Model tier | USD | Note |
|---|---|---|---|---|---|---|
| 2026-11-26 | M2 spec | [#30](https://github.com/besnik/setlist/pull/30) | 1 QA | strong | 3.04 | |
| 2026-11-26 | M2: T-021, T-022 | [#31](https://github.com/besnik/setlist/pull/31), [#32](https://github.com/besnik/setlist/pull/32), [#33](https://github.com/besnik/setlist/pull/33), [#34](https://github.com/besnik/setlist/pull/34) | 0 | strong | 4.24 | |
| 2026-11-26 | M2: T-023 | [#35](https://github.com/besnik/setlist/pull/35) | 0 | strong | 1.68 | ended with an M3 overview |
| 2026-11-26 | M3 spec | [#36](https://github.com/besnik/setlist/pull/36), [#38](https://github.com/besnik/setlist/pull/38) | 1 QA | strong | 2.89 | |
| 2026-11-26 | M3: T-024 | [#37](https://github.com/besnik/setlist/pull/37) | 0 | strong | 7.49 | a build-tool discussion in the same session; context grew to ~245k tokens |
| 2026-11-26 | M3: T-025 | [#40](https://github.com/besnik/setlist/pull/40) | 0 | strong | 1.49 | |
| 2026-11-26 | M3: T-026 | [#41](https://github.com/besnik/setlist/pull/41) | 1 architecture check | strong | 2.89 | |
| 2026-11-26 | M3: T-027, M3 close, T-031 | [#42](https://github.com/besnik/setlist/pull/42), [#43](https://github.com/besnik/setlist/pull/43), [#44](https://github.com/besnik/setlist/pull/44) | 2 architecture checks, 2 QA | strong | 8.20 | three topics in one session |

**Cost review 2026-11-27:** the main session is most of the cost — every tool call re-reads the whole context (in the $8.20 session, cache reads alone were $3.68). Changes made: [Reviews](../../harness/operating-model.md#reviews) run by the kind of change, leads on fixed model tiers ([.claude/models.md](../../../.claude/models.md)) with fewer tools, short sessions, no PR watching unless asked (T-032).

\* Marks a feature prepared mainly by the GM (light feature): its lead numbers cover only the delegated parts, usually QA.

## How to record (GM)

- **After every lead run:** add a row to the feature's file `details/<feature>.md` (create it from an existing one) with the numbers the Agent tool reports when the lead finishes: tokens, duration, tool uses. Model = the lead's tier from [.claude/models.md](../../../.claude/models.md).
- **At the end of the feature:** add or update its row in the table above.
  - Lead tokens and lead time are the sums from the feature file.
  - CEO stops = how many times the work waited for the CEO.
  - QA findings are taken from the QA lead's report.
- **What drove cost:** one or two sentences in the feature file, so they can be turned into harness improvements.
- **At a cost review:** add the sessions since the last review to *Session costs* — for a task session, put its difficulty mark (`hard` / `standard`) into *Note* — then check whether the marks were right ([task difficulty](../../harness/operating-model.md#task-difficulty)) and propose harness changes.
- Never write numbers that were not measured.

# T-151 — Song view polish

- **Description:** Audit of the Song view, a clickable prototype of 3 variants (and B2 with tags), the chosen look (variant B: a grouped top bar with More, one header row with the key and "+ Setlist", a lighter transpose panel; the video block kept, at most 360 px wide, centered under the columns) in the spec, the guidelines and the code; the place for song tags prepared for M203.
- **PR:** [#241](https://github.com/besnik/setlist/pull/241)
- **Date:** 2026-12-15

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Audit, prototype, spec, build | GM | n/a | n/a | n/a | n/a | not measured; 2 CEO stops (the key chip with an arrow and no "Key" label, Add to setlist in C; then B and a B2 variant with tags, 3 tags shown); 2 review changes (the video block back to its title and box, at most 480 then 360 px wide, centered under the columns) |
| Light QA and structure questions | qa-lead | standard | 41,235 | 0:49 | 15 | 0 blocking, 0 should fix, 2 nits — both addressed (the title logic only reads the layout on scroll; the · only when something follows the artist) |
| **Total** | | | **41,235** | **0:49** | **15** | |

## What drove cost

- The audit and the prototype were built by the GM in the task session (screenshots in the scratch space, one published page with three versions), with no Design lead run.
- The shared stage components (top bar, song header, key chip, video block) changed many existing tests: 6 unit and 9 e2e spec files updated, 1 new e2e test.

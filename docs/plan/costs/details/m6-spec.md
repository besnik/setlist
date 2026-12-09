# M006 spec — Setlists

- **Description:** The setlists spec (navigation, Setlists screen, create, setlist, Edit setlist screen, song picker, add to setlist from a song, deleting a song, sample setlist, storage), its design and the M006 components in the guidelines, the search kept as its own module (CEO), tasks T-050–T-056.
- **PR:** [#80](https://github.com/besnik/setlist/pull/80)
- **Date:** 2026-11-29

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 1 CEO stop (8 questions answered at once) |
| Light QA of the spec | qa-lead | standard | 31,915 | 0:19 | 4 | 2 blocking, 9 other — all addressed |
| **Total** | | | **31,915** | **0:19** | **4** | |

## What drove cost

- Both blocking findings were again about history and origin (Edit and Delete of a song opened from a setlist). Screens that open other screens need a rule for every way back; worth a line in the `new-feature` design step.

# M13 spec — Gig-ready

- **Description:** Spec and tasks T-121–T-125: a message on an unexpected error, the backup reminder, the theme setting, printing a song, About and feedback.
- **PR:** [#190](https://github.com/besnik/setlist/pull/190)
- **Date:** 2026-12-08

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 3 CEO stops (the questions on the error message and the reminder, the extra tasks, the About idea); prototypes left to the task sessions |
| Light QA of the spec | qa-lead | standard | 37,615 | 0:25 | 4 | 0 blocking, 8 should fix, 4 nits — all addressed |
| **Total** | | | **37,615** | **0:25** | **4** | |

## What drove cost

- The findings were gaps in edge cases (the reference time of the reminder, the first picture without a flash under the CSP) and old specs that still described what the new sections change (the version line, the theme note in the guidelines). When a spec changes a rule, grep for the old rule in every spec and the design guidelines before QA.

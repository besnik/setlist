# M300 spec — Live room

- **Mode:** big (spec PR, M300)
- **PR:** [#313](https://github.com/besnik/setlist/pull/313)
- **Date:** 2026-12-20

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, prototype Worker, spec, ADR P-0016, tasks | GM | n/a | n/a | n/a | n/a | not measured; over several sessions |
| Light QA (spec PR) | qa-lead | standard | 53,914 | 1:02 | 5 | 2 blocking, 9 other — all fixed but 1 (a golden principle, to the inbox) |
| **Total** | | | **53,914** | **1:02** | **5** | |

## What drove cost

- The analysis and the throwaway prototype (a Worker on Cloudflare, tried on phones) ran in earlier sessions; this session read the prototype's code for the limits and the protocol and wrote the spec.
- QA found real gaps between the new feature and existing specs (Reset data, play mode's queue and addresses) and in security (tokens in addresses).

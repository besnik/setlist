# CEO guide

A one-page cheat sheet for the owner: how to drive the virtual company without remembering every rule.
Kept up to date by the GM whenever the way we work changes.

## Where to look

| What | Where |
|---|---|
| Overall progress | [docs/plan/roadmap.md](../plan/roadmap.md) — milestones grouped in phases; a milestone ID is `M` + the phase digit + two digits of order (`M101` = the first of phase 1) |
| Current tasks | [docs/plan/milestones/](../plan/milestones/) |
| Small changes outside milestones | [docs/plan/improvements.md](../plan/improvements.md) — open tasks on top, recently closed ones below; older ones in the [archive](../plan/improvements-archive.md) (ask to move them there from time to time) |
| What the app does | [docs/product/specs/](../product/specs/) |
| Why something was decided | [harness decisions](decisions/harness-decisions.md) (how we work), [product decisions](../product/decisions/product-decisions.md) (the app) |
| Known shortcuts | [docs/plan/tech-debt.md](../plan/tech-debt.md) |
| What each feature cost (tokens, time per step) | [docs/plan/costs/](../plan/costs/) |
| Ideas for later | [docs/plan/inbox.md](../plan/inbox.md) |
| All rules for agents | [AGENTS.md](../../AGENTS.md) |

## Starting work — what to write in chat

You can write in Slovak; these are example openers.

| Situation | Write |
|---|---|
| New feature or milestone | "Use the `new-feature` skill: chcem …" |
| Want to try ideas first | "Use the `new-feature` skill: chcem …, najprv prototyp." — the GM builds clickable variants in the same session, sends a private link (opens on a phone too) and screenshots; you pick one |
| New screen, new element or changed layout | No need to ask: the GM always builds a clickable prototype with 2–3 variants and you pick one. In a milestone it is built in the session of the task that builds that UI (opener e.g. „Pokračuj v M007: začni T-120.“), not while planning the milestone — the task says *prototype first* |
| Prefer to build the prototype yourself | Add "prototyp urobím sám v samostatnej session" — the GM writes a kickoff prompt; when done, upload `intake.md` + `final.html` (or a zip) and write "Use the `new-feature` skill: intake prototypu …" |
| Continue unfinished work | "Pokračuj tam, kde sme skončili." — the agent checks open PRs and in-progress tasks |
| Small change outside milestones (UX, behavior, polish) | "Chcem …" — the GM routes it on its own; add *as an improvement* (or *ako improvement, mimo milestone*) to force this path: the GM plans it in small mode, records the task in `improvements.md` and does it in one PR. If it is too big, the GM says so and proposes a milestone instead |
| Bug in the app | "Našiel som chybu: … (čo som robil, čo som čakal, čo sa stalo)" — skill `fix-bug`: if the app breaks its spec, your report is the approval and the GM fixes it right away (failing test first) and records it in `improvements.md`; it stops and asks only if the spec must change, the fix is hard, or there are several ways to fix it. If the app does what the spec says and you want it different, it is a change: the GM says so and plans it with `new-feature` as an improvement |
| Technical decision needed | "Priprav ADR na …" (skill `new-adr`) |
| Idea for later | "Zapíš do inboxu: …" |
| Milestone finished (all its PRs merged) | "Uzavri M<ID>." (e.g. "Uzavri M101.") (skill `close-milestone`) |
| Try a pull request before merging | "Ukáž mi PR <číslo>." (skill `preview-pr`): in a cloud session you get the link to its published preview, in a **local** session in the `setlist` folder the app runs on your computer |
| Live room: a band's key, live rooms, statistics | "Vytvor kľúč pre kapelu.", "Zruš kľúč K-008.", "Ktoré miestnosti sú živé?" … (skill `live-room-admin`; [Live room](#live-room)) |
| How much Setlist is used | "Ukáž štatistiky." … (skill `usage-stats`; [Usage statistics](#usage-statistics), also where to look in Cloudflare) |
| Change to how we work, or feedback that should become a rule | "Uprav harness: …" (skill `update-harness`) |

You do not have to name a skill or a path: the GM routes every request (bug, improvement or milestone — [which path](../plan/README.md#which-path)), says the path in one line in its first reply and goes on; redirect it if you want another. A clear, specific instruction is done right away, still with a task row and the spec updated. For anything unclear or bigger, the GM first sends a short plan and waits for your OK.

## Skills

Skills are step-by-step procedures the GM follows. You can name one in chat to make sure it is used.

| Skill | Use it for |
|---|---|
| `new-feature` | A new feature or milestone: mode → questions → optional prototype → spec → UX and visual design → technical impact → tasks |
| `new-adr` | Recording or proposing an important decision |
| `update-harness` | Changing rules, principles or workflow |
| `close-milestone` | Closing a milestone: architecture review, statuses, open tasks moved on, planning notes compacted |
| `fix-bug` | A bug in the app: triage, failing test, fix, a row in `improvements.md` |
| `open-pr` | Opening a pull request (the GM uses it on its own) |
| `preview-pr` | Trying a pull request before merging it: a link to its preview (cloud session) or the app on your computer (local session) |
| `live-room-admin` | Running the live room server: band access keys, live rooms, statistics, the register of bands |
| `usage-stats` | How much Setlist is used: openings of the app, visits of the landing page and their sources, live rooms; in chat or as a private page with charts |

Built-in Claude Code commands you can also ask for: `/code-review` (find bugs in changes), `/security-review`, `/simplify`.

Planned skills (when there is code): `implement-task`, `cleanup` — see `docs/plan/inbox.md`.

## Reviews and model tiers

Tests and the check command run on every change. The test base stays lean: one end-to-end test per user flow, all variants of logic in fast unit tests; an end-to-end test for a bug only when a unit test cannot catch it ([details](testing.md#which-kind-of-test)). An independent review by a lead runs only where it pays off ([details](operating-model.md#reviews)):

- **Spec PR:** light QA of the spec.
- **Small task:** no lead; the GM answers the structure questions in the PR. If it touches a risky area (security, stored data, offline, dev server, CI, deployment): light QA.
- **Larger task** (new screen, layer or mechanism, or more than ~5 code files): one QA run that also checks the structure.
- **End of a milestone:** the Engineering lead reviews the whole codebase; you get a list of proposed cleanup tasks to approve. An approved cleanup task is built in the next milestone; one that is still not done at its close moves on only once — after that you decide: build it or reject it. A light QA run checks that compacting the planning notes lost no rule.
- **Full QA** only when you ask: "Urob plnú QA". You can ask for a structure review any time: "Pozri sa na architektúru …".

Each PR says under *How it was verified* which review it got, and how many new end-to-end tests it adds with a reason for each — the count should match what the change adds (usually one per new flow), not a fixed limit; every review checks it.

**Model tiers:** leads run on a fixed tier, set in [.claude/models.md](../../.claude/models.md) — the only file that names models. When you start a session, pick the model by the work: **strong** for a new feature, spec or milestone end, and for a task marked `hard`; **standard** for a task marked `standard` ("začni T-0NN"), PR comments and harness edits. Each task gets its mark when the spec is written — `hard` for a new component or module, a change of a shared contract, a refactoring, security-sensitive code or an open design choice — and the GM's next-step recommendation follows it. If a task in a standard session turns out hard anyway (a larger feature, many files, a refactoring), the GM hands the implementation to the Engineering lead on the strong tier — and tells you why and what it costs first.

## Running the app on your computer

Needs [Node.js](https://nodejs.org) 22 or newer. In the repository folder, once: `npm install`. Then:

| Command | What it does |
|---|---|
| `npm start` | Runs the app at `http://localhost:8080/`; it also prints an address for your phone in the same Wi-Fi |
| `npm run server` | Runs the app together with the live room's server at `http://localhost:8787/` |
| `npm test` | Runs all tests |
| `npm run check` | Checks the project rules |

## Previewing a pull request on your computer

Usually the published [preview of the pull request](#trying-the-app-on-your-phone) is enough. Run it on your computer when there is none, e.g. because its tests failed.

Run a **local** Claude Code session (desktop app or terminal on your computer, not the cloud) in the `setlist` folder and write:

```
Ukáž mi PR <číslo>.
```

The agent fetches the PR, starts the app and gives you two addresses: one for this computer and one for your phone in the same Wi-Fi. On the first run Windows Firewall may ask for access — allow **private networks**. When you are done, write "hotovo": the agent stops the app and switches back to `main`. Nothing in the repository changes.

**First time on a computer** (Git and [Node.js](https://nodejs.org) 22 or newer installed, no `setlist` folder yet): start the local session in the folder where the project should live (e.g. `Documents`) and write:

```
Naklonuj https://github.com/besnik/setlist.git do priečinka setlist a potom postupuj podľa setlist/.claude/skills/preview-pr/SKILL.md: ukáž mi PR <číslo>.
```

Next time start the session directly in the `setlist` folder.

## Trying the app on your phone

**Before merging — the preview of a pull request.** When all tests of a pull request pass, its code is published as a preview at its own address, e.g. `https://pr-212-setlist.halitestudios.workers.dev/` for pull request #212. Find the link in the PR: *Checks* → workflow *CI* → *Summary* (section *Preview*). The job that publishes it is **Cloudflare preview**; it runs after `check` and the two `e2e` jobs, only when they pass. Every new push updates the same address. A preview shows a red strip `Preview - GitHub PR-212` at the top of the page; tapping it opens the pull request on GitHub; its version and commit are in More → *About*. A preview has its own songs (it starts with the sample songs; bring yours by import or a backup), so trying it never touches your songbook. It is deleted when the pull request is closed (workflow *Delete preview*, job *Cloudflare preview delete*). A pull request that changes only markdown files gets no preview.

**After merging — prod.** Every merge to `main` is published a few minutes later (tab *Actions* → workflow *Deploy*) to **https://playsetlist.halitestudios.dev/** (prod; job *Cloudflare prod*).

**Rolling back the Worker.** If a release on `playsetlist.halitestudios.dev` is bad: Cloudflare dashboard → *Workers & Pages* → `setlist` → *Deployments* → pick the previous version → *Rollback*. No commit is needed.

**The domains** (since 2026-12-28, [M314](../plan/milestones/M314-own-domain.md)). The app is at `playsetlist.halitestudios.dev`, the website at `halitestudios.dev`. You manage them only in Cloudflare: *Workers & Pages* → `setlist` or `www` → *Domains*. The repository does not hold them, because the token of GitHub may not change domains, and a release leaves them as they are. In the domain `halitestudios.dev`, keep *Email Address Obfuscation* and the automatic setup of *Web Analytics* off: they would put a script into the app. *Caching → Configuration → Browser Cache TTL* belongs on *Respect Existing Headers*, so browsers ask for new files at once. Mail to `contact@halitestudios.dev` is forwarded to your mailbox (*Email Routing*).

**Cloudflare access** (set up 2026-12-13): an API token *setlist-github-actions* (*Workers Scripts: Edit*, *Account Settings: Read*, this account only) and the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (Settings → Secrets and variables → Actions). When the token expires or leaks: create a new one with the same permissions, replace the secret, delete the old token.

## Small and big features

The GM proposes a mode at the start; you confirm it.

- 🟢 **Small** (one task, one screen): you approve spec, design and task in **one chat message**. The GM builds it on a branch and opens **one PR at the end**.
- 🔵 **Big** (several tasks): a **spec PR** — merging it approves the spec and tasks. Then one PR per task.

Either way you get a **short design summary in chat** — no need to read markdown. A visual preview (screenshot) only if you ask, or if the GM proposes it with a cost estimate.

## Where you decide 🛑

- **Specs** — what a feature does (`docs/product/specs/`).
- **Technical decisions** — tech stack, architecture, libraries, larger refactorings (ADRs in `docs/product/decisions/`; ADRs about how we work in `docs/harness/decisions/`).
- **Tasks** — which work starts (task tables in `docs/plan/milestones/` and `docs/plan/improvements.md`). Your instruction in chat counts as approval.
- **Anything public** — releases, marketing texts.
- **App or private scripts** — the app only shows and plays songs; fetching data from websites and converting data or formats belongs in your private scripts repository. The GM warns you when a request would put such work into the app and recommends the scripts; you decide.
- **Merging** pull requests.

Every report from the GM ends with what needs your **decision** and what needs your **action**.

## Reviewing a pull request on mobile

In the GitHub app, add comments to lines with **Start a review**, send them with **Submit review**, and approve by merging (**Squash and merge**). The GM watches a PR only when you ask (each wake-up costs a little) — so to have your comments worked on, first write in chat:

```
Sleduj PR #<číslo> a zapracuj moje komentáre.
```

## Merging a pull request

1. Read the PR description (What / Why / Needs from CEO) and skim the changes. A change you can see in the app also updates the user guide (`app/guide/`) in the same PR — on the PR's preview, open More → *About Setlist* → *User guide* to check it.
2. Click **Squash and merge**.
3. In the commit message, **delete the line** `_Generated by [Claude Code](https://claude.ai/code)_` — the environment adds it automatically (also to PR descriptions). Agents ignore it on purpose, so they do not spend tokens on it; delete it by hand if you want.
4. Confirm. The branch is deleted automatically.

## GitHub settings already in place

- **Ruleset `protect-main`** (Settings → Rules → Rulesets): PR required, no force push, no deletion of `main`.
- **Squash merge only, auto-delete branches** (Settings → General → Pull Requests).
- **Private vulnerability reporting** (Settings → Advanced Security).
- **Recommended: Secret scanning and Push protection** (Settings → Advanced Security) — GitHub blocks a push that contains a token or key. Agents never commit secrets (rule in `AGENTS.md`, details in `SECURITY.md`); if one slips in anyway, it must be revoked, not just deleted.

An automatic check (a hook in `.claude/settings.json`) stops agents from editing or committing outside a proper topic branch, from using wrong branch names or commit messages, and from pushing to `main`. It needs `python3` on the machine where Claude Code runs.

Agents can push branches but cannot delete branches or force-push. A leftover branch you delete yourself at https://github.com/besnik/setlist/branches.

## Usage statistics

What is counted and what is not: the [spec](../product/specs/usage-statistics.md). Counting started on 2026-12-26.

| You want to see | In Cloudflare | Through the AI |
|---|---|---|
| **Visits of the landing page**: how many, from which country, device, browser and website | [Web Analytics](https://dash.cloudflare.com/?to=/:account/web-analytics) → `halitestudios.dev` | "Odkiaľ prichádzajú návštevy?" |
| **Openings of the app**: how many, from which country, device, system and browser | [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) → `setlist` → **Metrics**, after you add a panel (below) | "Koľkokrát sa otvorila appka?" |
| **Live rooms**: rooms, members, songs switched | *Data Studio*, [step by step with queries](../product/live-room-server.md#looking-at-the-data-data-studio); only read | "Ukáž štatistiky live room za 7 dní." in the environment *setlist-admin* |
| **Everything together** | — | "Ukáž štatistiky." (last 30 days), "Ukáž štatistiky za 7 dní.", "Ukáž grafy." (a private page) |

**Through the AI:** write it in a new session on `setlist`. It needs the Cloudflare connector (claude.ai, *Settings → Connectors*). Live rooms are in the report only in the environment *setlist-admin*; elsewhere the agent says that it cannot read them.

**Web Analytics:** it opens with the last 24 hours; change the period above the chart. Keep it to **7 days**: a longer period is only an estimate and is far off with few visits. *Add filter* → *Exclude Bots* → *Yes* hides automated visits.

**A panel with the openings of the app** (once, then it stays):

1. In **Metrics** of the Worker `setlist` choose **Edit** → **Add panel** → **Build panel** and switch from *Builder* to **SQL**.
2. Replace the whole text with a query. It holds no period: *Metrics* adds the one chosen on the page, and a query with its own ends with an error. Openings per day, *Chart type* **Bar Chart** or **Timeseries**:

   ```sql
   SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, COUNT(*) AS openings
   FROM events.analyticsEngine.setlist_app_openings
   GROUP BY day ORDER BY day LIMIT 100
   ```

   Openings by country, *Chart type* **Horizontal Bar** or **Top List** (*Bar Chart* and *Timeseries* need a time and end with an error); for the device, system or browser write `blob2`, `blob3` or `blob4` instead of `blob1`:

   ```sql
   SELECT blob1 AS country, COUNT(*) AS openings
   FROM events.analyticsEngine.setlist_app_openings
   GROUP BY country ORDER BY openings DESC LIMIT 20
   ```

3. **Add** the panel, then **Save** the dashboard, e.g. as *Setlist openings*.

The vertical lines in the chart are deployments, not openings (*Chart settings* → *Show deployment markers* hides them). The number of openings is in the legend; a single day is only a small point.

**Visits of the landing page on the same page:** add a panel the same way. Visits per day (*Bar Chart* or *Timeseries*):

```sql
SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, COUNT(*) AS visits
FROM events.rumPageloadEvents
WHERE requestHost = 'halitestudios.dev' AND refererHost != 'halitestudios.dev' AND bot = 0
GROUP BY day ORDER BY day LIMIT 100
```

The websites that visitors came from (*Top List*); for the country, device, system or browser write `clientCountryCode`, `deviceType`, `userAgentOs` or `userAgentBrowser` instead of the whole `CASE … END`:

```sql
SELECT CASE WHEN refererHost = '' THEN 'direct' ELSE refererHost END AS source, COUNT(*) AS visits
FROM events.rumPageloadEvents
WHERE requestHost = 'halitestudios.dev' AND refererHost != 'halitestudios.dev' AND bot = 0
GROUP BY source ORDER BY visits DESC LIMIT 20
```

The other charts in *Metrics* count all requests to the server, not openings of the app.

**Reading the numbers:** openings and visits are not people, and your own are in them.

## Live room

How the server works, its API and its tables: the [server reference](../product/live-room-server.md).

**Once, before the first key:** set the [admin token](../product/live-room-server.md#setting-the-admin-token) in Cloudflare and in a Claude Code environment of its own (*setlist-admin*). Without it nobody can create a key, so no room can be created.

**Operations** — start a session in that environment and write:

| You want | Write |
|---|---|
| Check that the token works | "Skontroluj admin token live room." |
| A key for a band | "Vytvor kľúč pre kapelu." — have ready the **band**, the **contact person**, the **contact** (e-mail, phone or profile) and, if you like, a note and how long the key is valid (3 months unless you say otherwise). The agent asks for what is missing, shows a summary and creates the key only after you confirm it. The key shows **once**: send it to the band's leader. The data go with the label (e.g. `K-008`) into the register below, never the key |
| Keys and how much they are used | "Ukáž kľúče kapiel." |
| Extend a key, also an expired one | "Predĺž K-008 o rok.", "Nech K-008 platí do 31. 12. 2027.", "Nech K-001 platí bez obmedzenia." — the band goes on with the same key |
| Keys that expire soon | "Ktoré kľúče čoskoro vypršia?" |
| Stop a key | "Zruš kľúč K-008." — its live rooms end too; the agent asks you to confirm |
| Who a key belongs to | "Komu patrí K-008?" |
| Change or delete a band's data | "Zmeň kontakt pri K-008 na …", "Zmaž údaje kapely K-008 z registra." — deleting asks you to confirm |
| Register and server agree | "Skontroluj register kapiel." |
| Rooms live now | "Ktoré miestnosti sú živé?" |
| End one room | "Zatvor miestnosť 4821." — the key stays valid; the agent asks you to confirm |
| Usage | "Ukáž štatistiky live room za 7 dní." (1–800 days, 30 unless said) |

**Register of bands:** a Google Sheet `Setlist live room bands` in the folder `Claude/Setlist` of your Drive, created with the first key; keep the names and do not share them. `Claude` holds only what agents make, apart from your own files. The agent creates the folders too, because the connector sees only what it created itself: a folder you make by hand is invisible to it. That is the narrower of the two permissions Google Drive offers when you connect it (its own files, or everything; none for a single folder): choose it again if you ever reconnect. It needs two connectors in claude.ai (*Settings → Connectors*): **Google Drive** finds, creates and reads it, **Google Sheets** writes the rows. Without Google Sheets the agent gives you each row to enter by hand.

**Looking at the data yourself:** Cloudflare's *Data Studio*, [step by step with queries](../product/live-room-server.md#looking-at-the-data-data-studio). Only read. The Lobby opens by its **name** `lobby`, a room only by its **ID** (`room_id` in the Lobby's table `rooms`) — an ID typed as a name creates a new, empty object.

## Google sign-in project

The Google project of sync (Google Cloud console, your own Google account) is **In production** without brand verification since [M214](../plan/milestones/M214-google-production.md); the brand (name and logo) can be verified now that the app has its own domain ([inbox](../plan/inbox.md)).

**Publishing (once, M214):**

1. *Google Auth Platform → Data Access*: the only scope is `drive.appdata`, listed under *non-sensitive scopes*; remove any other.
2. *Clients → the web client*: the redirect URI and the JavaScript origin are only prod (`https://playsetlist.halitestudios.dev`) and `localhost` — no preview addresses.
3. *Branding*: the support e-mail and the developer contact are the contact address of the About screen; leave the logo empty (a logo starts brand verification). *App domain* is required for publishing: home page `https://halitestudios.dev/playsetlist/`, privacy policy `https://playsetlist.halitestudios.dev/terms/#privacy`, terms `https://playsetlist.halitestudios.dev/terms/`; the authorized domain is `halitestudios.dev` (nothing to verify in Search Console without brand verification).
4. *Audience → Publish app → Confirm*. The dialog asks for verification only with more than 10 domains, a logo, or a sensitive or restricted scope — none applies. The test users are no longer needed.

**Check after publishing:** with a Google account that was never a test user, connect Google Drive on prod and sync two devices — no "Google hasn't verified this app" warning; also from the installed app on an iPhone and an Android phone. Cancel the consent once ("Not connected. You cancelled the sign-in.") and remove the app's access in the Google account's settings, then *Sync now* ("Google Drive refused access. Connect again."). Note what the consent screen shows instead of the app's name. If the warning shows: *Audience → Back to testing* and tell the GM.

**Keeping the project healthy:**

- Read every e-mail from Google about the project (policy changes, a scope review, an inactive project): Google may switch a project off after a long time without sign-ins or without answers.
- Keep the contact e-mail on the consent screen working; it is the same as the About screen.
- Add a second owner (a second Google account of yours) under *IAM* if you can, so the project is not lost with one account — losing it cuts every user off from the app's hidden folder.
- Never change the client id or the scope: a new client id needs a new sign-in on every device, a wider scope a Google review.

## Tips

- Small topics, one at a time — one topic is one branch and one PR.
- Tell the GM when something annoys you — it becomes a rule so you never have to say it twice.
- Ask for a fix in one place ("make this row taller") and the GM first checks what you want to achieve and where else it holds, then offers systematic options — one shared value or component for all such places instead of a one-off patch — with a recommendation; you pick (golden principle *Understand the intent, then offer systematic options*).
- An outdated picture or text that the GM finds on the way is fixed at once in the same PR, without asking you; the report names it.
- Mind the budget: most of the cost is the main session itself — every message re-reads the whole conversation. The GM warns you before expensive steps; costs are in `docs/plan/costs/`, and every ~3–5 features the GM proposes a cost review.
- One session = one unit of work (a task PR, a spec PR, a milestone close or one discussion) — a long session makes every message more expensive. When the PR is open, the GM ends with the report; a side question goes into the inbox for its own session, and if you start a second topic, the GM first proposes a new session (you can still say "pokračuj tu"). The GM's report says what the next task is (in one sentence), which model tier and model to pick for it, whether to continue in the same session or start a new one, and gives you an opener to paste.
- Weaker models follow links less, so rules every session needs are written short in `AGENTS.md`, and what a lead needs is in its own file. If an agent on the standard tier misses a rule, tell the GM — it moves the rule where the agent surely sees it.
- After a new model release, ask the GM to review the harness for rules it no longer needs ("Uprav harness: …").

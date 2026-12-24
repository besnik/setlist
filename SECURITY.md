# Security policy

<!-- Before changing this text, read docs/product/writing-style.md. -->

Setlist is ready to use, and new features keep being added.

## Reporting a vulnerability

Please **do not** open a public issue for security problems.
Report them privately via GitHub: **Security → Report a vulnerability** on this repository.

You will get a reply as soon as possible and be kept informed about the fix.

## Security principles

- **Your data stays on your device unless you choose otherwise.** Songs and setlists leave it only when you export or share them, or in two features you start yourself:
  - **Sync** stores them in a hidden folder of your own Google Drive; the app talks to Google directly, with no server in between.
  - **A live room** sends the setlist with its songs, without your private notes, through the app's server (a Cloudflare Worker in [worker/](worker/)). The server deletes the room when it ends, at most 24 hours after it started; the limits and rules are in the [live room spec](docs/product/specs/live-room.md#security).

  What is sent and kept is described in [Terms and privacy](https://setlist.halitestudios.workers.dev/terms/#privacy).
- **What you type is shown as text, never run.** Every value is escaped before it reaches the page, and a Content Security Policy lets only the app's own scripts run (details: [ARCHITECTURE.md](ARCHITECTURE.md#security)).
- **No secrets in the repository** — no passwords, tokens, API keys, private keys, certificates, `.env` files, connection strings or personal data, in code, config, tests, docs or examples. Use obvious placeholders (e.g. `YOUR_API_KEY`). Files that typically hold secrets are listed in `.gitignore`.
- **Few dependencies** — every dependency is a deliberate decision, which keeps the attack surface small.

## If a secret was committed

Deleting it in a new commit is not enough — git history and forks keep it.

1. **Revoke or rotate the secret immediately** at its issuer. Treat it as public from that moment.
2. Remove it from the code and replace it with a placeholder.
3. Tell the author of Setlist, who decides whether the history must be cleaned.

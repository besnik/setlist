# Writing style of public texts

For every text a user or visitor reads outside the app's screens: *Terms and privacy*, `SECURITY.md`, the README, the user guide (`app/guide/`) and the landing page. Not for internal docs, specs or code comments. Rules of one page only stay in its spec.

| Text | Person | Tone | Yes | No |
|---|---|---|---|---|
| [Terms and privacy](specs/terms-and-privacy.md), [SECURITY.md](../../SECURITY.md) | third person, or no person | plain, exact, no jokes | "The author of Setlist is not liable…" | "I am not liable…", "We are not liable…" |
| [README](../../README.md), [landing page](specs/landing-page.md): story and introduction | "I" is welcome | personal, musician to musician, no hype | "I built Setlist as the one simple place for my songs" | "We are proud to present…" |
| README, landing page: features, privacy, questions | no author; the reader is "you" | friendly, short | "with no server in between" | "no server of mine" |
| [User guide](specs/user-guide.md) | the reader is "you"; never speaks for the author | a friend from the band, exact in every step | "Tap *Save*." | "I recommend a backup." |

## Rules

- **Legal and security texts never say "I/me/my" or "we/us/our".** "I" is too personal, and "we" suggests a company; Setlist is a hobby app of a private person. Write "the author of Setlist" at the first mention, then "the author", or leave the person out. (Checked by machine: `SECURITY.md` by the project's check, *Terms and privacy* by a unit test.)
- **The server is "the app's server" or "Setlist's server"**, never "our server".
- **Claims about privacy and data match the code.** Check them in the code before writing. Use "never", "only", "nothing" or "nobody" only when there is no exception; otherwise name the exception or link *Terms and privacy*.

# Writing style of public texts

For every text a user or visitor reads outside the app's screens: *Terms and privacy*, `SECURITY.md`, the README, the user guide (`app/guide/`) and the landing page. Not for internal docs, specs or code comments. Rules of one page only stay in its spec.

| Text | Person | Tone | Yes | No |
|---|---|---|---|---|
| [Terms and privacy](specs/terms-and-privacy.md), [SECURITY.md](../../SECURITY.md) | third person, or no person | plain, exact, no jokes | "The author of Setlist is not liable…" | "I am not liable…", "We are not liable…" |
| [README](../../README.md), [landing page](specs/landing-page.md): story and introduction | "I" is welcome | personal, musician to musician, no hype | "I first made Setlist for myself" | "We are proud to present…" |
| README, landing page: features, privacy, questions | no author; the reader is "you" | friendly, short | "with no server in between" | "no server of mine" |
| [User guide](specs/user-guide.md) | the reader is "you"; never speaks for the author | a friend from the band, exact in every step | "Tap *Save*." | "I recommend a backup." |

## The name of the app

The app has a full name, **Play Setlist**, and a short one, **Setlist** (CEO, 2026-12-28). *Setlist* alone is a common word that is hard to find among similar apps, and the address and the profiles read *playsetlist*; the short name is easier in long sentences.

| Name | Where |
|---|---|
| **Play Setlist** | where the app introduces itself: the logo, the page titles, the heading of the About screen and of the user guide, the name when installing, the invitation to a live room, the first sentence of the landing page, of *Terms and privacy* and of the README, the profiles on social networks, the Google sign-in of sync |
| **Setlist** | everywhere else a person reads about it: sentences, menus, messages, the label under the icon |
| `setlist` | technical names, never changed for the public name: the repository, the database, the stored keys, the files |

- Always two words with a capital P and S; *playsetlist* only in addresses and profile names.
- The two colours (*Play* orange, *Setlist* in the text colour) belong to the logo and the name standing alone, never to a sentence.

## Rules

- **Legal and security texts never say "I/me/my" or "we/us/our".** "I" is too personal, and "we" suggests a company; Setlist is a hobby app of a private person. Write "the author of Setlist" at the first mention, then "the author", or leave the person out. (Checked by machine: `SECURITY.md` by the project's check, *Terms and privacy* by a unit test.)
- **The server is "the app's server" or "Setlist's server"**, never "our server".
- **The author's story is true** (CEO, 2026-12-29): the author plays the guitar, first made the app for personal use, and does not play gigs. A text in the first person never says or suggests otherwise; what the app is good for (gigs, rehearsals, jams) is said about the reader.
- **The app is not introduced as "simple"** (nor "jednoduchý", "einfach"): it makes the app look smaller than it is (CEO, 2026-12-29). Leave the word out or say what the app does. One step or form may be simple.
- **Claims about privacy and data match the code.** Check them in the code before writing. Use "never", "only", "nothing" or "nobody" only when there is no exception; otherwise name the exception or link *Terms and privacy*.

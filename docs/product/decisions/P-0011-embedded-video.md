# P-0011. Embedded video of a song

- **Status:** accepted
- **Date:** 2026-12-06
- **Decided by:** CEO
- **Area:** product

## Context

At home, the musician practices a song by playing along with a recording of it. Today they switch between the app and YouTube. The CEO wants a song to carry an optional YouTube link and the Song view to play the video below the song (T-095).

Forces:

- The app is offline-first, and until now it never sent anything anywhere: songs never leave the device ([songs.md](../specs/songs.md#manage-songs-m005)).
- [ADR P-0008](P-0008-song-format.md) stores no address of the song's source and shows no link to it, so a malformed or harmful link cannot get in.
- The Content Security Policy runs only the app's own scripts and forbids frames from other sites.
- A song is opened often just to read the chords; loading a video player every time would cost data, battery and privacy.
- Some videos cannot be played embedded (the owner forbids it), and the YouTube app can slow a video down; the musician needs a way out to YouTube itself.
- YouTube refuses to play an embedded video when the request carries no `Referer` (error 153, since 2025).

## Options considered

1. **No embed, only a link that opens YouTube.** No third party inside the app, nothing to change in the CSP. But the musician leaves the app and loses the chords while the video plays.
2. **Embed YouTube with a plain `<iframe>`, loaded only after a tap.** One allowed frame source, no script from YouTube in the app's page, nothing loaded when a song opens. The video needs the network; offline the app says so.
3. **The YouTube IFrame Player API.** Control from the app (pause, seek, speed), but it loads YouTube's script into the app's page, which the CSP forbids, and the app would depend on it.
4. **Any video site (Vimeo, files).** More choice, but every site is another frame source, another parser and another privacy question.

## Decision

**Option 2** (CEO, 2026-12-06).

- A song has an optional **video** field: a YouTube link, stored as the user wrote it (cleaned like the other one-line fields). Only YouTube is accepted; the song form checks that the app can read a video ID from the link.
- The player and the *Open in YouTube* link are built **only from the 11-character video ID** read from the link (letters, digits, `-`, `_`), never from the stored text, so nothing the user typed ever gets into an address.
- The player is a plain `<iframe>` on `https://www.youtube-nocookie.com/embed/<id>` (YouTube's privacy-enhanced mode), with `rel=0` and `playsinline=1` (on iPhone the video plays inside the app). Its `allow` attribute grants only `autoplay; encrypted-media; picture-in-picture; fullscreen`, and it sends only the app's origin as the referrer (`referrerpolicy="strict-origin-when-cross-origin"`).
- **Nothing is loaded from YouTube until the user taps** the video's play button: no player and no thumbnail when a song opens. Offline, the app shows a short message instead of the player (as far as the browser knows: a network without internet counts as online, and *Open in YouTube* is then the way out).
- The Content Security Policy allows exactly one frame source: `frame-src https://www.youtube-nocookie.com`. Scripts stay the app's own.
- The service worker never stores the video: it serves only the app's own files, and a frame from another site is not its client.
- The rule "songs never leave the device; nothing is sent anywhere" gets one exception: playing a song's video loads it from YouTube, which then learns the video ID and the app's address (not the song or anything else stored).
- [ADR P-0008](P-0008-song-format.md) is not changed: its "no link" rule is about the song's **source** (where the text came from). The video is a different field that the user adds on purpose, and it reaches the page only as an ID.

## Consequences

- The song model grows by one optional field (`video`), in the song form, the Setlist file and the *same content* compare of import ([songs.md](../specs/songs.md), [import-export.md](../specs/import-export.md)).
- The app has its first third-party content; the CSP change is the only widening, and it is limited to one host and to frames.
- No control of the video from the app (no speed, loop or start time): the musician uses YouTube's own controls or *Open in YouTube*.
- Another video site later would need a new decision (another frame source and parser).
- Play mode shows the video only when the user turns it on in Settings (default off), because on stage it would distract and there is often no network.

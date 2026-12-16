# Setlist

**Setlist and songbook app for guitarists and musicians.**
Add your songs, create setlists and start your gig — even offline.

**[Open the app](https://setlist.halitestudios.workers.dev/)** · MIT license · works in the browser, installs on phone and desktop

> **Status:** a test version. It is a real, working app that I use myself, but it is still changing — keep a backup of your songs (see [Good to know](#good-to-know)).

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/songs.png" alt="The Songs screen: a searchable list of songs with their keys" width="200"><br><sub><b>Songs</b></sub></td>
    <td align="center"><img src="docs/screenshots/song.png" alt="A song with lyrics and highlighted chords" width="200"><br><sub><b>Song with chords</b></sub></td>
    <td align="center"><img src="docs/screenshots/setlist.png" alt="A setlist: five songs in playing order and a Play button" width="200"><br><sub><b>Setlist</b></sub></td>
    <td align="center"><img src="docs/screenshots/play.png" alt="Play mode: one song full screen, with Previous and Next" width="200"><br><sub><b>Play mode</b></sub></td>
  </tr>
</table>

## Why Setlist?

I am a guitarist and a programmer. Paper songbooks get lost, PDFs on a phone are hard to navigate mid-song, and most music apps need a connection exactly when the venue Wi-Fi fails. I built Setlist as the one simple place for my songs that just works on stage — and I am sharing it with other guitarists and musicians.

## What you get

- 🎸 **Songbook** — your songs with lyrics and chords in one place, with search. Write songs as plain text or ChordPro; chords are highlighted.
- 🎼 **Transpose and notation** — move a song to another key one semitone at a time, and show chords the international way (`B`) or the German one (`H`).
- 📋 **Setlists** — build setlists for gigs, rehearsals or jam sessions and put the songs in order.
- ▶️ **Play mode** — one song full screen, the next one a tap or swipe away. Leave it and *Continue* exactly where you were.
- 👀 **Readable on stage** — adjustable font size, columns on wide screens, full screen, light and dark theme, and printing a song.
- 📴 **Offline first** — once loaded, everything works without a connection.
- 💾 **Yours to keep** — back up all your songs and setlists to one file, and share single songs or setlists as files.
- 🔄 **Sync (optional)** — keep your devices the same through your own Google Drive; the app has no server of its own and no accounts.

## How to install

Setlist is a Progressive Web App (PWA), so there is nothing to download from a store. You can use it either way:

- **In the browser** — open **[setlist.halitestudios.workers.dev](https://setlist.halitestudios.workers.dev/)** on any phone, tablet or computer and start.
- **Installed like an app** — it then opens in its own window, with its own icon, and works offline.
  - **Android (Chrome):** menu → *Install app*.
  - **iPhone / iPad (Safari):** *Share* → *Add to Home Screen*.
  - **Windows, macOS, Linux (Chrome or Edge):** the install icon in the address bar, or menu → *Install Setlist*.

Open the app once with a connection so it can store itself; after that it starts without one. A few sample songs and a sample setlist are there for you to try.

## Principles

- **Minimal** — does a few things and does them well.
- **Fast** — opens instantly, even on an old phone.
- **Private** — your songs stay on your device.
- **Free and open** — open source under the MIT license.

## Good to know

- **Your songs live only on this device**, in this browser. Back them up: **⋯ → Back up everything** on the Songs screen saves all songs and setlists to one file — keep a recent copy somewhere else.
- **On iPhone**, Safari and the app added to the home screen keep separate songs. Safari may delete the data of a website that is not added to the home screen after about seven days without use — add Setlist to the home screen to keep your songs.
- **Sync** is not a backup (a deleted song is deleted everywhere), and sign-in with Google is still in testing, so connecting Google Drive may not work for you yet.
- **Videos:** a song can link a YouTube video. Nothing is loaded until you tap *Play video*; then the player comes from YouTube (`youtube-nocookie.com`), which learns the video and the app's address — not your songs. Videos need an internet connection.

## Contributing

Ideas and feedback are welcome: write to skippovic@gmail.com (in the app: **⋯ → About Setlist**), or see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Slavomir Hudak · Halite Studios

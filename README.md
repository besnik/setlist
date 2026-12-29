# Play Setlist

<!-- Before changing this text, read docs/product/writing-style.md. -->

**Play Setlist is a songbook and setlist app for guitarists and musicians.**
Add your songs, create setlists and start your gig — even offline.

> **Status:** ready to use — I keep adding to it. **[Visit the Setlist website](https://halitestudios.dev/playsetlist/)**

## Showcase

### Your songbook

Keep all your songs in one searchable list. Open a song to read it with highlighted chords, and add or edit songs in a simple form — as plain chords over lyrics or as ChordPro.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/songs.png" alt="The Songs screen: a searchable list of songs with their keys" width="240"><br><sub><b>List</b></sub></td>
    <td align="center"><img src="docs/screenshots/song.png" alt="A song with lyrics and highlighted chords" width="240"><br><sub><b>Song</b></sub></td>
    <td align="center"><img src="docs/screenshots/song-edit.png" alt="The Edit song form with title, artist, key, tags, format and notation" width="240"><br><sub><b>Edit</b></sub></td>
  </tr>
</table>

### Setlists and the gig

Build a setlist for a gig, add songs to it and put them in order. Play it song by song; if you leave play mode in the middle of the gig, *Continue* takes you back to the song you were on.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/setlists.png" alt="The Setlists screen: a list of setlists with the number of songs and a Play button on each" width="240"><br><sub><b>Setlists</b></sub></td>
    <td align="center"><img src="docs/screenshots/setlist.png" alt="A setlist with the second song marked as current and a Continue button" width="240"><br><sub><b>Setlist</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/setlist-add.png" alt="Choose songs: songs to add to a setlist, with checkboxes" width="240"><br><sub><b>Add</b></sub></td>
    <td align="center"><img src="docs/screenshots/play.png" alt="Play mode: one song full screen, with Previous and Next" width="240"><br><sub><b>Play</b></sub></td>
  </tr>
</table>

### Live room: the whole band on the same song

Start a room from a setlist and send the band its PIN or a link. You let each player in, and everyone gets the setlist on their own device. When you move to the next song, their screens move too.

Nobody needs an account. If the connection drops, everyone can keep playing: the setlist is already on their device, and following resumes when the connection is back.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/room.png" alt="The leader's room screen: the PIN, Share link and Play, and three people in the room" width="240"><br><sub><b>Room</b></sub></td>
    <td align="center"><img src="docs/screenshots/room-follow.png" alt="Play mode of a member who moved to another song, with a Follow button back to the band's song" width="240"><br><sub><b>Follow</b></sub></td>
  </tr>
</table>

*Starting a room is by invitation for now. Joining one needs only the PIN.*

## Why Setlist?

I play the guitar and I write software. Paper songbooks get lost, and PDFs on a phone are hard to navigate mid-song. I first made Setlist for myself, to have my songs with chords always at hand and organized into setlists. Step by step I reworked it so it would be useful to others too, and now it is here for everyone.

If something is unclear or missing, write to me: contact@halitestudios.dev.

## What you get

- **Songbook** — your songs with lyrics and chords in one place, with search. Write songs as plain text or ChordPro; chords are highlighted.
- **Transpose and notation** — move a song to another key one semitone at a time, and show chords the international way (`B`) or the German one (`H`).
- **Bring songs in** — paste a ChordPro text and the form fills itself in. A ready-made AI prompt helps you turn a photo or a PDF of a song into such a text in any AI chat.
- **Setlists** — build setlists for gigs, rehearsals or jam sessions and put the songs in order.
- **Play mode** — one song full screen, the next one a tap or swipe away. Leave it and *Continue* exactly where you were.
- **Hands-free with a foot pedal** — a Bluetooth pedal that sends keys, or any keyboard, turns the songs, goes back to the setlist and starts another song. [Which key does what](https://playsetlist.halitestudios.dev/guide/#keyboard).
- **Readable on stage** — adjustable font size, columns on wide screens, full screen and printing a song. The screen stays on while you read.
- **Live room** — share a setlist with your band through a temporary room: they join with a PIN and their screens follow yours from song to song. Starting a room is by invitation for now.
- **Offline first** — your songs and setlists are stored on your own device, and once the app is loaded, you can read, edit and play them without a connection.
- **Export and import** — share songs and setlists as files, and back up everything to one file.
- **In English, Slovak, Czech and German** — the app starts in the language of your browser (in English when it is none of the four), and you can change it in Settings. The user guide is in the same languages.
- **Color theme** — light, dark or automatic, and a choice of accent colours.
- **Sync (optional)** — keep your devices the same through your own Google Drive, with no account in Setlist and no server in between.

## How to install

Setlist is a Progressive Web App (PWA), so there is nothing to download from a store. You can use it either way:

- **In the browser** — open **[playsetlist.halitestudios.dev](https://playsetlist.halitestudios.dev/)** on any phone, tablet or computer and start.
- **Installed like an app** — it then opens in its own window, with its own icon, and works offline.
  - **Android (Chrome):** menu → *Install app*.
  - **iPhone / iPad (Safari):** *Share* → *Add to Home Screen*.
  - **Windows, macOS, Linux (Chrome or Edge):** the install icon in the address bar, or menu → *Install Play Setlist*.

Open the app once with a connection so it can store itself; after that it starts without one. A few sample songs and a sample setlist are there for you to try.

## Principles

- **Minimal** — does a few things and does them well.
- **Fast** — opens instantly, even on an old phone.
- **Private** — your songs stay on your device unless you choose to share or sync them.
- **Free and open** — open source under the MIT license.

## Good to know

- **Your songs live on this device**, in this browser, unless you share or sync them. Back them up: **⋯ → Back up everything** on the Songs screen saves all songs and setlists to one file — keep a recent copy somewhere else.
- **On iPhone**, Safari and the app added to the home screen keep separate songs. Safari may delete the data of a website that is not added to the home screen after about seven days without use — add Setlist to the home screen to keep your songs.
- **Sync** is not a backup: a deleted song is deleted on every device. Keep making backups.
- **A live room** needs an internet connection. Its setlist, with the songs, goes through the app's server and is deleted there when the room ends, after 24 hours at the latest. Everyone you let in keeps a copy on their device. More in [Terms and privacy](https://playsetlist.halitestudios.dev/terms/#privacy).
- **Videos:** a song can link a YouTube video. Nothing is loaded until you tap *Play video*; then the player comes from YouTube. Videos need an internet connection.

## Contributing

Ideas and feedback are welcome: write to contact@halitestudios.dev or see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Slavomir Hudak

The Setlist logo and app icon are not under the MIT license: © 2026 Slavomir Hudak, all rights reserved. If you publish your own version of the app, use your own name, logo and icon.

// The English texts of the app (product spec languages.md, ADR P-0017): the source of
// every other language and the text shown where a translation is missing. Only keys and
// values, no code and no HTML.
//
// - A key is `<area>.<what>`, one per line; `common.` holds the words shared by many screens.
// - `{name}` is a placeholder the app fills in; keep it in every translation.
// - A text with a count is an object with one text per plural form, chosen by `count`:
//   { one: '{count} song', other: '{count} songs' }.
// A comment above a key tells the translator where the text shows, when it is not clear.

export default {
  // Words shared by many screens.
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.save': 'Save',
  'common.delete': 'Delete',
  'common.remove': 'Remove',
  'common.done': 'Done',
  // Loads the app again; the button of the two messages `errorNotice` and `updateNotice`.
  'common.reload': 'Reload',
  // Shows for two seconds in place of the text of a copy button; a screen reader also says it.
  'common.copied': 'Copied',
  // Play starts a setlist, Continue goes on at the song it was left at. Continue is also the button of a window that goes on with what was started.
  'common.play': 'Play',
  'common.continue': 'Continue',
  // A change (a transposition, a new name, the songs of a setlist) was not saved.
  'common.saveFailed': "Could not save the change. The device's storage is full or not available.",
  'common.editSong': 'Edit song',
  'common.tags': 'Tags',
  // The item of the menu and the button of the Song view and play mode.
  'common.fullScreen': 'Full screen',
  'common.songs': { one: '{count} song', other: '{count} songs' },
  'common.setlists': { one: '{count} setlist', other: '{count} setlists' },
  // Songs and setlists counted together: {songs} and {setlists} are finished counts, "3 songs" and "1 setlist".
  'common.songsAndSetlists': '{songs} and {setlists}',
  // A setlist in a list that also has songs; {name} is its name.
  'common.setlistLine': '{name} (setlist)',
  // The choice to keep both versions of what differs (an import, a sync).
  'common.keepBoth': 'Keep both',
  'common.version': 'Version {version}',
  'common.unknownArtist': 'Unknown artist',
  // How many songs or setlists are checked in a list, for both: write "Selected: 2" where the word would need a gender; plural forms are allowed.
  'common.selected': '{count} selected',
  // A list to choose songs from (Export songs, Choose songs): the songbook is empty; no song matches the search.
  'common.noSongs': 'No songs yet.',
  'common.noSongsFound': 'No songs found.',

  // A day and time inside a sentence or after it: "Last synced today at 18:04", "Ends tomorrow at 18:04".
  // {date} is "12 December" or "12 December 2025", written by the browser in the language.
  'time.todayAt': 'today at {time}',
  'time.tomorrowAt': 'tomorrow at {time}',
  'time.dateAt': '{date} at {time}',
  // The same, short, on its own: when a version of a song was changed (the conflicts of a sync).
  'time.today': 'today {time}',
  'time.yesterday': 'yesterday {time}',
  'time.date': '{date} {time}',

  // What is wrong with a typed value: a line below its field.
  'error.titleMissing': 'Enter a title.',
  'error.nameMissing': 'Enter a name.',
  'error.nicknameMissing': 'Enter a nickname.',
  'error.pinIncomplete': 'Enter the 4 digits of the PIN.',
  'error.tooLong': { one: 'Too long: {count} character, at most {max}.', other: 'Too long: {count} characters, at most {max}.' },
  'error.tooManyTags': { one: 'At most {count} tag.', other: 'At most {count} tags.' },
  'error.tooManySongs': 'Too many songs: {count}, at most {max}.',
  'error.noFormat': 'Choose a format.',
  'error.noNotation': 'Choose a notation.',
  'error.notYoutube': 'Not a YouTube link.',

  // The backup reminder on the Songs screen; `label` is its name, not seen.
  'backup.label': 'Backup reminder',
  'backup.none': 'No backup yet',
  'backup.last': { one: 'Last backup: {count} day ago', other: 'Last backup: {count} days ago' },
  'backup.why': 'Back up to keep a copy of your songs off this device.',
  'backup.later': 'Not now',
  'backup.now': 'Back up',

  // The live room: why it refused, how it ended, the connection to it.
  'room.offline': 'You are offline. Connect to the internet to join or start a room.',
  'room.notFound': 'No live room has this PIN. Check it with your leader.',
  'room.locked': 'The room is locked.',
  'room.full': 'The room is full.',
  'room.rejected': 'The leader did not let you in.',
  'room.removed': 'The leader removed you from the room.',
  'room.nicknameTaken': 'Somebody in this room already uses this nickname. Choose another.',
  'room.ended': 'The room ended.',
  'room.left': 'You left the room.',
  'room.keyRoomsLimit': 'You already lead 3 live rooms. End one first.',
  'room.keyDailyLimit': 'This key started its rooms for today. Try again tomorrow.',
  'room.tooBig': 'This setlist is too big for a live room (at most 50 songs).',
  'room.tooManyTries': 'Too many tries. Wait a minute and try again.',
  'room.busy': 'Live rooms are busy right now. Try again later. Your setlists still play.',
  'room.update': 'Update the app to use live rooms.',
  'room.unavailable': 'Live rooms are not available now. Try again later.',
  'room.connecting': 'Connecting…',
  'room.reconnecting': 'Offline. Connecting again…',
  // Share link: the message the leader sends to the band, three lines (\n ends a line).
  // "Band" and "Join a room" are the names of the tab and of the button.
  'room.invite': 'Join our live room “{name}” in Play Setlist.\nPIN {pin} (in the app: Band → Join a room)\nNo app? {link}',

  // Words of the live room shared by its screens: Band, Join a room, Start a room, the leader's room, the room in play mode, Settings.
  // The heading of the card on the Band screen.
  'liveRoom.title': 'Live room',
  // Each is a button and the heading of the screen it opens.
  'liveRoom.join': 'Join a room',
  'liveRoom.start': 'Start a room',
  // The name of the arrow button, not seen.
  'liveRoom.backToBand': 'Back to Band',
  'liveRoom.open': 'Open room',
  'liveRoom.leave': 'Leave room',
  // Ends the room for everybody; only the leader has it.
  'liveRoom.end': 'End room',
  'liveRoom.nickname': 'Nickname',
  'liveRoom.pin': 'PIN',
  'liveRoom.pinOf': 'PIN {pin}',
  // The heading above the list of people; the list may be empty.
  'liveRoom.people': 'In the room',
  // The leader in that list, in place of a nickname.
  'liveRoom.leader': 'Leader',
  // The person of that list who holds this device.
  'liveRoom.you': '{nickname} (you)',
  // Whether a person of that list is connected now; the word must fit a man and a woman.
  'liveRoom.online': 'Online',
  'liveRoom.offline': 'Offline',
  'liveRoom.noMembers': 'No members yet',
  'liveRoom.members': { one: '{count} member', other: '{count} members' },
  // Nobody else can ask to join: the state of the room, also on the button that is `lock` while it is open. `lockRoom` is the name of that button, not seen.
  'liveRoom.locked': 'Locked',
  'liveRoom.lock': 'Lock',
  'liveRoom.lockRoom': 'Lock room',
  // The leader's switch next to a member: they may change the song for everyone. The second text is its name, not seen.
  'liveRoom.memberCanSwitch': 'Can switch',
  'liveRoom.memberCanSwitchName': 'Can switch: {nickname}',
  // Somebody asks the leader to join; the second text when there are more of them.
  'liveRoom.wantsToJoin': '{nickname} wants to join',
  'liveRoom.wantToJoin': { one: '{count} person wants to join', other: '{count} people want to join' },
  // The leader's answers to one person.
  'liveRoom.letIn': 'Let in',
  'liveRoom.reject': 'Reject',

  // The Band screen; its heading is `tabs.band`. What a live room is, above the buttons Join a room and Start a room.
  'band.intro': 'Play one setlist together. When the leader changes the song, everyone follows.',

  // The band access key: the window that asks for it before a room starts, also opened from Settings. `title` is also the label of its field and of the key in Settings.
  'bandKey.title': 'Band access key',
  'bandKey.text': 'Starting a room needs a band access key. Joining a room does not.',
  // For every key that cannot be used but an expired one; it never says why.
  'bandKey.invalid': 'Invalid key.',
  // The right key, past its last day. The button `bandKey.request` below prepares the e-mail; the same key works again once extended.
  'bandKey.expired': 'The key has expired. Request access to extend it.',
  // How to get a key: three steps and the button that prepares an e-mail (`mail.bandKey.subject`).
  'bandKey.help.title': 'No key yet?',
  'bandKey.help.ask': 'Ask for a key by e-mail. It is free for bands invited to try live rooms.',
  'bandKey.help.get': 'You get one key for your band.',
  'bandKey.help.enter': 'Enter it here once. This device keeps it.',
  'bandKey.request': 'Request access',

  // The Settings screen; its heading is `menu.settings`. Each group of settings has a heading: `language`, `chords`, `playMode`, `theme`, `sync`, `liveRoom.title` and `data`.
  'settings.language': 'Language',
  // The value that follows the browser; {language} is the own name of the language it means now, e.g. 'Automatic (Slovenčina)'.
  'settings.language.auto': 'Automatic ({language})',
  'settings.language.auto.text': 'The language of your browser.',
  'settings.chords': 'Chords',
  // How the app shows the chords of every song. The other two choices are `notation.international.choice` and `notation.german.choice`.
  'settings.notation': 'Chord notation',
  'settings.notation.asWritten': 'As written',
  'settings.notation.asWritten.text': 'Chords as typed in each song.',
  // H, B and Bb are written chords; keep them in every language. The notations are named as in `notation.international` and `notation.german`.
  'settings.notation.international.text': 'Songs in German notation show H as B and B as Bb.',
  'settings.notation.german.text': 'Songs in International notation show B as H and Bb as B.',
  // {notSure} is the name of the choice in the form of the song, `notation.unknown`: use quotes where it would need an ending.
  'settings.notation.note': 'Songs keep their own notation; only the display changes. Songs with notation {notSure} are always shown as written.',
  'settings.playMode': 'Play mode',
  // A checkbox and the text below it.
  'settings.showVideos': 'Show videos in play mode',
  'settings.showVideos.text': 'Songs with a YouTube link show the video at the end of the song, as in the Song view.',
  // The heading and also the name of the choice below it: how light or dark the app is.
  'settings.theme': 'Theme',
  'settings.theme.auto': 'Automatic',
  'settings.theme.auto.text': 'Follows the system setting.',
  'settings.theme.light': 'Light',
  'settings.theme.light.text': 'Light colors, also when the system is dark.',
  'settings.theme.dark': 'Dark',
  'settings.theme.dark.text': 'Dark colors, also when the system is light.',
  // The colour of buttons and chords. The names stand below small round swatches: one short word each. The last four are pairs of a deep and a light colour: navy and sky blue, deep green and mint, red-orange and yellow, burgundy and pink.
  'settings.accent': 'Accent colour',
  'settings.accent.orange': 'Orange',
  'settings.accent.blue': 'Blue',
  'settings.accent.teal': 'Teal',
  'settings.accent.violet': 'Violet',
  'settings.accent.pink': 'Pink',
  'settings.accent.graphite': 'Graphite',
  'settings.accent.ocean': 'Ocean',
  'settings.accent.forest': 'Forest',
  'settings.accent.sunset': 'Sunset',
  'settings.accent.berry': 'Berry',
  'settings.sync': 'Sync',
  // The button of the window that asks for the band access key, when it is opened from Settings.
  'settings.saveKey': 'Save key',
  'settings.data': 'Data',
  'settings.data.text': 'Delete all songs and setlists on this device and start again with the sample songs.',

  // Reset data: `open` is the button in Settings, `question` the title of its window, `reset` the button that does it, `title` the title of the message when it failed.
  'resetData.open': 'Reset data…',
  'resetData.question': 'Reset data?',
  'resetData.text': 'All songs and setlists on this device will be deleted, and the sample songs and the sample setlist come back, as on the first start. There is no undo.',
  // {item} is the item of the menu, `menu.backUp`, and {screen} the name of the screen, `tabs.songs`; ⋯ is the button of the menu.
  'resetData.backUpFirst': 'To keep a copy, choose {item} in the ⋯ menu of the {screen} screen first.',
  // The setlist a leader sent; the second text when this device is still in the room.
  'resetData.guestSetlist': 'The setlist “{name}” from a live room will be deleted too. It is not in the backup.',
  'resetData.guestSetlistInRoom': 'The setlist “{name}” from a live room will be deleted too, and this device leaves the room. It is not in the backup.',
  // Only while a cloud is connected.
  'resetData.cloud': 'This device will also be disconnected from your cloud. The copy in your cloud stays: connect again and sync to bring it back.',
  'resetData.reset': 'Reset',
  'resetData.title': 'Reset data',
  'resetData.failed': "Could not reset the data. The device's storage is full or not available. Nothing was changed.",

  // The Live room section of Settings: the nickname and the band access key.
  'liveRoomSettings.nickname.hint': 'Filled in when you join a room. You can change it there.',
  'liveRoomSettings.noKey': 'Needed only to start a room. Joining works without it.',
  'liveRoomSettings.enterKey': 'Enter key',
  'liveRoomSettings.removeKey.question': 'Remove the band access key?',
  'liveRoomSettings.removeKey.text': 'To start a room again, you will need to enter the key again.',

  // The Start a room screen. `create` is the button, `creating` shows on it while it works.
  'startRoom.name': 'Room name',
  'startRoom.name.hint': 'Everyone who enters the PIN sees this name.',
  // The heading above the setlists to choose one from.
  'startRoom.setlist': 'Setlist',
  'startRoom.create': 'Create room',
  'startRoom.creating': 'Creating…',
  'startRoom.empty.title': 'No setlist with songs',
  'startRoom.empty.text': 'A room plays one setlist. Add songs to a setlist first.',
  // Why this device cannot start a room now. {screen} is the name of the screen, `tabs.band`.
  'startRoom.asking': 'This device is asking to join a live room. Cancel it on the {screen} screen first.',
  'startRoom.inRoom': 'This device is in the live room “{room}”. Leave it on the {screen} screen first.',
  'startRoom.leads': 'This device leads the live room “{room}”. End it before you start another one.',

  // The Join a room screen. `join` is the button, `joining` shows on it until the room answers.
  'joinRoom.join': 'Join',
  'joinRoom.joining': 'Joining…',
  'joinRoom.pin.hint': 'The leader of the room tells you the PIN.',
  'joinRoom.nickname.hint': 'The band sees this name.',
  'joinRoom.leads': 'This device leads a live room, so it cannot join another one.',
  // While the leader decides; use a colon or quotes where the nickname would need an ending, and no past tense that tells a man from a woman: "Your request to join as: {nickname}."
  'joinRoom.askedAs': 'You asked to join as {nickname}.',
  // The leader let the user in: the heading, and the setlist that came; {songs} is `common.songs`.
  'joinRoom.in': 'You are in',
  'joinRoom.setlistReady': '{name}, {songs}. The setlist is on this device and plays offline too.',

  // The room this device is in as a member: its state on the Band screen and on Join a room.
  // In place of the room's name until the room answers.
  'memberRoom.joining': 'Joining a room',
  'memberRoom.waiting': 'Waiting for the leader to let you in…',
  'memberRoom.gettingSetlist': 'Getting the setlist…',
  'memberRoom.setlistNotSaved': 'The setlist could not be saved on this device.',
  'memberRoom.connected': 'Connected',
  'memberRoom.leave.question': 'Leave the room “{room}”?',
  'memberRoom.leave.text': 'The setlist stays on this device.',
  'memberRoom.leave': 'Leave',

  // The screen of a room this device leads.
  // {when} is `time.todayAt`, `time.tomorrowAt` or `time.dateAt`.
  'ledRoom.ends': 'Ends {when}',
  // Sends `room.invite`; where the browser cannot share, the button copies it.
  'ledRoom.shareLink': 'Share link',
  'ledRoom.copyLink': 'Copy link',
  'ledRoom.copyFailed': 'Could not copy. Tell your band the PIN.',
  // In place of Share link.
  'ledRoom.locked': 'Locked. Nobody else can join.',
  // The button that opens the question about who wants to join.
  'ledRoom.answer': 'Answer',
  // No members yet, in an open and in a locked room.
  'ledRoom.nobody': 'Nobody yet. Send the link to your band.',
  'ledRoom.nobodyLocked': 'Nobody yet. Unlock the room to let people in.',
  // The name of the button, not seen; use a colon where the nickname would need an ending.
  'ledRoom.removeName': 'Remove {nickname}',

  // The leader's questions: somebody wants to join (its title is `liveRoom.wantsToJoin`), remove a member, end the room.
  // How many others wait after this one; plural forms are allowed.
  'roomQuestion.moreWaiting': '{count} more waiting',
  // A checkbox: the person may change the song for everyone.
  'roomQuestion.canSwitch': 'Can switch songs for everyone',
  // Leaves the question unanswered; the person keeps waiting.
  'roomQuestion.later': 'Later',
  'roomQuestion.remove': 'Remove “{nickname}” from the room?',
  // About one person, man or woman.
  'roomQuestion.remove.text': 'They leave the room and keep the setlist on their device. They can ask to join again.',
  'roomQuestion.end': 'End the room for everybody?',
  'roomQuestion.end.text': 'Nobody can follow any more. The setlist stays on everyone’s device.',

  // The room in play mode. `room` is the name of the button that opens its panel, not seen, followed by the state: "Room, Following".
  'playRoom.room': 'Room',
  // What this device does in the room: leads it, may change the song for everyone, goes with the room's song, or shows another song. The words must fit a man and a woman.
  'playRoom.leading': 'Leading',
  'playRoom.canSwitch': 'Can switch',
  'playRoom.following': 'Following',
  'playRoom.onYourOwn': 'On your own',
  // The button back to the room's song; {position} is "3 / 12".
  'playRoom.follow': 'Follow · {position}',
  // The room is over for this device. The second text follows this one or another reason, `room.ended` or `room.removed`.
  'playRoom.noLongerIn': 'You are no longer in the room.',
  'playRoom.onlyForYourself': 'You now switch songs only for yourself.',
  // The name of the button, not seen.
  'playRoom.closeMessage': 'Close message',
  // The names of the two answers to one person, not seen; use a colon where the nickname would need an ending.
  'playRoom.rejectName': 'Reject {nickname}',
  'playRoom.letInName': 'Let in {nickname}',
  // Headings in the panel: the one song the room is at, or the whole setlist to choose from.
  'playRoom.songOfRoom': 'Song of the room',
  'playRoom.switchSong': 'Switch the song for everyone',
  // A small mark at the song the room is at.
  'playRoom.now': 'now',

  // The e-mails the app prepares for the user to send.
  'mail.feedback.subject': 'Setlist feedback',
  'mail.bandKey.subject': 'Live room — band access key',
  // The user writes after each colon.
  'mail.bandKey.body': 'Band name: \nContact person: \nE-mail or phone: \n',

  // The bar at the bottom of the Songs, Setlists and Band screens; `label` is its name, not seen.
  // The last three are also the headings of their screens.
  'tabs.label': 'Main',
  'tabs.songs': 'Songs',
  'tabs.setlists': 'Setlists',
  'tabs.band': 'Band',

  // The menu behind the button with three dots; `more` is the name of both, not seen. The
  // names of the exports are also the headings of their screens and messages.
  'menu.more': 'More',
  'menu.importFile': 'Import file',
  'menu.exportSongs': 'Export songs',
  'menu.exportSetlists': 'Export setlists',
  'menu.backUp': 'Back up everything',
  // Also the heading of its screen.
  'menu.settings': 'Settings',
  'menu.about': 'About Setlist',
  'menu.startLiveRoom': 'Start live room',
  'menu.exportSetlist': 'Export setlist',
  'menu.exportSong': 'Export song',
  'menu.printSong': 'Print song',

  // The search field above a list of songs; the placeholder must fit a narrow phone. `label` is its name, not seen.
  'search.placeholder': 'Search title, artist, tag',
  'search.label': 'Search songs',
  // The name of the row of tags below the search field, not seen.
  'tagFilter.label': 'Filter by tag',

  // The Songs screen.
  'songs.add': 'Add song',
  // Below the heading while searching: 3 of all 42 songs show.
  'songs.shownOfAll': '{shown} of {all}',
  'songs.empty.title': 'No songs yet',
  'songs.empty.text': 'Add your first song, or import a file you exported before.',
  // {text} is what the user searched for, {tag} the tag that is on.
  'songs.noMatch.title': 'No songs match “{text}”',
  'songs.noMatch.titleInTag': 'No songs match “{text}” in “{tag}”',
  'songs.noMatch.text': 'Search looks in titles, artists and tags.',
  'songs.noMatch.clear': 'Clear search',

  // The Setlists screen. `new` is the button and the title of its window with the field `name`, which also shows when a setlist is renamed; `create` is the button that saves.
  'setlists.new': 'New setlist',
  'setlists.create': 'Create',
  // The name of a setlist, not of a person.
  'setlists.name': 'Name',
  'setlists.empty.title': 'No setlists yet',
  'setlists.empty.text': 'A setlist holds the songs of one gig, in the order you play them.',
  // The names of the play button of a setlist, not seen; {name} is the name of the setlist: use quotes or a colon where the word would need an ending.
  'setlists.playSetlist': 'Play {name}',
  'setlists.continueSetlist': 'Continue {name}',

  // The Setlist screen; `back` is the name of the arrow button, not seen.
  'setlist.back': 'Back to setlists',
  'setlist.addSongs': 'Add songs',
  // The same button in the bottom bar, beside Play or Continue: at most about 10 letters.
  'setlist.bar.addSongs': 'Add songs',
  'setlist.empty.title': 'No songs yet',
  'setlist.empty.text': 'Choose songs from your songbook, in the order you play them.',

  // Edit setlist; `title` is also the name of the button that opens it. `back`, `remove`, `moveUp` and `moveDown` (one song of the list) are names of buttons, not seen.
  'setlistEdit.title': 'Edit setlist',
  'setlistEdit.back': 'Back to setlist',
  // The name of the button with a pencil, not seen, and the title of its window.
  'setlistEdit.rename': 'Rename setlist',
  'setlistEdit.noSongs': 'No songs in this setlist.',
  'setlistEdit.remove': 'Remove from setlist',
  'setlistEdit.moveUp': 'Move up',
  'setlistEdit.moveDown': 'Move down',
  'setlistEdit.delete': 'Delete setlist',
  'setlistEdit.delete.question': 'Delete “{name}”?',
  'setlistEdit.delete.text': 'The songs stay in your library.',

  // The screen that chooses the songs of a setlist.
  'songPicker.title': 'Choose songs',

  // The bar at the top of the Song view and play mode: names of buttons, not seen; `textSize` names the two buttons A− and A+.
  'stage.columns': 'Columns',
  'stage.textSize': 'Text size',
  'stage.smallerText': 'Smaller text',
  'stage.largerText': 'Larger text',

  // The song on the Song view and in play mode.
  // On paper only, between the artist and the key: "Percy Montrose · Key: C".
  'song.printedKey': 'Key:',
  // Where the song's text comes from, e.g. the name of a website; below the song.
  'song.source': 'Source: {source}',
  // The name of the button "+2" after the first three tags, not seen.
  'song.moreTags': { one: 'Show {count} more tag', other: 'Show {count} more tags' },
  // The button of a private note longer than five lines: shows the whole note, then folds it.
  'songNote.more': 'More',
  'songNote.less': 'Less',

  // The panel below the key of a song. `title` is also the button of a song without a key.
  'transpose.title': 'Transpose',
  'transpose.down': 'Transpose down',
  'transpose.up': 'Transpose up',
  // Below the key in the panel: the song is not transposed, or by how much; {shift} is the count with its sign, "+3" or "−2".
  'transpose.originalKey': 'original key',
  'transpose.semitones': { one: '{shift} semitone', other: '{shift} semitones' },
  'transpose.reset': 'Reset',
  // {key} is the original key, e.g. Am.
  'transpose.resetTo': 'Reset to {key}',

  // Chords the app cannot read: the mark of one in the song, the warning after the key and its panel. The names are not seen.
  'unreadable.chord': "Can't be transposed",
  'unreadable.name': "Chords that can't be transposed",
  'unreadable.nameWithCount': "Chords that can't be transposed: {count}",
  'unreadable.heading': { one: "{count} chord can't be transposed", other: "{count} chords can't be transposed" },
  // The key of the song in the list of these chords.
  'unreadable.key': 'Key {key}',
  // Why; H and B are written chords, "B flat" is the note. The notations are named as in `notation.international` and `notation.german`.
  'unreadable.hint.international': 'In International notation H is not a note name.',
  'unreadable.hint.german': 'In German notation B already means B flat.',
  // For any notation, e.g. a chord CΔ7. This text and the next one also show for a single chord: a form may say "this chord" and "it".
  'unreadable.hint.unknown': { one: "The app doesn't know these chords.", other: "The app doesn't know these chords." },
  // A sentence of its own after one of the three above; "Edit" is the form of the song, `common.editSong`.
  'unreadable.fixInEdit': { one: 'Fix them in Edit.', other: 'Fix them in Edit.' },
  'unreadable.switchToInternational': 'Switch to International',
  'unreadable.switchToGerman': 'Switch to German',

  // The video of a song; {title} is the title of the song.
  'video.title': 'Video',
  'video.openInYoutube': 'Open in YouTube',
  'video.play': 'Play video',
  // The name of the same button and of the player, not seen.
  'video.playTitle': 'Play video: {title}',
  'video.player': 'Video: {title}',
  'video.offline': 'The video needs an internet connection.',

  // Add to setlist in the Song view: the button (a plus stands before its word) and its window.
  'addToSetlist.button': 'Setlist',
  'addToSetlist.title': 'Add to setlist',
  // {screen} is the name of the screen, `tabs.setlists`.
  'addToSetlist.noSetlists': 'No setlists yet. Create one on the {screen} screen.',
  // {songs} is `common.songs`; the setlist can take no more songs.
  'addToSetlist.full': '{songs} · full',

  // Play mode: the bar at the bottom; `label` (playing the setlist, not a sound), `previous` and `next` are names, not seen.
  'play.label': 'Play',
  'play.previous': 'Previous song',
  'play.next': 'Next song',
  // Below the position "3 / 12": the title of the next song, or the last song is shown.
  'play.nextSong': 'Next: {title}',
  'play.end': 'End of setlist',

  // New song and Edit song: the form. The labels of the fields are also the names in
  // "Filled in: Title, Artist, Key." and the titles of the help windows.
  'songForm.new': 'New song',
  'songForm.title': 'Title',
  'songForm.artist': 'Artist',
  'songForm.key': 'Key',
  // An example inside the empty field; Am is a key.
  'songForm.key.example': 'e.g. Am',
  'songForm.format': 'Format',
  'songForm.notation': 'Notation',
  'songForm.text': 'Text',
  'songForm.note': 'Private note',
  'songForm.note.example': 'e.g. capo 3, slower intro',
  'songForm.note.hint': 'Optional, not sent to a live room, but included when you export or sync the song.',
  'songForm.source': 'Source',
  'songForm.source.hint': 'Optional, e.g. the name of a website',
  'songForm.video': 'Video',
  'songForm.video.hint': 'Optional, a YouTube link, e.g. https://youtu.be/…',
  // A small mark below a field the app filled in from the pasted text.
  'songForm.fromText': 'from text',
  // The last line of the form: when the song was added and edited (both words speak of the song); the dates are "28 Nov 2026".
  'songForm.idLine': 'ID {id} · added {added}',
  'songForm.idLineEdited': 'ID {id} · added {added} · edited {edited}',
  'songForm.saveFailed': "Could not save the song. The device's storage is full or not available. Your text is still here — copy it somewhere safe.",
  'songForm.deleteFailed': "Could not delete the song. The device's storage is full or not available. Your text is still here — copy it somewhere safe.",
  'songForm.delete': 'Delete song',
  'songForm.delete.question': 'Delete “{title}”?',
  'songForm.delete.text': 'This cannot be undone.',
  // Cancel with unsaved changes.
  'songForm.discard.question': 'Discard changes?',
  'songForm.discard.keep': 'Keep editing',
  'songForm.discard': 'Discard',
  // The form opened again after it was left without Save.
  'songForm.draft.title': 'Unsaved changes',
  'songForm.draft.edited': 'You left this song with changes that are not saved yet.',
  'songForm.draft.new': 'You left a new song that is not saved yet.',
  'songForm.draft.continue': 'Continue editing',

  // The formats of a song's text; the other one is ChordPro.
  'format.plain': 'Chords over lyrics',

  // The chord notations: the choice with its example, and the name alone in the help.
  'notation.international.choice': 'International — B, Bb',
  'notation.german.choice': 'German — H, B',
  'notation.unknown.choice': 'Not sure — chords shown as written',
  'notation.international': 'International',
  'notation.german': 'German',
  'notation.unknown': 'Not sure',

  // The "?" next to Format and Notation; `name` is the name of the button, {title} the label of the field.
  'help.name': 'Help: {title}',
  // {name} is the name of the format, in bold.
  'help.format.plain': '{name} — a line of chords above each line of lyrics, as on most song websites:',
  // The chords stand above their syllables: keep them in place when the lyrics change (\n ends a line).
  'help.format.plain.example': 'G           C        G\nAmazing grace, how sweet',
  'help.format.chordpro': '{name} — chords in square brackets, right before the syllable they belong to. Chords stay on their syllables when a line wraps on a small screen:',
  // The same lyrics as in the example above.
  'help.format.chordpro.example': '[G]Amazing [C]grace, how [G]sweet',
  // The placeholders are what the user writes in the text: {sov} and {eov} around a verse,
  // {soc} and {eoc} around a chorus, {comment} is "{c: Capo 2}".
  'help.format.directives': 'In ChordPro, {sov} and {eov} mark a verse, {soc} and {eoc} the chorus, and {comment} adds a comment.',
  'help.notation.intro': 'Which letter means which chord in this song:',
  // {name} is the name of the notation, in bold; {b}, {bb} and {h} are the written chords B, Bb and H.
  // The B outside the placeholders is the note a semitone below C, "B flat" the one below it.
  'help.notation.international': '{name} — {b} is B, {bb} is B flat. Used in English songbooks.',
  'help.notation.german': '{name} — {h} is B, {b} is B flat. Used in Slovak, Czech and German songbooks.',
  'help.notation.unknown': '{name} — choose this when you do not know. Chords are always shown as written.',
  'help.notation.why': 'The notation tells the app what {b} means when it transposes the song or shows its chords in the notation chosen in Settings.',

  // The Tags field of the song form. `ofSong` and `suggested` are the names of the two groups of tags, not seen.
  'tagField.ofSong': 'Tags of this song',
  'tagField.placeholder': 'Add a tag',
  'tagField.add': 'Add',
  'tagField.suggested': 'Suggested tags',
  'tagField.addTag': 'Add tag {tag}',
  'tagField.removeTag': 'Remove tag {tag}',

  // The block above the fields of New song: paste a song, and the fields fill in.
  'startBlock.title': 'Paste a song',
  'startBlock.text': 'Copy a ChordPro text, then paste it here. The fields fill in by themselves.',
  'startBlock.paste': 'Paste from clipboard',
  'startBlock.pasteAgain': 'Paste again',
  'startBlock.undo': 'Undo paste',
  'startBlock.byHand': 'or fill in the song by hand',
  // In place of the paste area once the user typed a text into the Text field.
  'startBlock.typed': 'Song text in the form.',
  // {fields} are labels of the form: "Title, Artist, Key".
  'startBlock.pasted': 'Text pasted. Filled in: {fields}.',
  'startBlock.pastedNothing': 'Text pasted. Nothing to fill in.',
  'startBlock.fromFile': 'Text from the file. Filled in: {fields}.',
  'startBlock.fromFileNothing': 'Text from the file. Nothing to fill in.',
  'startBlock.clipboardEmpty': 'The clipboard is empty. Copy the song text first.',
  // {field} is the label of the field, `songForm.text`.
  'startBlock.clipboardFailed': 'The clipboard was not pasted. Tap again, or paste the text into the {field} field.',
  'startBlock.replace.question': 'Replace the text?',
  'startBlock.replace.text': 'The song text you have will be replaced by the pasted one.',
  'startBlock.replace': 'Replace',

  // The window with the prompt for an AI chat; the prompt itself stays in English.
  'aiPrompt.open': 'No ChordPro yet? Use the AI prompt',
  'aiPrompt.title': 'AI prompt',
  // {button} is the name of the button, `startBlock.paste`.
  'aiPrompt.text': "Copy this prompt into an AI chat together with a photo, a PDF or the text of a song. Then copy the AI's answer and tap {button}.",
  // The name of the box with the prompt, not seen.
  'aiPrompt.label': 'Prompt',
  'aiPrompt.copy': 'Copy to clipboard',
  'aiPrompt.copyFailed': 'Could not copy. Select the prompt and copy it by hand.',

  // Export songs and Export setlists; `export` is the button. The message stands for every export and the backup.
  'export.export': 'Export',
  'export.noSetlists': 'No setlists yet.',
  'export.readFailed': "Could not read your songs. The device's storage is not available.",

  // Import file: why a file cannot be imported. The title of the message is `menu.importFile`.
  'import.error.notRead': 'Could not read the file.',
  'import.error.tooBig': 'The file is too big: {size} MB, at most {max} MB.',
  'import.error.notSetlistFile': 'This is not a Setlist file.',
  'import.error.newerVersion': 'This file was made by a newer version of Setlist. Update the app, then import it again.',
  'import.error.tooManySongs': 'The file holds too many songs: {count}, at most {max}.',
  'import.error.tooManySetlists': 'The file holds too many setlists: {count}, at most {max}.',
  'import.error.noItems': 'The file has no songs or setlists.',
  'import.error.notText': 'This is not a Setlist file or a song text.',
  'import.error.notUtf8': 'Could not read the song text. Save the file as UTF-8 text, then import it again.',
  'import.error.emptyFile': 'The file is empty.',
  // {length} is the count written as "61 200"; it is always more than {max}, "50 000".
  'import.error.textTooLong': { one: 'The song text is too long: {length} character, at most {max}.', other: 'The song text is too long: {length} characters, at most {max}.' },
  'import.saveFailed': "Could not import. The device's storage is full or not available. Nothing was changed.",
  // The question when songs or setlists of the file differ from those on the device; the second title when a setlist is among them.
  'import.conflicts.titleSongs': 'Some songs differ from yours',
  'import.conflicts.titleItems': 'Some items differ from yours',
  'import.conflicts.label': 'These differ from your versions:',
  // The last line of a long list; plural forms are allowed.
  'import.conflicts.more': 'and {count} more',
  // "Mine" is my version of each song and setlist that differs, one or more.
  'import.conflicts.replace': 'Replace mine',
  'import.conflicts.skip': 'Skip',
  // The line above that list: "In the file: 12 new songs and 1 new setlist, 3 songs you already have, 2 songs that differ."
  // {parts} are up to three texts with commas between them: new, already, differ. {items} is "3 songs", "1 setlist"
  // or "3 songs and 1 setlist", and the form is chosen by all of them together (2 songs and 3 setlists: the form of 5).
  // So no word may agree with {items} in gender or number: put {items} last, "you already have {items}", "different: {items}".
  'import.summary': 'In the file: {parts}.',
  'import.newSongs': { one: '{count} new song', other: '{count} new songs' },
  'import.newSetlists': { one: '{count} new setlist', other: '{count} new setlists' },
  'import.summary.already': '{items} you already have',
  'import.summary.differ': { one: '{items} that differs', other: '{items} that differ' },
  // The result, one line each; {items} is "12 songs", "1 setlist" or "12 songs, 1 setlist".
  'import.done': 'Import done',
  'import.nothing': 'Nothing to import',
  'import.added': 'Added: {items}.',
  'import.replaced': 'Replaced: {items}.',
  'import.already': 'Already on this device: {items}.',
  // The form is chosen by all the items together, so no word may agree with {items} in gender or number: "Skipped as different: {items}. Your versions stay."
  'import.skipped': { one: 'Skipped: {items} that differs, yours was kept.', other: 'Skipped: {items} that differ, yours were kept.' },
  // Here {items} is made of the two texts below.
  'import.leftOut': 'Left out: {items}.',
  'import.damagedSongs': { one: '{count} damaged song', other: '{count} damaged songs' },
  'import.damagedSetlists': { one: '{count} damaged setlist', other: '{count} damaged setlists' },

  // The setlist a leader sent, kept after the room ended: its card on the Band screen.
  'guestSetlist.title': 'Setlist from your last room',
  'guestSetlist.text': 'The leader shared this setlist with you. It stays on this device and plays offline, until you remove it or join another room.',
  // {when} is `time.todayAt` or `time.dateAt`; {room} is the name of the room: use quotes where it would need an ending.
  'guestSetlist.from': 'From the room {room}, {when}',
  'guestSetlist.remove.question': 'Remove “{name}”?',
  'guestSetlist.remove.text': 'The setlist from the room and its songs will be removed from this device. Your library stays as it is.',
  // Saved to the user's songs: `save` is the button and the title of the message, then the same question and result as an import.
  'guestSetlist.save': 'Save to my library',
  'guestSetlist.saveFailed': "Could not save the setlist. The device's storage is full or not available. Nothing was changed.",
  // {parts} as in `import.summary`.
  'guestSetlist.summary': 'In the setlist: {parts}.',
  'guestSetlist.saved': 'Saved to your library',
  'guestSetlist.alreadySaved': 'Already in your library',

  // The Sync section of Settings; {cloud} is the name of the provider, "Google Drive".
  // On a test address of the app; {address} is the right one.
  'sync.preview': 'Sync works only in the app at {address}.',
  'sync.intro': 'Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of your own {cloud}.',
  // The same when there are more providers to choose from.
  'sync.introAnyCloud': 'Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of your own cloud.',
  'sync.connect': 'Connect {cloud}',
  'sync.never': 'Not synced yet',
  // {when} is `time.todayAt` or `time.dateAt`.
  'sync.last': 'Last synced {when}',
  'sync.now': 'Sync now',
  // On the same button while it works.
  'sync.syncing': 'Syncing…',
  'sync.disconnect': 'Disconnect',
  // How a sync ended. {count} changes came to this device, {sent} went to the cloud; either may be 0. {sent} does not choose a form: write it without a noun, "sent: {sent}".
  'sync.synced': { one: 'Synced. {count} change received, {sent} sent.', other: 'Synced. {count} changes received, {sent} sent.' },
  'sync.upToDate': 'Synced. Everything was up to date.',
  'sync.cancelled': 'Sync cancelled. Nothing was changed.',
  'sync.signInCancelled': 'Not connected. You cancelled the sign-in.',
  'sync.signInNotFinished': 'Sign-in did not finish. Try again.',
  // {link} is the next text, a link.
  'sync.disconnected': "Disconnected. Your copy in {cloud} stays. To remove the app's access, open {link}.",
  // {account} is the name of the company, "Google".
  'sync.accountSettings': "your {account} account's settings",
  'sync.failed.offline': 'You are offline. Connect to the internet and try again.',
  'sync.failed.denied': '{cloud} refused access. Connect again.',
  'sync.failed.cloudFull': 'Your {cloud} is full. Nothing was sent.',
  'sync.failed.tooBig': 'Your library is too big to sync. Nothing was sent.',
  'sync.failed.busy': 'Another device was syncing at the same time. Try again.',
  'sync.failed.changedMeanwhile': 'Another device synced meanwhile. Sync again.',
  'sync.failed.storage': "Could not save on this device. The device's storage is full or not available. Nothing was changed.",
  'sync.failed.newerVersion': 'Update the app on this device, then sync again.',
  'sync.failed.damaged': 'The copy in {cloud} cannot be read. Nothing was changed.',
  'sync.failed.unavailable': '{cloud} is not available now. Try again later.',

  // The question of a sync about what was changed on the device and in the cloud, then one step for each song or setlist.
  'syncConflicts.title': 'Changed on both sides',
  // {items} is "3 songs", "1 setlist" or "3 songs and 1 setlist"; the form is chosen by all of them together, so no word may agree with {items} in gender or number: "Changes on this device and in your cloud since the last sync: {items}."
  'syncConflicts.summary': {
    one: '{items} was changed on this device and in your cloud since the last sync. Decide for each which version to keep.',
    other: '{items} were changed on this device and in your cloud since the last sync. Decide for each which version to keep.',
  },
  'syncConflicts.resolve': 'Resolve',
  // The step: the second of 4.
  'syncConflicts.counter': '{number} of {all}',
  // The two versions, each a heading with its details below.
  'syncConflicts.thisDevice': 'This device',
  'syncConflicts.yourCloud': 'Your cloud',
  // The length of a song's text.
  'syncConflicts.lines': { one: '{count} line', other: '{count} lines' },
  'syncConflicts.tags': 'Tags: {tags}',
  'syncConflicts.noTags': 'No tags',
  'syncConflicts.note': 'Private note: {note}',
  'syncConflicts.noNote': 'No private note',
  // "Mine" is the version on this device, of one song or setlist (of more with the checkbox below).
  'syncConflicts.keepMine': 'Keep mine',
  // The version in the cloud.
  'syncConflicts.keepCloud': "Keep the cloud's",
  // A checkbox; {count} are the songs and setlists after this one; plural forms are allowed.
  'syncConflicts.sameForRest': 'Do the same for the remaining {count}',

  // The message of an unexpected error, over any screen; its buttons are `common.close` and `common.reload`.
  'errorNotice.title': 'Something went wrong',
  'errorNotice.text': 'Reloading the app usually fixes it. Nothing was deleted. Text you typed stays on screen if you close this.',
  // The bar at the top after the app was updated in another tab; its button is `common.reload`.
  'updateNotice.text': 'The app was updated.',

  // The About screen.
  'about.pitch': 'Your songs and setlists, ready for the stage.',
  'about.author': 'Made by Slavomir Hudak · Halite Studios',
  'about.profile': 'Play Setlist on {network}',
  'about.guide.title': 'User guide',
  'about.guide.note': 'New here? Learn how to use Setlist.',
  'about.guide.open': 'Open',
  'about.links': 'Links',
  'about.homepage': 'Homepage',
  'about.terms': 'Terms and privacy',
  'about.feedback': 'Feedback',
  // Followed by the e-mail address on its own line.
  'about.feedback.label': 'If something is missing or not working, write to me. Just have a question, or something isn\'t clear? Don\'t hesitate to get in touch.',
  'about.copy': 'Copy address',
  'about.copyFailed': 'Could not copy. Select the address and copy it.',
  'about.note': 'Play it wrong once, it\'s a mistake. Play it wrong twice, it\'s jazz :-)',
  'about.wish': 'Break a leg!',
};

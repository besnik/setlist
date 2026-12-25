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
  'common.songs': { one: '{count} song', other: '{count} songs' },
  'common.setlists': { one: '{count} setlist', other: '{count} setlists' },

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

  // The backup reminder on the Songs screen.
  'backup.none': 'No backup yet',
  'backup.last': { one: 'Last backup: {count} day ago', other: 'Last backup: {count} days ago' },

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
  'room.invite': 'Join our live room “{name}” in Setlist.\nPIN {pin} (in the app: Band → Join a room)\nNo app? {link}',

  // The e-mails the app prepares for the user to send.
  'mail.feedback.subject': 'Setlist feedback',
  'mail.bandKey.subject': 'Live room — band access key',
  // The user writes after each colon.
  'mail.bandKey.body': 'Band name: \nContact person: \nE-mail or phone: \n',

  // The bar at the bottom of the Songs, Setlists and Band screens; `label` is its name, not seen.
  'tabs.label': 'Main',
  'tabs.songs': 'Songs',
  'tabs.setlists': 'Setlists',
  'tabs.band': 'Band',

  // The About screen.
  'about.pitch': 'Your songs and setlists, ready for the stage.',
  'about.author': 'Made by Slavomir Hudak · Halite Studios',
  'about.version': 'Version {version}',
  'about.guide.title': 'User guide',
  'about.guide.note': 'New here? Learn how to use Setlist.',
  'about.guide.open': 'Open',
  'about.links': 'Links',
  'about.homepage': 'Homepage',
  'about.terms': 'Terms and privacy',
  'about.feedback': 'Feedback',
  // Followed by the e-mail address on its own line.
  'about.feedback.label': 'A problem, a question or an idea:',
  'about.copy': 'Copy address',
  'about.copied': 'Copied',
  'about.copyFailed': 'Could not copy. Select the address and copy it.',
  'about.note': 'Free and open source under the MIT license. Your songs stay on this device unless you share or sync them.',
};

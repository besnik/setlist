// Import messages (product spec import-export.md, "Checking the file", "Conflicts",
// "Result", "Saving fails", "A song text"): the words of the messages and of the conflict question an
// import shows, from the codes and numbers of the domain (domain/library-file.js,
// domain/import-plan.js, domain/import-kind.js), which never word anything themselves. Every message has a
// title and one or more lines; the flow (ui/import-flow.js) shows it in a dialog with
// one button, Close. The messages hold only numbers; the conflict question also holds
// the names of the songs and setlists that differ, as plain text (they are escaped
// where the flow renders them). Pure: codes and numbers in, texts out.

import { FILE_LIMITS } from '../../domain/library-file.js';
import { SONG_FIELD_LIMITS } from '../../domain/song-fields.js';

/** @typedef {{ title: string, lines: string[] }} Message */

/** The title of the messages of a file that cannot be imported, and of a failed save. */
export const IMPORT_TITLE = 'Import file';

/** The message when the chosen file cannot be read. */
export const FILE_READ_FAILURE = 'Could not read the file.';

/**
 * What differs between an import of a file and Save to my library of a guest setlist
 * (live-room.md): there is no file to speak of.
 * @typedef {object} ImportWords
 * @property {string} title the title when saving fails
 * @property {string} saveFailure
 * @property {string} contents opens the summary line of the conflict question
 * @property {string} done the result's title when something was added or replaced
 * @property {string} nothing the result's title when nothing was
 */

/** @type {Readonly<ImportWords>} */
export const FILE_WORDS = Object.freeze({
  title: IMPORT_TITLE,
  saveFailure: "Could not import. The device's storage is full or not available. Nothing was changed.",
  contents: 'In the file',
  done: 'Import done',
  nothing: 'Nothing to import',
});

/** @type {Readonly<ImportWords>} */
export const GUEST_WORDS = Object.freeze({
  title: 'Save to my library',
  saveFailure: "Could not save the setlist. The device's storage is full or not available. Nothing was changed.",
  contents: 'In the setlist',
  done: 'Saved to your library',
  nothing: 'Already in your library',
});

/**
 * The message of a file that cannot be imported.
 * @param {import('../../domain/library-file.js').FileError} error
 * @returns {string}
 */
export function fileErrorText(error) {
  switch (error.code) {
    case 'too-big': return `The file is too big: ${error.megabytes} MB, at most ${FILE_LIMITS.megabytes} MB.`;
    case 'not-setlist-file': return 'This is not a Setlist file.';
    case 'newer-version': return 'This file was made by a newer version of Setlist. Update the app, then import it again.';
    case 'too-many-songs': return `The file holds too many songs: ${error.count}, at most ${FILE_LIMITS.songs}.`;
    case 'too-many-setlists': return `The file holds too many setlists: ${error.count}, at most ${FILE_LIMITS.setlists}.`;
    case 'empty': return 'The file has no songs or setlists.';
    default: throw new Error(`fileErrorText: unknown error code '${/** @type {{ code: string }} */ (error).code}'.`);
  }
}

/**
 * The message of a song text that cannot go into the New song form (M202).
 * @param {import('../../domain/import-kind.js').SongTextError} error
 * @returns {string}
 */
export function songTextErrorText(error) {
  switch (error.code) {
    case 'not-text': return 'This is not a Setlist file or a song text.';
    case 'not-utf8': return 'Could not read the song text. Save the file as UTF-8 text, then import it again.';
    case 'empty': return 'The file is empty.';
    case 'too-long': return `The song text is too long: ${thousands(error.length)} characters, at most ${thousands(SONG_FIELD_LIMITS.text)}.`;
    default: throw new Error(`songTextErrorText: unknown error code '${/** @type {{ code: string }} */ (error).code}'.`);
  }
}

// 61200 → "61 200": the thousands apart, as the spec writes long numbers.
const thousands = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

// "1 song", "2 songs"; with a word between: "1 damaged song".
const count = (number, noun, adjective = '') => `${number} ${adjective && `${adjective} `}${noun}${number === 1 ? '' : 's'}`;

/**
 * "3 songs, 1 setlist" — only the numbers that are not zero.
 * @param {{ songs: number, setlists: number }} counts
 * @param {string} [adjective] e.g. 'damaged'
 */
function countsText({ songs, setlists }, adjective) {
  return [songs > 0 && count(songs, 'song', adjective), setlists > 0 && count(setlists, 'setlist', adjective)]
    .filter(Boolean).join(', ');
}

const total = ({ songs, setlists }) => songs + setlists;

/**
 * The result message of a saved import: "Import done", or "Nothing to import" when
 * nothing was added or replaced (or the other words); one line for each number that is not zero.
 * @param {import('../../domain/import-plan.js').ImportPlan['result']} result
 * @param {ImportWords} [words]
 * @returns {Message}
 */
export function importResultMessage({ added, replaced, already, skipped, damaged }, words = FILE_WORDS) {
  const lines = [];
  if (total(added) > 0) lines.push(`Added: ${countsText(added)}.`);
  if (total(replaced) > 0) lines.push(`Replaced: ${countsText(replaced)}.`);
  if (total(already) > 0) lines.push(`Already on this device: ${countsText(already)}.`);
  if (total(skipped) > 0) {
    const one = total(skipped) === 1;
    lines.push(`Skipped: ${countsText(skipped)} that ${one ? 'differs' : 'differ'}, ${one ? 'yours was' : 'yours were'} kept.`);
  }
  if (total(damaged) > 0) lines.push(`Left out: ${countsText(damaged, 'damaged')}.`);
  const title = total(added) + total(replaced) > 0 ? words.done : words.nothing;
  return { title, lines };
}

/** The most lines of the conflict list; the rest is counted ("and 5 more"). */
export const CONFLICT_LINES = 20;

/**
 * @typedef {object} ConflictQuestion
 * @property {string} title
 * @property {string} summary the summary line of the file
 * @property {string} label the label of the list
 * @property {string[]} lines one per conflict, at most CONFLICT_LINES
 * @property {string | null} more "and 5 more", or null when every conflict has a line
 */

/**
 * The texts of the conflict question, from the plan of the import.
 * @param {Pick<import('../../domain/import-plan.js').ImportPlan, 'conflicts' | 'summary'>} plan
 * @param {ImportWords} [words]
 * @returns {ConflictQuestion}
 */
export function conflictQuestion({ conflicts, summary }, words = FILE_WORDS) {
  const anySetlist = conflicts.some((conflict) => conflict.type === 'setlist');
  const line = (conflict) => (conflict.type === 'song'
    ? `${conflict.title} — ${conflict.artist || 'Unknown artist'}`
    : `${conflict.name} (setlist)`);
  const rest = conflicts.length - CONFLICT_LINES;
  return {
    title: anySetlist ? 'Some items differ from yours' : 'Some songs differ from yours',
    summary: summaryLine(summary, words),
    label: 'These differ from your versions:',
    lines: conflicts.slice(0, CONFLICT_LINES).map(line),
    more: rest > 0 ? `and ${rest} more` : null,
  };
}

/**
 * "In the file: 12 new songs, 3 songs you already have, 2 songs that differ." Each
 * part names its songs and setlists ("2 songs and 1 setlist that differ"); a part
 * whose numbers are zero is left out.
 * @param {import('../../domain/import-plan.js').ImportPlan['summary']} summary
 * @param {ImportWords} words
 */
function summaryLine({ songs, setlists }, words) {
  const both = (songCount, setlistCount, adjective) => [
    songCount > 0 && count(songCount, 'song', adjective), setlistCount > 0 && count(setlistCount, 'setlist', adjective),
  ].filter(Boolean).join(' and ');
  const differ = songs.differ + setlists.differ;
  const parts = [
    both(songs.new, setlists.new, 'new'),
    songs.already + setlists.already > 0 && `${both(songs.already, setlists.already)} you already have`,
    differ > 0 && `${both(songs.differ, setlists.differ)} that ${differ === 1 ? 'differs' : 'differ'}`,
  ].filter(Boolean);
  return `${words.contents}: ${parts.join(', ')}.`;
}

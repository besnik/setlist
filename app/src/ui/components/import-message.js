// Import messages (product spec import-export.md, "Checking the file", "Result",
// "Saving fails"): the words of the messages an import shows, from the codes and
// numbers of the domain (domain/library-file.js, domain/import-plan.js), which never
// word anything themselves. Every message has a title and one or more lines; the flow
// (ui/library-actions.js) shows it in a dialog with one button, Close. No field of the
// file is in them, only numbers. Pure: codes and numbers in, texts out.

import { FILE_LIMITS } from '../../domain/library-file.js';

/** @typedef {{ title: string, lines: string[] }} Message */

/** The title of the messages of a file that cannot be imported, and of a failed save. */
export const IMPORT_TITLE = 'Import file';

/** The message when the chosen file cannot be read. */
export const FILE_READ_FAILURE = 'Could not read the file.';

/** The message when saving the import fails. */
export const IMPORT_SAVE_FAILURE = "Could not import. The device's storage is full or not available. Nothing was changed.";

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
 * nothing was added or replaced; one line for each number that is not zero.
 * @param {import('../../domain/import-plan.js').ImportPlan['result']} result
 * @returns {Message}
 */
export function importResultMessage({ added, replaced, already, skipped, damaged }) {
  const lines = [];
  if (total(added) > 0) lines.push(`Added: ${countsText(added)}.`);
  if (total(replaced) > 0) lines.push(`Replaced: ${countsText(replaced)}.`);
  if (total(already) > 0) lines.push(`Already on this device: ${countsText(already)}.`);
  if (total(skipped) > 0) {
    const one = total(skipped) === 1;
    lines.push(`Skipped: ${countsText(skipped)} that ${one ? 'differs' : 'differ'}, ${one ? 'yours was' : 'yours were'} kept.`);
  }
  if (total(damaged) > 0) lines.push(`Left out: ${countsText(damaged, 'damaged')}.`);
  const title = total(added) + total(replaced) > 0 ? 'Import done' : 'Nothing to import';
  return { title, lines };
}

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
import { t } from '../texts.js';
import { countTexts, itemsText, setlistLine, songLine } from '../wording/library-items.js';

/** @typedef {{ title: string, lines: string[] }} Message */

/**
 * What differs between an import of a file and Save to my library of a guest setlist
 * (live-room.md): there is no file to speak of.
 * @typedef {object} ImportWords
 * @property {string} title the title when saving fails
 * @property {string} saveFailure
 * @property {(parts: string) => string} summary the summary line of the conflict question
 * @property {string} done the result's title when something was added or replaced
 * @property {string} nothing the result's title when nothing was
 */

/** @returns {ImportWords} */
export const fileWords = () => ({
  title: t('menu.importFile'),
  saveFailure: t('import.saveFailed'),
  summary: (parts) => t('import.summary', { parts }),
  done: t('import.done'),
  nothing: t('import.nothing'),
});

/** @returns {ImportWords} */
export const guestWords = () => ({
  title: t('guestSetlist.save'),
  saveFailure: t('guestSetlist.saveFailed'),
  summary: (parts) => t('guestSetlist.summary', { parts }),
  done: t('guestSetlist.saved'),
  nothing: t('guestSetlist.alreadySaved'),
});

/**
 * The message of a file that cannot be imported.
 * @param {import('../../domain/library-file.js').FileError} error
 * @returns {string}
 */
export function fileErrorText(error) {
  switch (error.code) {
    case 'too-big': return t('import.error.tooBig', { size: error.megabytes, max: FILE_LIMITS.megabytes });
    case 'not-setlist-file': return t('import.error.notSetlistFile');
    case 'newer-version': return t('import.error.newerVersion');
    case 'too-many-songs': return t('import.error.tooManySongs', { count: error.count, max: FILE_LIMITS.songs });
    case 'too-many-setlists': return t('import.error.tooManySetlists', { count: error.count, max: FILE_LIMITS.setlists });
    case 'empty': return t('import.error.noItems');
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
    case 'not-text': return t('import.error.notText');
    case 'not-utf8': return t('import.error.notUtf8');
    case 'empty': return t('import.error.emptyFile');
    case 'too-long': return t('import.error.textTooLong', { count: error.length, length: thousands(error.length), max: thousands(SONG_FIELD_LIMITS.text) });
    default: throw new Error(`songTextErrorText: unknown error code '${/** @type {{ code: string }} */ (error).code}'.`);
  }
}

// 61200 → "61 200": the thousands apart, as the spec writes long numbers.
const thousands = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

/** @type {import('../wording/library-items.js').CountWords} */
const NEW = { songs: (count) => t('import.newSongs', { count }), setlists: (count) => t('import.newSetlists', { count }) };

/** @type {import('../wording/library-items.js').CountWords} */
const DAMAGED = { songs: (count) => t('import.damagedSongs', { count }), setlists: (count) => t('import.damagedSetlists', { count }) };

// The numbers of a result line: "3 songs, 1 setlist".
const listText = (counts, words) => countTexts(counts, words).join(', ');

const total = ({ songs, setlists }) => songs + setlists;

/**
 * The result message of a saved import: "Import done", or "Nothing to import" when
 * nothing was added or replaced (or the caller's words); one line for each number that is not zero.
 * @param {import('../../domain/import-plan.js').ImportPlan['result']} result
 * @param {ImportWords} [words]
 * @returns {Message}
 */
export function importResultMessage({ added, replaced, already, skipped, damaged }, words = fileWords()) {
  const lines = [];
  if (total(added) > 0) lines.push(t('import.added', { items: listText(added) }));
  if (total(replaced) > 0) lines.push(t('import.replaced', { items: listText(replaced) }));
  if (total(already) > 0) lines.push(t('import.already', { items: listText(already) }));
  if (total(skipped) > 0) lines.push(t('import.skipped', { count: total(skipped), items: listText(skipped) }));
  if (total(damaged) > 0) lines.push(t('import.leftOut', { items: listText(damaged, DAMAGED) }));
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
export function conflictQuestion({ conflicts, summary }, words = fileWords()) {
  const anySetlist = conflicts.some((conflict) => conflict.type === 'setlist');
  const line = (conflict) => (conflict.type === 'song' ? songLine(conflict) : setlistLine(conflict.name));
  const rest = conflicts.length - CONFLICT_LINES;
  return {
    title: anySetlist ? t('import.conflicts.titleItems') : t('import.conflicts.titleSongs'),
    summary: summaryLine(summary, words),
    label: t('import.conflicts.label'),
    lines: conflicts.slice(0, CONFLICT_LINES).map(line),
    more: rest > 0 ? t('import.conflicts.more', { count: rest }) : null,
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
  const added = { songs: songs.new, setlists: setlists.new };
  const already = { songs: songs.already, setlists: setlists.already };
  const differ = { songs: songs.differ, setlists: setlists.differ };
  return words.summary([
    itemsText(added, NEW),
    total(already) > 0 && t('import.summary.already', { count: total(already), items: itemsText(already) }),
    total(differ) > 0 && t('import.summary.differ', { count: total(differ), items: itemsText(differ) }),
  ].filter(Boolean).join(', '));
}

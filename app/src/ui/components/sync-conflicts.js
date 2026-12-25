// The conflict question and steps of a sync (product spec sync.md, "Conflicts"; UX "The
// conflict question and steps"): one dialog whose content is the summary question
// first, then one step per conflict. Pure: the texts and the markup; ui/sync-conflicts.js
// opens the dialog, renders each step into it and collects the choices.
//
// - The dialog (the shell) is in the Settings screen from the start, empty; its id
//   names it for the flow. The summary is a dialog with a row of buttons (Cancel
//   first and focused, Resolve accent); a step is a dialog with stacked buttons: the
//   counter, the title (focused, so the step opens at its top), the two version boxes,
//   the three choices, the checkbox Do the same for the remaining N (when more
//   follow) and a bottom row with Back (not on the first) and Cancel.
// - Cancel is the safe choice of every step (Escape, a tap outside, Back of the
//   browser); Resolve, the choices and Back are actions (data-action): the dialog stays
//   open and the flow renders the next content.
// - A song's version box has a tags line only when the tags of the two versions differ
//   (M203), and a private note line only when the notes differ (T-232), so the user sees
//   what changed without noise.
// - Every title, artist, name, key and tag is shown as plain text (html.js escapes it).

import { html } from '../html.js';
import { keyChip } from './key-chip.js';
import { checkboxRow } from './checkbox-row.js';
import { shiftText } from './transpose-panel.js';
import { MONTHS, twoDigits } from '../../domain/day-time.js';
import { splitLines } from '../../domain/songs.js';
import { sameTags } from '../../domain/song-tags.js';
import { t } from '../texts.js';

/** The id of the dialog in the Settings screen. */
export const SYNC_CONFLICTS_ID = 'sync-conflicts-dialog';

/** The actions of the dialog's buttons and of the checkbox. */
export const CONFLICT_ACTIONS = Object.freeze({
  resolve: 'sync-resolve',
  choose: 'sync-choose',
  back: 'sync-conflict-back',
  sameForRest: 'sync-same-for-rest',
});

const TITLE_ID = `${SYNC_CONFLICTS_ID}-title`;

/** The three choices of a step, in order: the recommended first. */
const CHOICES = [
  { value: 'keep-both', label: 'Keep both', variant: 'accent' },
  { value: 'keep-mine', label: 'Keep mine', variant: 'plain-outline' },
  { value: 'keep-cloud', label: "Keep the cloud's", variant: 'plain-outline' },
];

/** The empty dialog, in the page before a sync asks. */
export function syncConflictsDialog() {
  return html`<dialog class="dialog sync-conflicts" id="${SYNC_CONFLICTS_ID}" aria-labelledby="${TITLE_ID}"></dialog>`;
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/**
 * The summary text: "3 songs and 1 setlist were changed on this device and in your
 * cloud since the last sync. Decide for each which version to keep."
 * @param {readonly import('../../domain/sync-merge.js').SyncConflict[]} conflicts
 * @returns {string}
 */
export function summaryText(conflicts) {
  const songs = conflicts.filter((conflict) => conflict.kind === 'song').length;
  const setlists = conflicts.length - songs;
  const parts = [songs > 0 && plural(songs, 'song', 'songs'), setlists > 0 && plural(setlists, 'setlist', 'setlists')].filter(Boolean);
  const verb = conflicts.length === 1 ? 'was' : 'were';
  return `${parts.join(' and ')} ${verb} changed on this device and in your cloud since the last sync. Decide for each which version to keep.`;
}

/**
 * The summary question.
 * @param {readonly import('../../domain/sync-merge.js').SyncConflict[]} conflicts
 */
export function summaryContent(conflicts) {
  return html`
    <h2 class="dialog__title" id="${TITLE_ID}">Changed on both sides</h2>
    <div class="dialog__content"><p>${summaryText(conflicts)}</p></div>
    <div class="dialog__buttons">
      <button class="pill-button pill-button--plain-outline" type="button" value="cancel" data-dialog-choice data-dialog-safe autofocus>${t('common.cancel')}</button>
      <button class="pill-button pill-button--accent" type="button" data-action="${CONFLICT_ACTIONS.resolve}">Resolve</button>
    </div>
  `;
}

/**
 * The title of a step: "<title> — <artist>" ("Unknown artist" when empty), or
 * "<name> (setlist)".
 * @param {import('../../domain/sync-merge.js').SyncConflict} conflict
 * @returns {string}
 */
export function conflictTitle(conflict) {
  if (conflict.kind === 'setlist') return `${conflict.mine.name} (setlist)`;
  return `${conflict.mine.title} — ${conflict.mine.artist || 'Unknown artist'}`;
}

/**
 * The time of a version, in the device's time zone: "today 18:04", "yesterday 21:10",
 * "12 December 18:04" (this year) or "12 December 2025 18:04".
 * @param {string} updatedAt an ISO date-time
 * @param {Date} now
 * @returns {string}
 */
export function versionTime(updatedAt, now) {
  const time = new Date(updatedAt);
  const clock = `${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`;
  const sameDay = (day) => time.getFullYear() === day.getFullYear() && time.getMonth() === day.getMonth() && time.getDate() === day.getDate();
  if (sameDay(now)) return `today ${clock}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (sameDay(yesterday)) return `yesterday ${clock}`;
  const year = time.getFullYear() === now.getFullYear() ? '' : ` ${time.getFullYear()}`;
  return `${time.getDate()} ${MONTHS[time.getMonth()]}${year} ${clock}`;
}

/**
 * The number of lines of a song's text; line breaks at its end are not counted.
 * @param {string} text
 * @returns {number}
 */
export function lineCount(text) {
  const trimmed = text.replace(/[\r\n]+$/, '');
  return trimmed === '' ? 0 : splitLines(trimmed).length;
}

/**
 * The details of one version: for a song "<time> · <key chip> (<shift>) · <N> lines"
 * (no chip without a key, the shift only when transposed); for a setlist "<time> ·
 * <name> · <N> songs".
 * @param {import('../../domain/songs.js').Song | import('../../domain/setlists.js').Setlist} version
 * @param {'song' | 'setlist'} kind
 * @param {Date} now
 */
export function versionDetails(version, kind, now) {
  const time = versionTime(version.updatedAt, now);
  if (kind === 'setlist') {
    const setlist = /** @type {import('../../domain/setlists.js').Setlist} */ (version);
    return html`${time} · ${setlist.name} · ${plural(setlist.songIds.length, 'song', 'songs')}`;
  }
  const song = /** @type {import('../../domain/songs.js').Song} */ (version);
  const shift = song.transpose ? ` (${shiftText(song.transpose)})` : '';
  const key = song.key ? html` · ${keyChip(song.key)}${shift}` : (shift && html` ·${shift}`);
  return html`${time}${key} · ${plural(lineCount(song.text), 'line', 'lines')}`;
}

/**
 * The tags line of a song's version: "Tags: Christmas, folk" (in their kept order), or
 * "No tags".
 * @param {import('../../domain/songs.js').Song} song
 * @returns {string}
 */
export function tagsLine(song) {
  return song.tags?.length ? `Tags: ${song.tags.join(', ')}` : 'No tags';
}

/**
 * The private note line of a song's version: "Private note: Capo 3" (cut to one line by the
 * CSS), or "No private note".
 * @param {import('../../domain/songs.js').Song} song
 * @returns {string}
 */
export function noteLine(song) {
  return song.privateNote ? `Private note: ${song.privateNote}` : 'No private note';
}

/**
 * One step: conflict `index` of `conflicts`.
 * @param {readonly import('../../domain/sync-merge.js').SyncConflict[]} conflicts
 * @param {number} index
 * @param {Date} now
 */
export function stepContent(conflicts, index, now) {
  const conflict = conflicts[index];
  const remaining = conflicts.length - index - 1;
  const showTags = conflict.kind === 'song' && !sameTags(conflict.mine.tags ?? [], conflict.cloud.tags ?? []);
  const showNote = conflict.kind === 'song' && (conflict.mine.privateNote ?? '') !== (conflict.cloud.privateNote ?? '');
  const version = (label, record) => html`
    <div class="sync-version">
      <p class="sync-version__label">${label}</p>
      <p class="sync-version__details">${versionDetails(record, conflict.kind, now)}</p>
      ${showTags && html`<p class="sync-version__details">${tagsLine(record)}</p>`}
      ${showNote && html`<p class="sync-version__details sync-version__note">${noteLine(record)}</p>`}
    </div>`;
  return html`
    <p class="sync-conflicts__counter">${index + 1} of ${conflicts.length}</p>
    <h2 class="dialog__title" id="${TITLE_ID}" tabindex="-1" autofocus>${conflictTitle(conflict)}</h2>
    <div class="dialog__content">
      ${version('This device', conflict.mine)}
      ${version('Your cloud', conflict.cloud)}
    </div>
    <div class="dialog__buttons">
      ${CHOICES.map(({ value, label, variant }) => html`
        <button class="pill-button pill-button--${variant}" type="button" data-action="${CONFLICT_ACTIONS.choose}" data-choice="${value}">${label}</button>
      `)}
    </div>
    ${remaining > 0 && html`<ul class="dialog-list sync-conflicts__same">${checkboxRow({
      action: CONFLICT_ACTIONS.sameForRest, item: 'rest', checked: false, content: html`<span>Do the same for the remaining ${remaining}</span>`,
    })}</ul>`}
    <div class="sync-conflicts__nav">
      ${index > 0 && html`<button class="pill-button pill-button--plain" type="button" data-action="${CONFLICT_ACTIONS.back}">${t('common.back')}</button>`}
      <button class="pill-button pill-button--plain" type="button" value="cancel" data-dialog-choice data-dialog-safe>${t('common.cancel')}</button>
    </div>
  `;
}

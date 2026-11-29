// The Song view (product spec songs.md, "Song view screen (M3)"): a stage screen
// with a sticky top bar (close and Edit; A− and A+ for the font size) above the song
// header and the song sheet. The sheet is chosen by the song's format ("Song format
// (M4)"); its font size is the user's choice. At the end, the Add to setlist button
// and the place of its question (product spec setlists.md, Add to setlist from a
// song), which the screen fills when the button is tapped. A pure view: state in,
// HTML out. It trusts the `Song` and `Setlist` types: the repositories checked them
// when reading.

import { html } from '../html.js';
import { canGrowFontSize, canShrinkFontSize } from '../../domain/font-size.js';
import { setlistIsFull } from '../../domain/setlists.js';
import { songCountLabel } from '../../domain/songs.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { dialog } from '../components/dialog.js';
import { artistName } from '../components/artist-name.js';
import { chordproSheet } from '../components/chordpro-sheet.js';
import { keyChip } from '../components/key-chip.js';
import { plainSheet } from '../components/plain-sheet.js';
import { CLOSE_ICON, EDIT_ICON, stageButton } from '../components/stage-button.js';
import { editSongHash } from '../routes.js';

/**
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 */
export function songView(song, fontSize) {
  return html`
    <div class="stage-bar">
      ${stageButton({ name: 'Close', action: 'close-song', content: CLOSE_ICON })}
      ${stageButton({ name: 'Edit song', href: editSongHash(song.id), content: EDIT_ICON })}
      <div class="stage-bar__end">${fontSizeButtons(fontSize)}</div>
    </div>
    <header class="song-header">
      <h1>${song.title}</h1>
      <div class="song-header__meta">
        <span class="song-header__artist">${artistName(song.artist)}</span>
        ${keyChip(song.key)}
      </div>
    </header>
    ${songSheet(song, fontSize)}
    ${sourceLine(song.source)}
    <div class="song-actions">
      <button class="pill-button pill-button--plain" type="button" data-action="add-to-setlist"
        aria-haspopup="dialog" aria-controls="${ADD_TO_SETLIST_DIALOG_ID}">Add to setlist</button>
    </div>
    <div id="add-to-setlist-question"></div>
  `;
}

/** The id of the Add to setlist question's dialog. */
export const ADD_TO_SETLIST_DIALOG_ID = 'add-to-setlist-dialog';

/** The id of the place of the failure message inside the question. */
export const ADD_TO_SETLIST_FAILURE_ID = 'add-to-setlist-failure';

/**
 * One row of the Add to setlist question.
 * @typedef {object} SetlistChoice
 * @property {import('../../domain/setlists.js').Setlist} setlist
 * @property {number} songCount the setlist's songs that exist
 * @property {boolean} member the setlist has the song (checked when the question opens)
 */

/**
 * The Add to setlist question: a checkbox row per setlist (name and number of songs;
 * a full setlist without the song cannot be checked), then Cancel and Done; with no
 * setlists, a hint and Close.
 * @param {SetlistChoice[]} choices in the order of the Setlists screen
 */
export function addToSetlistQuestion(choices) {
  if (choices.length === 0) {
    return dialog({
      id: ADD_TO_SETLIST_DIALOG_ID,
      title: 'Add to setlist',
      content: html`<p>No setlists yet. Create one on the Setlists screen.</p>`,
      buttons: [{ label: 'Close', value: 'close' }],
    });
  }
  return dialog({
    id: ADD_TO_SETLIST_DIALOG_ID,
    title: 'Add to setlist',
    content: html`
      <div id="${ADD_TO_SETLIST_FAILURE_ID}"></div>
      <ul class="dialog-list">${choices.map(setlistChoice)}</ul>`,
    buttons: [
      { label: 'Cancel', value: 'cancel' },
      { label: 'Done', value: 'done', variant: 'accent' },
    ],
  });
}

/** @param {SetlistChoice} choice */
function setlistChoice({ setlist, songCount, member }) {
  const full = !member && setlistIsFull(songCount);
  return checkboxRow({
    action: 'choose-setlist',
    item: setlist.id,
    checked: member,
    disabled: full,
    content: html`
      <div class="checkbox-row__text">
        <div class="checkbox-row__name">${setlist.name}</div>
        <div class="checkbox-row__count">${songCountLabel(songCount)}${full && ' · full'}</div>
      </div>
    `,
  });
}

/**
 * The failure message at the top of the question after a failed Done, or nothing.
 * @param {boolean} failed
 */
export function addToSetlistFailure(failed) {
  return failed
    ? html`<p class="failure-message add-to-setlist__failure" role="alert">Could not save the change. The device's storage is full or not available.</p>`
    : html``;
}

/**
 * A− and A+, each disabled at its limit.
 * @param {number} fontSize
 */
function fontSizeButtons(fontSize) {
  return [
    stageButton({ name: 'Smaller text', action: 'smaller-text', content: 'A\u2212', disabled: !canShrinkFontSize(fontSize) }),
    stageButton({ name: 'Larger text', action: 'larger-text', content: 'A+', disabled: !canGrowFontSize(fontSize) }),
  ];
}

/**
 * The quiet source line at the end ("Source: akordy.sk"): plain text, never a link;
 * nothing for a missing or empty source; spaces around it are ignored.
 * @param {string | undefined} source
 */
function sourceLine(source) {
  const text = source?.trim() ?? '';
  return text ? html`<p class="song-source">Source: ${text}</p>` : '';
}

/**
 * The sheet for the song's format.
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize
 */
function songSheet(song, fontSize) {
  return song.format === 'chordpro' ? chordproSheet(song.text, fontSize) : plainSheet(song.text, fontSize);
}

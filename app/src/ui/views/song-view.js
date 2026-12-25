// The Song view (product spec songs.md, "Song view screen (M3)"): a stage screen
// with the stage top bar (components/stage-bar.js: close and Edit; Columns, A− and A+
// for the font size; last the More button, its menu: Export song, Print song, Full screen; T-151)
// above the song (components/stage-song.js: the header, the sheet chosen by the song's
// format at the user's font size, the source line, all shared with play mode). In the
// song header's artist row, after the key, the Add to setlist button (a small outline
// pill "+ Setlist"); at the end, the place of its question (product spec setlists.md, Add to setlist
// from a song), which the screen fills when the button is tapped. The song part is an
// element of its own, rendered again after a transposition or a switch of the notation
// (ui/transpose.js, ui/unreadable.js); its header has the warning chip of unreadable
// chords (songs.md, T-101). After the song part, outside it, the video block (songs.md,
// Video; components/video-block.js), so a transposition or a switch of the notation,
// which render only the song part again, leave a playing video alone. The corner Full
// screen toggle (components/full-screen-toggle.js) shows only in full screen (songs.md,
// Full screen; T-157), without play mode's bottom corners. A pure view: state in,
// HTML out. It trusts the `Song` and `Setlist` types: the repositories checked them
// when reading.

import { html } from '../html.js';
import { setlistIsFull } from '../../domain/setlists.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { dialog } from '../components/dialog.js';
import { fullScreenCorner } from '../components/full-screen-toggle.js';
import { SONG_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { SAVE_FAILURE, failureMessage } from '../components/failure-message.js';
import { stageBar } from '../components/stage-bar.js';
import { stageSong } from '../components/stage-song.js';
import { videoBlock } from '../components/video-block.js';
import { editSongHash } from '../routes.js';
import { t } from '../texts.js';

/**
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {import('../../domain/columns.js').ColumnsChoice} [columns] one column or columns
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting (As written when not given)
 */
export function songView(song, fontSize, columns = 'one', notation) {
  return html`
    ${stageBar({ editHash: editSongHash(song.id), fontSize, columns, more: moreButton() })}
    <div id="${SONG_PART_ID}">${songPart(song, fontSize, undefined, notation)}</div>
    ${videoBlock(song)}
    ${moreMenu(SONG_MENU_ITEMS)}
    <div id="add-to-setlist-question"></div>
    ${fullScreenCorner()}
  `;
}

/** The id of the song part, which the screen renders again after a change. */
export const SONG_PART_ID = 'song-part';

/**
 * The song part of the Song view: the song (components/stage-song.js) with the warning
 * chip and Add to setlist in its header.
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize
 * @param {import('../components/stage-song.js').HeaderState} [header] the open panel; none when not given
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting (As written when not given)
 */
export function songPart(song, fontSize, header, notation) {
  return stageSong(song, fontSize, {
    actions: html`<button class="song-header__action" type="button" data-action="add-to-setlist" aria-label="${t('addToSetlist.title')}"
      title="${t('addToSetlist.title')}" aria-haspopup="dialog" aria-controls="${ADD_TO_SETLIST_DIALOG_ID}">${PLUS_ICON}${t('addToSetlist.button')}</button>`,
    header,
    warning: true,
    tags: true,
    notation,
  });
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
      title: t('addToSetlist.title'),
      content: html`<p>${t('addToSetlist.noSetlists', { screen: t('tabs.setlists') })}</p>`,
      buttons: [{ label: t('common.close'), value: 'close' }],
    });
  }
  return dialog({
    id: ADD_TO_SETLIST_DIALOG_ID,
    title: t('addToSetlist.title'),
    content: html`
      <div id="${ADD_TO_SETLIST_FAILURE_ID}"></div>
      <ul class="dialog-list">${choices.map(setlistChoice)}</ul>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: t('common.done'), value: 'done', variant: 'accent' },
    ],
  });
}

/** @param {SetlistChoice} choice */
function setlistChoice({ setlist, songCount, member }) {
  const full = !member && setlistIsFull(songCount);
  const songs = t('common.songs', { count: songCount });
  return checkboxRow({
    action: 'choose-setlist',
    item: setlist.id,
    checked: member,
    disabled: full,
    content: html`
      <div class="checkbox-row__text">
        <div class="checkbox-row__name">${setlist.name}</div>
        <div class="checkbox-row__count">${full ? t('addToSetlist.full', { songs }) : songs}</div>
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
    ? failureMessage(SAVE_FAILURE, 'add-to-setlist__failure')
    : html``;
}

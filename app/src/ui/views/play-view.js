// Play mode (product spec play-mode.md, Content and "UX and visual design"): a stage
// screen with the stage top bar (components/stage-bar.js: close, Edit, Columns, A− and A+), the
// current song as the Song view shows it (components/stage-song.js) and the play bar at
// the bottom (components/play-bar.js). No Add to setlist button and no tab bar. The
// screen renders the song part again on a move and keeps the bars, so a
// focused button keeps its focus. A pure view: state in, HTML out. It trusts the `Song`
// type: the repository checked it when reading.

import { html } from '../html.js';
import { playBar } from '../components/play-bar.js';
import { stageBar } from '../components/stage-bar.js';
import { stageSong } from '../components/stage-song.js';
import { editSongHash } from '../routes.js';

/**
 * @param {import('../../domain/songs.js').Song} song the current song
 * @param {import('../components/play-bar.js').PlayPlace} place
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {import('../../domain/columns.js').ColumnsChoice} [columns] one column or columns
 */
export function playView(song, place, fontSize, columns = 'one') {
  return html`
    ${stageBar({ editHash: editSongHash(song.id), fontSize, columns })}
    <div id="${PLAY_SONG_ID}">${stageSong(song, fontSize)}</div>
    ${playBar(place)}
  `;
}

/** The id of the song part, which the screen renders again on a move (components/stage-song.js). */
export const PLAY_SONG_ID = 'play-song';

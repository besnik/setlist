// Play mode (product spec play-mode.md, Content and "UX and visual design"): a stage
// screen with the stage top bar (components/stage-bar.js: close, Edit, Columns, A− and A+), the
// current song as the Song view shows it (components/stage-song.js) and the play bar at
// the bottom (components/play-bar.js), and the corners of full screen (play-mode.md,
// Full screen; T-153; the top right one shared with the Song view, components/full-screen-toggle.js). No Add to setlist button and no tab bar. When
// Show videos in play mode is on (settings.md, T-095), the song's video block
// (components/video-block.js) follows the song part in a place of its own, so a
// transposition, which renders only the song part again, leaves a playing video alone.
// The places of a live room (components/play-room.js, T-224) are empty: ui/play-room.js fills them.
// The screen renders the song part and the video place again on a move and keeps the
// bars, so a focused button keeps its focus. A pure view: state in, HTML out. It trusts the `Song`
// type: the repository checked it when reading.

import { html } from '../html.js';
import { fullScreenCorner } from '../components/full-screen-toggle.js';
import { ROOM_BUTTON_ID, ROOM_CORNER_ID, ROOM_END_ID, ROOM_FOLLOW_ID, ROOM_PANEL_PLACE_ID } from '../components/play-room.js';
import { playBar, playCorners } from '../components/play-bar.js';
import { stageBar } from '../components/stage-bar.js';
import { stageSong } from '../components/stage-song.js';
import { videoBlock } from '../components/video-block.js';
import { editSongHash } from '../routes.js';

/**
 * @param {object} state
 * @param {import('../../domain/songs.js').Song} state.song the current song
 * @param {import('../components/play-bar.js').PlayPlace} state.place
 * @param {number} state.fontSize the sheet's font size in px (domain/font-size.js)
 * @param {import('../../domain/columns.js').ColumnsChoice} state.columns one column or columns
 * @param {boolean} state.playVideo Show videos in play mode is on
 * @param {import('../../domain/chord-notation.js').ChordNotation} state.notation the Chord notation setting
 * @param {boolean} state.fullScreen full screen is on
 * @param {boolean} state.editable the song can be edited; false for a guest setlist (no Edit button)
 */
export function playView({ song, place, fontSize, columns, playVideo, notation, fullScreen, editable }) {
  return html`
    ${stageBar({ editHash: editable ? editSongHash(song.id) : null, fontSize, columns, fullScreen, room: html`<div class="room-button-place" id="${ROOM_BUTTON_ID}"></div>` })}
    <div class="room-end-place" id="${ROOM_END_ID}" role="status"></div>
    <div id="${PLAY_SONG_ID}">${stageSong(song, fontSize, { notation })}</div>
    <div id="${PLAY_VIDEO_ID}">${playVideoBlock(song, playVideo)}</div>
    ${playBar(place)}
    ${playCorners(place)}
    ${fullScreenCorner()}
    <div class="room-corner" id="${ROOM_CORNER_ID}"></div>
    <div class="room-follow-place" id="${ROOM_FOLLOW_ID}"></div>
    <div id="${ROOM_PANEL_PLACE_ID}"></div>
  `;
}

/** The id of the song part, which the screen renders again on a move (components/stage-song.js). */
export const PLAY_SONG_ID = 'play-song';

/** The id of the place of the video block, which the screen renders again on a move. */
export const PLAY_VIDEO_ID = 'play-video';

/**
 * The song's video block when Show videos in play mode is on, else nothing.
 * @param {import('../../domain/songs.js').Song} song
 * @param {boolean} playVideo
 * @param {boolean} [online] whether the device has a connection (the button works)
 */
export function playVideoBlock(song, playVideo, online = true) {
  return html`${playVideo && videoBlock(song, online)}`;
}

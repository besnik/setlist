// The Setlist screen (product spec setlists.md, Setlist; look from T-152): a sticky
// screen top bar (Back, then Edit — a link — and the More button, its menu: Start
// live room, Export setlist), the setlist's name as the heading (it wraps, never shortened) with the
// number of its songs, then its songs in order in a card list — each row with its
// position (a column as wide as the longest number), linked to play mode at that song
// (the song to continue with marked) — or an empty state with Add songs. Below, a fixed bar with Add songs and Play (accent; Continue,
// leading to the song the setlist was left at, when there is one); none when the setlist
// is empty. No tab bar. The rows show only the songs that exist (domain/setlists.js,
// setlistSongs), so positions and the count always agree. A pure view: state in, HTML out.

import { html } from '../html.js';
import { DEFAULT_CHORD_NOTATION } from '../../domain/chord-notation.js';
import { PLAY_ICON } from '../components/play-icon.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { bandKeyDialog } from '../components/band-key-dialog.js';
import { BAND_TAB_SHOWN } from '../components/tab-bar.js';
import { backButton } from '../components/back-button.js';
import { moreButton, moreMenu, setlistMenuItems } from '../components/menu.js';
import { songRow } from '../components/song-row.js';
import { chooseSongsHash, editSetlistHash, playSetlistHash } from '../routes.js';
import { songCountLabel } from '../../domain/songs.js';

/**
 * The whole screen.
 * @param {{ setlist: import('../../domain/setlists.js').Setlist, songs: import('../../domain/songs.js').Song[], continueId?: string | null, notation?: import('../../domain/chord-notation.js').ChordNotation }} state
 *   songs: the setlist's songs that exist, in its order;
 *   continueId: the song to continue with (domain/resume.js), none by default;
 *   notation: the Chord notation setting of the key chips (As written when not given)
 */
export function setlistView({ setlist, songs, continueId = null, notation = DEFAULT_CHORD_NOTATION }) {
  return html`
    <div class="screen-bar">
      ${backButton('Back to setlists')}
      <span class="screen-bar__space"></span>
      <a class="round-button" href="${editSetlistHash(setlist.id)}" aria-label="Edit setlist" title="Edit setlist">${EDIT_ICON}</a>
      ${moreButton()}
    </div>
    <header class="screen-header">
      <h1>${setlist.name}</h1>
      <p class="screen-header__count">${songCountLabel(songs.length)}</p>
    </header>
    ${songs.length === 0
      ? html`<div class="empty-state empty-state--actions">
          ${NOTE_ICON}
          <p class="empty-state__title">No songs yet</p>
          <p class="empty-state__text">Choose songs from your songbook, in the order you play them.</p>
          <div class="empty-state__buttons">
            <a class="pill-button pill-button--accent" href="${chooseSongsHash(setlist.id)}">${PLUS_ICON}Add songs</a>
          </div>
        </div>`
      : html`<ol class="song-list card-list" data-digits="${String(songs.length).length}">${songs.map((song, index) => songRow(song, { position: index + 1, href: playSetlistHash(setlist.id, song.id), marked: song.id === continueId }, notation))}</ol>
        <div class="action-bar setlist-bar">
          <div class="action-bar__buttons">
            <a class="pill-button pill-button--plain-outline" href="${chooseSongsHash(setlist.id)}">${PLUS_ICON}Add songs</a>
            <a class="pill-button pill-button--accent setlist-bar__play" href="${playSetlistHash(setlist.id, continueId ?? songs[0].id)}">${PLAY_ICON}${continueId ? 'Continue' : 'Play'}</a>
          </div>
        </div>`}
    ${moreMenu(setlistMenuItems({ hasSongs: songs.length > 0 }))}
    ${BAND_TAB_SHOWN && bandKeyDialog({ confirm: 'Continue' })}
  `;
}

// Edit: a pencil (the Song view's Edit), 20 px, 2 px stroke in the button's text color.
const EDIT_ICON = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>`;

// The empty setlist's icon: a music note, 40 px (guidelines, Empty state).
const NOTE_ICON = html`<svg class="empty-state__icon" width="40" height="40" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`;

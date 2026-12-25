// The private note of a song on a stage screen (product spec songs.md, "Private note",
// T-232): below the artist row, as plain text with its line breaks. The page starts with
// the note folded to 5 lines and the More button hidden; ui/song-note.js shows the button
// when the note is longer and opens and folds it. The button covers the whole note (CSS),
// so a tap anywhere on it works. A song without a note has nothing here.

import { html } from '../html.js';
import { t } from '../texts.js';

const NOTE_ICON = html`<svg class="song-note__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h14v10l-5 6H5zM14 20v-6h5M8.5 8.5h7M8.5 12h4"/></svg>`;

const TEXT_ID = 'song-note-text';

/** @param {Pick<import('../../domain/songs.js').Song, 'id' | 'privateNote'>} song */
export function songNote({ id, privateNote }) {
  if (!privateNote) return '';
  return html`
    <div class="song-note" data-item="${id}">
      ${NOTE_ICON}
      <div class="song-note__body">
        <p class="song-note__text song-note__text--folded" id="${TEXT_ID}">${privateNote}</p>
        <button class="song-note__more" type="button" data-action="toggle-note" aria-expanded="false" aria-controls="${TEXT_ID}" hidden>${t('songNote.more')}</button>
      </div>
    </div>`;
}

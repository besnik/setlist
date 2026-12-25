// The video block of a song (product spec songs.md, "Video" in the Song view and
// "Video block (T-095)"; ADR P-0011): a light "Video" title above a 16:9 box that is one
// play button, and at the right end of the title row a small muted icon link, Open in
// YouTube (T-120). Nothing is loaded from YouTube until the button is tapped;
// then the box holds the player (videoPlayer). Offline the button is disabled and says
// why. Built only from the video id read by domain/youtube.js, never from the stored
// text, so nothing the user typed reaches an address or an attribute (only the song
// title, escaped, names the button and the player). Pure: what the tap and the
// connection do is in ui/video.js.

import { html } from '../html.js';
import { PLAY_ICON } from './play-icon.js';
import { youtubeEmbedUrl, youtubeVideoId, youtubeWatchUrl } from '../../domain/youtube.js';
import { t } from '../texts.js';

/** The id of the box, which ui/video.js fills with the button or the player. */
export const VIDEO_BOX_ID = 'video-box';

// The ↗ of the link: 18 px, 2 px stroke, in the muted color; the link has the name.
const EXTERNAL_ICON = html`<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13L13 5M6.5 5H13v6.5"/></svg>`;

const OFFLINE_TEXT_ID = 'video-offline';

/**
 * The video block, or nothing when the song has no video the app can read.
 * @param {import('../../domain/songs.js').Song} song
 * @param {boolean} [online] whether the device has a connection (the button works)
 */
export function videoBlock(song, online = true) {
  const id = youtubeVideoId(song.video);
  if (!id) return '';
  return html`
    <div class="video-block">
      <div class="video-block__head">
        <span class="video-block__title">${t('video.title')}</span>
        <a class="video-block__link" href="${youtubeWatchUrl(id)}" target="_blank" rel="noopener noreferrer" aria-label="${t('video.openInYoutube')}">${EXTERNAL_ICON}</a>
      </div>
      <div class="video-block__box" id="${VIDEO_BOX_ID}">${videoButton(song.title, online)}</div>
    </div>
  `;
}

/**
 * The play button that fills the box: enabled online, disabled with the reason offline.
 * @param {string} title the song's title, part of the button's name
 * @param {boolean} online
 */
export function videoButton(title, online) {
  return online
    ? html`
      <button class="video-block__play" type="button" data-action="play-video" aria-label="${t('video.playTitle', { title })}">
        <span class="video-block__icon">${PLAY_ICON}</span>
        <span class="video-block__text">${t('video.play')}</span>
      </button>
    `
    : html`
      <button class="video-block__play" type="button" data-action="play-video" aria-label="${t('video.playTitle', { title })}"
        aria-describedby="${OFFLINE_TEXT_ID}" disabled>
        <span class="video-block__icon">${PLAY_ICON}</span>
        <span class="video-block__text" id="${OFFLINE_TEXT_ID}">${t('video.offline')}</span>
      </button>
    `;
}

/**
 * The YouTube player of the video, in place of the button (ADR P-0011): the
 * privacy-friendly address, only the permissions the player needs, only the app's
 * origin as the referrer. No sandbox attribute on purpose: the player needs scripts,
 * its own origin and popups, so a sandbox would only break it.
 * @param {string} id a video id (domain/youtube.js)
 * @param {string} title the song's title, part of the player's name
 */
export function videoPlayer(id, title) {
  return html`
    <iframe class="video-block__player" src="${youtubeEmbedUrl(id)}" title="${t('video.player', { title })}"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"></iframe>
  `;
}

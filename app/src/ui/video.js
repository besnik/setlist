// What the video block of a stage screen does (product spec songs.md, "Video" in the
// Song view; components/video-block.js): a tap on the play button puts the YouTube
// player in place of the box and moves the focus into it; while the screen is shown,
// the button follows the connection (navigator.onLine and the online / offline
// events): disabled with its reason offline, working again online without reopening
// the song. A player already loaded stays as it is when the connection drops. Nothing
// is remembered: the screen's next render shows the box again.

import { VIDEO_BOX_ID, videoButton, videoPlayer } from './components/video-block.js';
import { youtubeVideoId } from '../domain/youtube.js';
import { delegate } from './events.js';
import { render } from './html.js';

/**
 * Starts the video block of the stage screen in `root`.
 * @param {HTMLElement} root the stage screen
 * @param {() => import('../domain/songs.js').Song} song the song shown
 * @returns {() => void} undoes everything
 */
export function startVideo(root, song) {
  const box = () => /** @type {HTMLElement | null} */ (root.querySelector(`#${VIDEO_BOX_ID}`));
  // The box shows the button for the connection now, unless the player is loaded.
  const follow = () => {
    const place = box();
    if (!place || place.querySelector('iframe')) return;
    const online = navigator.onLine;
    const button = place.querySelector('button');
    if (button && button.disabled === !online) return;
    render(place, videoButton(song().title, online));
  };
  const play = () => {
    const place = box();
    const id = youtubeVideoId(song().video);
    if (!place || !id || !navigator.onLine) return;
    render(place, videoPlayer(id, song().title));
    place.querySelector('iframe')?.focus();
  };
  follow();
  window.addEventListener('online', follow);
  window.addEventListener('offline', follow);
  const stopClicks = delegate(root, 'click', { 'play-video': play });
  return () => {
    window.removeEventListener('online', follow);
    window.removeEventListener('offline', follow);
    stopClicks();
  };
}

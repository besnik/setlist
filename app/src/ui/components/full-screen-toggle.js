// The corner Full screen toggle of a stage screen (product specs play-mode.md and songs.md,
// Full screen; T-153, T-157): the same stage button as the toggle of play mode's stage top
// bar, always shown as on, in the top right corner over the song. Shown only in full
// screen, where the stage top bar is hidden (styles/stage.css), so it keeps its name
// without a duplicate for screen readers. ui/full-screen.js registers its action.

import { html } from '../html.js';
import { FULL_SCREEN_ICON, stageButton } from './stage-button.js';
import { t } from '../texts.js';

/** The class of the corner's place; ui/full-screen.js finds the toggle in it. */
export const FULL_SCREEN_CORNER = 'full-screen-corner';

export function fullScreenCorner() {
  return html`<div class="${FULL_SCREEN_CORNER}">
    ${stageButton({ name: t('common.fullScreen'), action: 'toggle-full-screen', content: FULL_SCREEN_ICON, pressed: true })}
  </div>`;
}

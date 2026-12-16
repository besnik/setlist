// Stage top bar (docs/product/design/guidelines.md, "Components (M7)", Stage top bar; T-151):
// the sticky bar of a stage screen (the Song view, play mode). Left: Close and Edit as
// plain icons; then the song's title, which ui/stage.js fills and shows only while the
// title of the song header is scrolled under the bar (hidden from screen readers: the
// heading is there); right: the Columns toggle and a separator (songs.md, Columns on a
// wide screen), in play mode the Full screen toggle (play-mode.md, Full screen; T-153),
// A− and A+ joined in one group, each disabled at its font size limit,
// and the screen's More button when it has one (the Song view). The Columns toggle
// starts hidden: ui/stage.js shows it when two columns of the song fit. The screen
// registers the close action (`close-stage`); ui/stage.js the columns and font size actions;
// ui/full-screen.js the full screen action.

import { html } from '../html.js';
import { canGrowFontSize, canShrinkFontSize } from '../../domain/font-size.js';
import { CLOSE_ICON, COLUMNS_ICON, EDIT_ICON, FULL_SCREEN_ICON, LEAVE_FULL_SCREEN_ICON, stageButton } from './stage-button.js';

/**
 * @param {{ editHash: string, fontSize: number, columns: import('../../domain/columns.js').ColumnsChoice, fullScreen?: boolean, more?: ReturnType<typeof html> | string }} bar
 *   editHash: the address of the shown song's edit form; fontSize: the sheet's font size in px;
 *   columns: the user's choice of one column or columns; fullScreen: given, the bar has the
 *   Full screen toggle, and this says whether it is on (play mode); more: the screen's More button, last
 */
export function stageBar({ editHash, fontSize, columns, fullScreen, more = '' }) {
  return html`
    <div class="stage-bar">
      ${stageButton({ name: 'Close', action: 'close-stage', content: CLOSE_ICON, plain: true })}
      ${stageButton({ name: 'Edit song', href: editHash, content: EDIT_ICON, plain: true })}
      <span class="stage-bar__title" aria-hidden="true"></span>
      <div class="stage-bar__end">
        <div class="stage-bar__columns" hidden>
          ${stageButton({ name: 'Columns', action: 'toggle-columns', content: COLUMNS_ICON, pressed: columns === 'columns' })}
          <span class="stage-bar__separator"></span>
        </div>
        ${fullScreen !== undefined && stageButton({ name: 'Full screen', action: 'toggle-full-screen', content: FULL_SCREEN_TOGGLE, pressed: fullScreen })}
        <div class="stage-bar__size" role="group" aria-label="Text size">
          ${stageButton({ name: 'Smaller text', action: 'smaller-text', content: 'A−', disabled: !canShrinkFontSize(fontSize) })}
          <span class="stage-bar__divider"></span>
          ${stageButton({ name: 'Larger text', action: 'larger-text', content: 'A+', disabled: !canGrowFontSize(fontSize) })}
        </div>
        ${more}
      </div>
    </div>
  `;
}

// Both icons; styles/play-screen.css shows the frame while off and the corners turned
// inwards (leave full screen) while on.
const FULL_SCREEN_TOGGLE = html`<span class="full-screen-icon full-screen-icon--enter">${FULL_SCREEN_ICON}</span><span class="full-screen-icon full-screen-icon--leave">${LEAVE_FULL_SCREEN_ICON}</span>`;

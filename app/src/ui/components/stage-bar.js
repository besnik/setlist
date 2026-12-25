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
import { CLOSE_ICON, COLUMNS_ICON, EDIT_ICON, FULL_SCREEN_ICON, stageButton } from './stage-button.js';
import { t } from '../texts.js';

/**
 * @param {{ editHash: string | null, fontSize: number, columns: import('../../domain/columns.js').ColumnsChoice, fullScreen?: boolean, room?: ReturnType<typeof html> | string, more?: ReturnType<typeof html> | string }} bar
 *   editHash: the address of the shown song's edit form, null for a read-only song (no Edit); fontSize: the sheet's font size in px;
 *   columns: the user's choice of one column or columns; fullScreen: given, the bar has the
 *   Full screen toggle, and this says whether it is on (play mode); room: the place of play mode's Room button, after Close; more: the screen's More button, last
 */
export function stageBar({ editHash, fontSize, columns, fullScreen, room = '', more = '' }) {
  return html`
    <div class="stage-bar">
      ${stageButton({ name: t('common.close'), action: 'close-stage', content: CLOSE_ICON, plain: true })}
      ${editHash !== null && stageButton({ name: t('common.editSong'), href: editHash, content: EDIT_ICON, plain: true })}
      ${room}
      <span class="stage-bar__title" aria-hidden="true"></span>
      <div class="stage-bar__end">
        <div class="stage-bar__columns" hidden>
          ${stageButton({ name: t('stage.columns'), action: 'toggle-columns', content: COLUMNS_ICON, pressed: columns === 'columns' })}
          <span class="stage-bar__separator"></span>
        </div>
        ${fullScreen !== undefined && stageButton({ name: t('common.fullScreen'), action: 'toggle-full-screen', content: FULL_SCREEN_ICON, pressed: fullScreen })}
        <div class="stage-bar__size" role="group" aria-label="${t('stage.textSize')}">
          ${stageButton({ name: t('stage.smallerText'), action: 'smaller-text', content: 'A−', disabled: !canShrinkFontSize(fontSize) })}
          <span class="stage-bar__divider"></span>
          ${stageButton({ name: t('stage.largerText'), action: 'larger-text', content: 'A+', disabled: !canGrowFontSize(fontSize) })}
        </div>
        ${more}
      </div>
    </div>
  `;
}


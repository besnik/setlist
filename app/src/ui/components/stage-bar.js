// Stage top bar (docs/product/design/guidelines.md, "Components (M7)", Stage top bar): the
// sticky bar of a stage screen (the Song view, play mode). Left: Close and Edit;
// right: the Columns toggle and a separator (songs.md, Columns on a wide screen), then
// A− and A+, each disabled at its font size limit. The Columns toggle starts hidden:
// ui/stage.js shows it when two columns of the song fit. The screen registers the
// close action (`close-stage`); ui/stage.js the columns and font size actions.

import { html } from '../html.js';
import { canGrowFontSize, canShrinkFontSize } from '../../domain/font-size.js';
import { CLOSE_ICON, COLUMNS_ICON, EDIT_ICON, stageButton } from './stage-button.js';

/**
 * @param {{ editHash: string, fontSize: number, columns: import('../../domain/columns.js').ColumnsChoice }} bar
 *   editHash: the address of the shown song's edit form; fontSize: the sheet's font size in px;
 *   columns: the user's choice of one column or columns
 */
export function stageBar({ editHash, fontSize, columns }) {
  return html`
    <div class="stage-bar">
      ${stageButton({ name: 'Close', action: 'close-stage', content: CLOSE_ICON })}
      ${stageButton({ name: 'Edit song', href: editHash, content: EDIT_ICON })}
      <div class="stage-bar__end">
        <div class="stage-bar__columns" hidden>
          ${stageButton({ name: 'Columns', action: 'toggle-columns', content: COLUMNS_ICON, pressed: columns === 'columns' })}
          <span class="stage-bar__separator"></span>
        </div>
        ${stageButton({ name: 'Smaller text', action: 'smaller-text', content: 'A−', disabled: !canShrinkFontSize(fontSize) })}
        ${stageButton({ name: 'Larger text', action: 'larger-text', content: 'A+', disabled: !canGrowFontSize(fontSize) })}
      </div>
    </div>
  `;
}

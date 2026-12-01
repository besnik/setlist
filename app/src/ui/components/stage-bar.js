// Stage top bar (docs/product/design/guidelines.md, "Components (M7)", Stage top bar): the
// sticky bar of a stage screen (the Song view, play mode). Left: Close and Edit;
// right: A− and A+, each disabled at its font size limit. The screen registers the
// close action (`close-stage`) and the font size actions (ui/stage.js).

import { html } from '../html.js';
import { canGrowFontSize, canShrinkFontSize } from '../../domain/font-size.js';
import { CLOSE_ICON, EDIT_ICON, stageButton } from './stage-button.js';

/**
 * @param {{ editHash: string, fontSize: number }} bar
 *   editHash: the address of the shown song's edit form; fontSize: the sheet's font size in px
 */
export function stageBar({ editHash, fontSize }) {
  return html`
    <div class="stage-bar">
      ${stageButton({ name: 'Close', action: 'close-stage', content: CLOSE_ICON })}
      ${stageButton({ name: 'Edit song', href: editHash, content: EDIT_ICON })}
      <div class="stage-bar__end">
        ${stageButton({ name: 'Smaller text', action: 'smaller-text', content: 'A−', disabled: !canShrinkFontSize(fontSize) })}
        ${stageButton({ name: 'Larger text', action: 'larger-text', content: 'A+', disabled: !canGrowFontSize(fontSize) })}
      </div>
    </div>
  `;
}

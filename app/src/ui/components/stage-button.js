// Stage button (product spec songs.md, "Song view screen (M3)"): a round 56 px
// button for stage screens, one tap on stage. Its name is the accessible name and
// the tooltip shown with a mouse. A disabled button is shown faded and ignores taps.
// With an address it is a link that looks the same (e.g. Edit opens the edit form).

import { html } from '../html.js';

/**
 * @param {{ name: string, action?: string, href?: string, content: ReturnType<typeof html> | string, disabled?: boolean }} button
 *   name: e.g. 'Close'; action: the data-action of the click (ui/events.js); href: the address
 *   it opens instead (a link); content: icon or text
 */
export function stageButton({ name, action = '', href = '', content, disabled = false }) {
  if (href) return html`<a class="stage-button" href="${href}" aria-label="${name}" title="${name}">${content}</a>`;
  return html`<button class="stage-button" type="button" aria-label="${name}" title="${name}" data-action="${action}" ${disabled && 'disabled'}>${content}</button>`;
}

/** The close icon: an × drawn as a 24 px line icon in the text color. */
export const CLOSE_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

/** The edit icon: a pencil drawn as a 24 px line icon in the text color. */
export const EDIT_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>`;

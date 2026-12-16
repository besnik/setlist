// Stage button (product spec songs.md, "Song view screen (M3)"): a round 56 px
// button for stage screens, one tap on stage. Its name is the accessible name and
// the tooltip shown with a mouse. A disabled button is shown faded and ignores taps.
// A toggle (Columns, Full screen) shows whether it is on with aria-pressed.
// With an address it is a link that looks the same (e.g. Edit opens the edit form).
// Plain (Close, Edit; T-151): the same 56 px target without the round surface, only the icon.

import { html } from '../html.js';

/**
 * @param {{ name: string, action?: string, href?: string, content: ReturnType<typeof html> | string, disabled?: boolean, pressed?: boolean, plain?: boolean }} button
 *   name: e.g. 'Close'; action: the data-action of the click (ui/events.js); href: the address
 *   it opens instead (a link); content: icon or text; pressed: given, the button is a toggle
 *   and this says whether it is on; plain: only the icon, no round surface
 */
export function stageButton({ name, action = '', href = '', content, disabled = false, pressed, plain = false }) {
  const look = plain ? 'stage-button stage-button--plain' : 'stage-button';
  if (href) return html`<a class="${look}" href="${href}" aria-label="${name}" title="${name}">${content}</a>`;
  if (pressed !== undefined) {
    return html`<button class="${look}" type="button" aria-label="${name}" title="${name}" data-action="${action}" aria-pressed="${String(pressed)}" ${disabled && 'disabled'}>${content}</button>`;
  }
  return html`<button class="${look}" type="button" aria-label="${name}" title="${name}" data-action="${action}" ${disabled && 'disabled'}>${content}</button>`;
}

/** The close icon: an × drawn as a 24 px line icon in the text color. */
export const CLOSE_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

/** The edit icon: a pencil drawn as a 24 px line icon in the text color. */
export const EDIT_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>`;

/** The columns icon: a page split into two columns, a 24 px line icon in the text color. */
export const COLUMNS_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16M6 8h3M6 12h3M6 16h3M15 8h3M15 12h3M15 16h3"/></svg>`;

/** The full screen icon: the four corners of a frame, a 24 px line icon in the text color. */
export const FULL_SCREEN_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;

/** The leave full screen icon: the four corners turned inwards, a 24 px line icon in the text color. */
export const LEAVE_FULL_SCREEN_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>`;

// Keeps the keyboard's and the screen reader's place when a live part of a screen is
// rendered again by itself (live-room.md: somebody comes or goes): the focus goes back to
// the same control, known by its action and item (a link without an action by its address),
// not by its element.

import { render } from './html.js';

const CONTROLS = '[data-action], a[href]';
const keyOf = (element) => (element.matches('[data-action]') ? ['data-action', 'data-item'] : ['href']).map((name) => element.getAttribute(name)).join(' ');

/**
 * Renders the place again; a focused control in it keeps the focus.
 * @param {HTMLElement} place
 * @param {import('./html.js').SafeHtml} template
 */
export function renderKeepingFocus(place, template) {
  const back = place.contains(document.activeElement) ? focusKeeper(document.activeElement) : null;
  render(place, template);
  back?.();
}

/**
 * Remembers a control; the returned function focuses it, or the one rendered in its place,
 * when nothing else has the focus.
 * @param {Element | null} element
 * @returns {() => void}
 */
export function focusKeeper(element) {
  const key = element?.matches(CONTROLS) ? keyOf(element) : null;
  return () => {
    // A button of a dialog just closed keeps the focus for a moment, though nobody sees it.
    const focused = document.activeElement;
    if (key === null || (focused && focused !== document.body && !focused.closest('dialog:not([open])'))) return;
    const same = [...document.querySelectorAll(CONTROLS)].find((each) => keyOf(each) === key);
    if (same instanceof HTMLElement) same.focus({ preventScroll: true });
  };
}

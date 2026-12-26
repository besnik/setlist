// The flag shown beside a language's name in the Language setting (product spec
// languages.md, "UX and visual design"): a drawing, because Windows has no flag emoji.
// Decoration only, the name always stands beside it. One drawing per language of
// ui/texts/languages.js (checked by a unit test), 24 × 16.

import { html } from '../html.js';

/** @type {Readonly<Record<string, ReturnType<typeof html>>>} */
const FLAGS = Object.freeze({
  // The United Kingdom: the app's English writes its dates the British way.
  en: html`<path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.2" d="M0 0l24 16M24 0L0 16"/><path stroke="#c8102e" stroke-width="1.3" d="M0 0l24 16M24 0L0 16"/><path stroke="#fff" stroke-width="5.2" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3" d="M12 0v16M0 8h24"/>`,
  sk: html`<path fill="#fff" d="M0 0h24v5.33H0z"/><path fill="#0b4ea2" d="M0 5.33h24v5.34H0z"/><path fill="#ee1c25" d="M0 10.67h24V16H0z"/><path fill="#ee1c25" stroke="#fff" stroke-width="0.9" d="M4 3.6h7.4v4.6c0 2.4-1.7 3.8-3.7 4.7C5.7 12 4 10.6 4 8.2z"/><path fill="#0b4ea2" d="M5.2 10.7c.5-.9 1.5-1 2.5-.4 1-.6 2-.5 2.5.4-.6.7-1.5 1.2-2.5 1.7-1-.5-1.9-1-2.5-1.7z"/><path stroke="#fff" stroke-width="0.9" d="M7.7 4.7v5.6M6.3 6h2.8M5.8 7.8h3.8"/>`,
  cs: html`<path fill="#fff" d="M0 0h24v8H0z"/><path fill="#d7141a" d="M0 8h24v8H0z"/><path fill="#11457e" d="M0 0l12 8L0 16z"/>`,
  de: html`<path fill="#000" d="M0 0h24v5.33H0z"/><path fill="#d00" d="M0 5.33h24v5.34H0z"/><path fill="#ffce00" d="M0 10.67h24V16H0z"/>`,
});

/** Whether a language has its flag. @param {string} code */
export const hasFlag = (code) => Object.hasOwn(FLAGS, code);

/** @param {string} code the code of a language */
export const flag = (code) => html`<svg class="flag" viewBox="0 0 24 16" fill="none" aria-hidden="true">${FLAGS[code]}</svg>`;

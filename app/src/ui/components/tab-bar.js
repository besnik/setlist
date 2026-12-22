// Tab bar (product spec setlists.md, Navigation; design guidelines, "Components (M6)",
// Tab bar): the bar at the bottom of the Songs, Setlists and Band screens with one tab
// for each; the Band tab is hidden for now (BAND_TAB_SHOWN). Tabs are links to the
// screens' addresses with the action `switch-tab`; the screen's action (ui/tabs.js)
// replaces the address instead of adding a history entry. The active tab is marked with aria-current. Pure: the active tab in, HTML out.

import { html } from '../html.js';
import { BAND_HASH, SETLISTS_HASH, SONGS_HASH } from '../routes.js';

/** @typedef {'songs' | 'setlists' | 'band'} Tab */

// The Band tab stays hidden until a live room can be joined and started in the app
// (live-room.md, Band tab; CEO, 2026-12-22): the Songs and Setlists screens show two
// tabs, the Band screen, reached only by its address, all three. T-223 sets it to true.
// The Settings screen's Live room section follows it too (views/settings-view.js).
export const BAND_TAB_SHOWN = false;

// The icons: 24 px, 2 px stroke in the tab's text color. Songs: a music note (T-150);
// Setlists: a numbered list; Band: two people (T-218).
const SONGS_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`;
const SETLISTS_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M3.5 14.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.3c0 1.2-3 2-3 3.7h3"/></svg>`;
const BAND_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2.2.8 3.5 2.8 3.5 5.4"/></svg>`;

const TABS = [
  { tab: 'songs', label: 'Songs', hash: SONGS_HASH, icon: SONGS_ICON },
  { tab: 'setlists', label: 'Setlists', hash: SETLISTS_HASH, icon: SETLISTS_ICON },
  { tab: 'band', label: 'Band', hash: BAND_HASH, icon: BAND_ICON },
];

/**
 * @param {Tab} active the tab of the shown screen
 */
export function tabBar(active) {
  const tabs = TABS.filter(({ tab }) => tab !== 'band' || BAND_TAB_SHOWN || active === 'band');
  return html`<nav class="tab-bar" aria-label="Main">
  <div class="tab-bar__tabs">${tabs.map((tab) => tabLink(tab, tab.tab === active))}</div>
</nav>`;
}

// Two templates, because a value in a tag can only be a bare attribute name (html.js).
function tabLink({ label, hash, icon }, current) {
  const content = html`${icon}<span class="tab-bar__label">${label}</span>`;
  return current
    ? html`<a class="tab-bar__tab" href="${hash}" data-action="switch-tab" aria-current="page">${content}</a>`
    : html`<a class="tab-bar__tab" href="${hash}" data-action="switch-tab">${content}</a>`;
}

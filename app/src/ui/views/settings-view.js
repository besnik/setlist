// The Settings screen (product spec settings.md, "Settings screen" and "Reset data";
// UX "Settings screen" and "Reset question and failure message"): the back button,
// the header "Settings" and the settings grouped in sections, each with a section
// heading and a card: Language (M310, components/language-section.js; not shown while only
// one language is offered), Chords (M10) with the radio choice Chord notation, Play mode
// (T-095) with the checkbox row Show videos in play mode, Theme (M101) with the radio
// choice Theme and below it the round swatches of Accent colour (T-154), Sync (M104, components/sync-section.js), Live room
// (T-220, components/live-room-section.js), then Data: a short text and
// Reset data…, with its question (its line about the cloud shown only while a cloud
// is connected) and its failure message, and the empty dialog of a sync's conflict
// questions (components/sync-conflicts.js). No tab bar, no More button,
// no Save or Cancel (a setting is saved as soon as it is changed). A pure view: HTML out.

import { ACCENTS } from '../../domain/accent.js';
import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { bandKeyDialog } from '../components/band-key-dialog.js';
import { LANGUAGE_ICON, languageDialog, languageRow } from '../components/language-section.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { dialog } from '../components/dialog.js';
import { liveRoomSection, removeKeyQuestion } from '../components/live-room-section.js';
import { syncSection } from '../components/sync-section.js';
import { syncConflictsDialog } from '../components/sync-conflicts.js';
import { t } from '../texts.js';

/** The ids of the dialogs, so the screen can open them. */
export const RESET_DIALOG_ID = 'reset-data-dialog';
export const RESET_FAILURE_DIALOG_ID = 'reset-failure-dialog';

/** The id of the Reset data question's line about the cloud, and of the Sync section's card. */
export const RESET_SYNC_LINE_ID = 'reset-data-sync-line';
export const SYNC_CARD_ID = 'settings-sync';

/** The action of the Show videos in play mode checkbox (its `change` event). */
export const PLAY_VIDEO_ACTION = 'toggle-play-video';

/** The action of the Chord notation radios (their `change` event); a radio's value is the notation. */
export const CHORD_NOTATION_ACTION = 'choose-chord-notation';

/** The action of the Theme radios (their `change` event); a radio's value is the theme. */
export const THEME_ACTION = 'choose-theme';

/** The action of the Accent colour radios (their `change` event); a radio's value is the accent. */
export const ACCENT_ACTION = 'choose-accent';

/**
 * The values of Chord notation in order, with their labels and texts (settings.md).
 * @returns {{ value: import('../../domain/chord-notation.js').ChordNotation, label: string, text: string }[]}
 */
const chordNotationChoices = () => [
  { value: 'as-written', label: t('settings.notation.asWritten'), text: t('settings.notation.asWritten.text') },
  { value: 'international', label: t('notation.international.choice'), text: t('settings.notation.international.text') },
  { value: 'german', label: t('notation.german.choice'), text: t('settings.notation.german.text') },
];

/**
 * The values of Theme in order, with their labels and texts (settings.md).
 * @returns {{ value: import('../../domain/theme.js').Theme, label: string, text: string }[]}
 */
const themeChoices = () => [
  { value: 'auto', label: t('settings.theme.auto'), text: t('settings.theme.auto.text') },
  { value: 'light', label: t('settings.theme.light'), text: t('settings.theme.light.text') },
  { value: 'dark', label: t('settings.theme.dark'), text: t('settings.theme.dark.text') },
];

/**
 * The names of the accent colours, in the order of domain/accent.js (settings.md).
 * @returns {Record<import('../../domain/accent.js').Accent, string>}
 */
const accentNames = () => ({
  orange: t('settings.accent.orange'),
  blue: t('settings.accent.blue'),
  teal: t('settings.accent.teal'),
  violet: t('settings.accent.violet'),
  pink: t('settings.accent.pink'),
  graphite: t('settings.accent.graphite'),
  ocean: t('settings.accent.ocean'),
  forest: t('settings.accent.forest'),
  sunset: t('settings.accent.sunset'),
  berry: t('settings.accent.berry'),
});

/**
 * The whole screen.
 * @param {{ language: import('../language.js').LanguageSetting, chordNotation: import('../../domain/chord-notation.js').ChordNotation, playVideo: boolean,
 *   theme: import('../../domain/theme.js').Theme, accent: import('../../domain/accent.js').Accent,
 *   nickname: string, bandKey: string, guest: import('../../domain/guest-setlist.js').GuestSetlist | null, inRoom: boolean,
 *   sync: import('../components/sync-section.js').SyncCard }} settings
 *   the device's preferences shown, and the first state of the Sync card
 */
export function settingsView({ language, chordNotation, playVideo, theme, accent, nickname, bandKey, guest, inRoom, sync }) {
  const choosesLanguage = language.languages.length > 1;
  return html`
    ${backButton(t('common.back'))}
    <header class="page-header settings-header">
      <div class="page-header__text">
        <h1>${t('menu.settings')}</h1>
      </div>
    </header>
    ${choosesLanguage && section('language', t('settings.language'), languageRow(language, headingIdOf('language')), LANGUAGE_ICON)}
    ${section('chords', t('settings.chords'), chordsContent(chordNotation))}
    ${section('play-mode', t('settings.playMode'), playModeContent(playVideo))}
    ${section('theme', t('settings.theme'), themeContent(theme, accent))}
    ${section('sync', t('settings.sync'), syncSection(sync))}
    ${section('live-room', t('liveRoom.title'), liveRoomSection({ nickname, bandKey }))}
    ${section('data', t('settings.data'), dataContent())}
    ${choosesLanguage && languageDialog(language)}
    ${resetQuestion(guest, inRoom)}
    ${resetFailure()}
    ${bandKeyDialog({ confirm: t('settings.saveKey') })}
    ${removeKeyQuestion()}
    ${syncConflictsDialog()}
  `;
}

// The Chords section: the radio choice Chord notation and the note below it.
function chordsContent(chordNotation) {
  return html`
    ${radioChoice({ name: 'chord-notation', legend: t('settings.notation'), action: CHORD_NOTATION_ACTION, choices: chordNotationChoices(), value: chordNotation })}
    <p class="settings-choice__note">${t('settings.notation.note', { notSure: t('notation.unknown') })}</p>
  `;
}

// The Theme section: the radio choice Theme, then Accent colour.
function themeContent(theme, accent) {
  return html`
    ${radioChoice({ name: 'theme', legend: t('settings.theme'), action: THEME_ACTION, choices: themeChoices(), value: theme })}
    ${accentChoice(accent)}
  `;
}

/**
 * Accent colour (T-154): a radio choice shown as a grid of round swatches, each with its
 * name below. The radio covers its swatch and name, unseen, so the whole item is the
 * target and the keyboard and screen readers use it as any radio; the swatch is a picture.
 * @param {import('../../domain/accent.js').Accent} value
 */
function accentChoice(value) {
  const names = accentNames();
  return html`
    <fieldset class="settings-choice accent-choice">
      <legend class="settings-option__label">${t('settings.accent')}</legend>
      <div class="accent-choice__list">
        ${ACCENTS.map((accent) => html`
          <label class="accent-choice__item">
            <input class="accent-choice__input" type="radio" name="accent" value="${accent}" data-action="${ACCENT_ACTION}"
              ${accent === value && 'checked'}>
            <span class="accent-choice__swatch accent-choice__swatch--${accent}" aria-hidden="true"></span>
            <span class="accent-choice__name">${names[accent]}</span>
          </label>
        `)}
      </div>
    </fieldset>
  `;
}

/**
 * A radio choice of one setting in a fieldset with its legend, each value's text below
 * its label (the whole row is the label, so the whole row chooses it).
 * @param {{ name: string, legend: string, action: string, value: string,
 *   choices: { value: string, label: string, text: string }[] }} options
 */
function radioChoice({ name, legend, action, choices, value }) {
  return html`
    <fieldset class="settings-choice">
      <legend class="settings-option__label">${legend}</legend>
      ${choices.map((choice) => html`
        <label class="radio-choice settings-choice__row">
          <input type="radio" name="${name}" value="${choice.value}" data-action="${action}"
            ${choice.value === value && 'checked'}>
          <span class="settings-choice__text">
            <span class="settings-choice__label">${choice.label}</span>
            <span class="settings-option__text">${choice.text}</span>
          </span>
        </label>
      `)}
    </fieldset>
  `;
}

// The Play mode section: the checkbox row Show videos in play mode with its text below
// the label (the row as in a dialog: no row background, no side padding).
function playModeContent(playVideo) {
  return html`
    <ul class="dialog-list">
      ${checkboxRow({
        action: PLAY_VIDEO_ACTION,
        item: 'play-video',
        checked: playVideo,
        content: html`
          <div class="checkbox-row__text">
            <div class="settings-option__label">${t('settings.showVideos')}</div>
            <div class="settings-option__text">${t('settings.showVideos.text')}</div>
          </div>
        `,
      })}
    </ul>
  `;
}

// The Data section: the text and Reset data… (a danger outline, the full card width).
function dataContent() {
  return html`
    <p class="settings-section__text">${t('settings.data.text')}</p>
    <button class="pill-button pill-button--danger-outline settings-section__button" type="button" data-action="reset-data"
      aria-haspopup="dialog" aria-controls="${RESET_DIALOG_ID}">${t('resetData.open')}</button>
  `;
}

/** The question before a reset: Cancel (safe, focused) and Reset (danger); the line about the cloud is hidden until the screen shows it.
 * @param {import('../../domain/guest-setlist.js').GuestSetlist | null} guest the setlist of a live room, which goes too
 * @param {boolean} inRoom whether this device is in a live room as a member, which it leaves */
export function resetQuestion(guest, inRoom) {
  return dialog({
    id: RESET_DIALOG_ID,
    title: t('resetData.question'),
    content: html`
      <p>${t('resetData.text')}</p>
      <p>${t('resetData.backUpFirst', { item: t('menu.backUp'), screen: t('tabs.songs') })}</p>
      ${guest && html`<p>${inRoom ? t('resetData.guestSetlistInRoom', { name: guest.setlist.name }) : t('resetData.guestSetlist', { name: guest.setlist.name })}</p>`}
      <p id="${RESET_SYNC_LINE_ID}" hidden>${t('resetData.cloud')}</p>
    `,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: t('resetData.reset'), value: 'reset', variant: 'danger' },
    ],
  });
}

/** The message when the reset could not be saved: one button, Close. */
export function resetFailure() {
  return dialog({
    id: RESET_FAILURE_DIALOG_ID,
    title: t('resetData.title'),
    content: html`<p>${t('resetData.failed')}</p>`,
    buttons: [{ label: t('common.close'), value: 'close' }],
  });
}

/** The id of a section's heading. @param {string} id */
const headingIdOf = (id) => `settings-${id}-heading`;

/**
 * One section: its heading and a card with its content.
 * @param {string} id unique in the page, names the heading
 * @param {string} title the section heading
 * @param {ReturnType<typeof html>} content
 * @param {ReturnType<typeof html> | ''} [icon] before the title
 */
function section(id, title, content, icon = '') {
  const headingId = headingIdOf(id);
  return html`
    <section class="settings-section" aria-labelledby="${headingId}">
      <h2 class="settings-section__heading" id="${headingId}">${icon}${title}</h2>
      <div class="settings-section__card" id="settings-${id}">${content}</div>
    </section>
  `;
}

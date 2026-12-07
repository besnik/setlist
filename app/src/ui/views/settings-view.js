// The Settings screen (product spec settings.md, "Settings screen" and "Reset data";
// UX "Settings screen" and "Reset question and failure message"): the back button,
// the header "Settings" and the settings grouped in sections, each with a section
// heading and a card: Chords (M10) with the radio choice Chord notation, Play mode
// (T-095) with the checkbox row Show videos in play mode, then Data: a short text and
// Reset data…, with its question and its failure message. No tab bar, no More button,
// no Save or Cancel (a setting is saved as soon as it is changed). A pure view: HTML out.

import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { dialog } from '../components/dialog.js';

/** The ids of the dialogs, so the screen can open them. */
export const RESET_DIALOG_ID = 'reset-data-dialog';
export const RESET_FAILURE_DIALOG_ID = 'reset-failure-dialog';

/** The action of the Show videos in play mode checkbox (its `change` event). */
export const PLAY_VIDEO_ACTION = 'toggle-play-video';

/** The action of the Chord notation radios (their `change` event); a radio's value is the notation. */
export const CHORD_NOTATION_ACTION = 'choose-chord-notation';

/**
 * The values of Chord notation in order, with their labels and texts (settings.md).
 * @type {{ value: import('../../domain/chord-notation.js').ChordNotation, label: string, text: string }[]}
 */
const CHORD_NOTATION_CHOICES = [
  { value: 'as-written', label: 'As written', text: 'Chords as typed in each song.' },
  { value: 'international', label: 'International — B, Bb', text: 'Songs in German notation show H as B and B as Bb.' },
  { value: 'german', label: 'German — H, B', text: 'Songs in International notation show B as H and Bb as B.' },
];

/**
 * The whole screen.
 * @param {{ chordNotation: import('../../domain/chord-notation.js').ChordNotation, playVideo: boolean }} settings
 *   the device's preferences shown
 */
export function settingsView({ chordNotation, playVideo }) {
  return html`
    ${backButton('Back')}
    <header class="page-header settings-header">
      <div class="page-header__text">
        <h1>Settings</h1>
      </div>
    </header>
    ${section('chords', 'Chords', chordsContent(chordNotation))}
    ${section('play-mode', 'Play mode', playModeContent(playVideo))}
    ${section('data', 'Data', dataContent())}
    ${resetQuestion()}
    ${resetFailure()}
  `;
}

// The Chords section: the radio choice Chord notation in a fieldset, each value's text
// below its label (the whole row is the label, so the whole row chooses it; the radio
// is named by its label and described by its text), and the note below the choice.
function chordsContent(chordNotation) {
  return html`
    <fieldset class="settings-choice">
      <legend class="settings-option__label">Chord notation</legend>
      ${CHORD_NOTATION_CHOICES.map((choice) => {
        const id = `chord-notation-${choice.value}`;
        return html`
          <label class="radio-choice settings-choice__row">
            <input type="radio" name="chord-notation" value="${choice.value}" data-action="${CHORD_NOTATION_ACTION}"
              aria-labelledby="${id}-label" aria-describedby="${id}-text" ${choice.value === chordNotation && 'checked'}>
            <span class="settings-choice__text">
              <span class="settings-choice__label" id="${id}-label">${choice.label}</span>
              <span class="settings-option__text" id="${id}-text">${choice.text}</span>
            </span>
          </label>
        `;
      })}
    </fieldset>
    <p class="settings-choice__note">Songs keep their own notation; only the display changes. Songs with notation Not sure are always shown as written.</p>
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
            <div class="settings-option__label">Show videos in play mode</div>
            <div class="settings-option__text">Songs with a YouTube link show the video at the end of the song, as in the Song view.</div>
          </div>
        `,
      })}
    </ul>
  `;
}

// The Data section: the text and Reset data… (a danger outline, the full card width).
function dataContent() {
  return html`
    <p class="settings-section__text">Delete all songs and setlists on this device and start again with the sample songs.</p>
    <button class="pill-button pill-button--danger-outline settings-section__button" type="button" data-action="reset-data"
      aria-haspopup="dialog" aria-controls="${RESET_DIALOG_ID}">Reset data…</button>
  `;
}

/** The question before a reset: Cancel (safe, focused) and Reset (danger). */
export function resetQuestion() {
  return dialog({
    id: RESET_DIALOG_ID,
    title: 'Reset data?',
    content: html`
      <p>All songs and setlists on this device will be deleted, and the sample songs and the sample setlist come back, as on the first start. There is no undo.</p>
      <p>To keep a copy, choose Back up everything in the ⋯ menu of the Songs screen first.</p>
    `,
    buttons: [
      { label: 'Cancel', value: 'cancel' },
      { label: 'Reset', value: 'reset', variant: 'danger' },
    ],
  });
}

/** The message when the reset could not be saved: one button, Close. */
export function resetFailure() {
  return dialog({
    id: RESET_FAILURE_DIALOG_ID,
    title: 'Reset data',
    content: html`<p>Could not reset the data. The device's storage is full or not available. Nothing was changed.</p>`,
    buttons: [{ label: 'Close', value: 'close' }],
  });
}

/**
 * One section: its heading and a card with its content.
 * @param {string} id unique in the page, names the heading
 * @param {string} title the section heading
 * @param {ReturnType<typeof html>} content
 */
function section(id, title, content) {
  const headingId = `settings-${id}-heading`;
  return html`
    <section class="settings-section" aria-labelledby="${headingId}">
      <h2 class="settings-section__heading" id="${headingId}">${title}</h2>
      <div class="settings-section__card" id="settings-${id}">${content}</div>
    </section>
  `;
}

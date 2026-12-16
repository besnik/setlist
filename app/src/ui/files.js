// Files of the device (product spec import-export.md, "Sending the file out" and
// "Choosing the file"; ARCHITECTURE.md, "Import and export"): the browser's file APIs
// and nothing else — no storage, no rules of the file.
//
// Choosing a file to import: the device's file chooser (a hidden file input offering
// Setlist files and song texts, M202), and reading the chosen file's bytes as UTF-8
// text. Nothing in it is run or used as an address; its name only tells a Setlist file
// from a song text (domain/import-kind.js).
//
// Sending an exported file out: on a phone or a tablet
// (a touch screen is the main input, `pointer: coarse`) whose browser can share files,
// through the system's share menu; otherwise, or when the browser refuses the share
// menu, as a download (a link with a `blob:` address, which the policy in index.html
// allows: a download is no request of the page).
//
// Safari opens the share menu only right after a tap; the caller should do little
// work between the tap and sendFile (a refused share menu falls back to the download).

import { log } from './log.js';

/** The media type of a Setlist file. */
const JSON_TYPE = 'application/json';

/** What the file chooser offers: Setlist files and song texts (ChordPro, plain text). */
export const IMPORT_ACCEPT = `.json,${JSON_TYPE},.cho,.chordpro,.chopro,.crd,.pro,.txt`;

// How long the address of a downloaded file stays valid: some browsers start the
// download only after the click has returned.
const REVOKE_AFTER_MS = 60_000;

// The failures of reading a chosen file that the user can meet (ADR P-0007): the file
// was changed, moved or deleted after it was chosen, or the device refused to read it.
const READ_FAILURES = new Set(['NotReadableError', 'NotFoundError', 'SecurityError']);

/**
 * Opens the device's file chooser for one file to import and waits for the choice.
 * Must be called right after a tap (browsers open the chooser only then).
 * @returns {Promise<File | null>} the chosen file, or null when the chooser was closed
 *   without one
 */
export function chooseFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = IMPORT_ACCEPT;
    input.hidden = true;
    // The input stays in the page until the choice is made: Safari opens the chooser
    // only for an input in the page.
    const settle = (/** @type {File | null} */ file) => {
      input.remove();
      resolve(file);
    };
    input.addEventListener('change', () => settle(input.files?.[0] ?? null), { once: true });
    input.addEventListener('cancel', () => settle(null), { once: true });
    document.body.append(input);
    input.click();
  });
}

/**
 * Reads a chosen file as UTF-8 text: the text with a byte order mark at its start
 * dropped (a byte that is not UTF-8 read as U+FFFD, as the browser reads text), whether
 * the whole file is valid UTF-8, and whether it holds a zero byte.
 * @param {File} file
 * @returns {Promise<import('../domain/import-kind.js').ReadFile | null>} null when the
 *   file cannot be read
 */
export async function readFileText(file) {
  let bytes;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch (error) {
    if (!READ_FAILURES.has(error?.name)) throw error;
    log.warn(`A chosen file could not be read (${error.name}).`);
    return null;
  }
  return decodeFile(bytes);
}

/**
 * Decodes a file's bytes (readFileText, apart from the device).
 * @param {Uint8Array} bytes
 * @returns {import('../domain/import-kind.js').ReadFile}
 */
export function decodeFile(bytes) {
  const zeroByte = bytes.includes(0);
  try {
    // fatal: a byte that is not UTF-8 is an error, not a replaced character
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), utf8: true, zeroByte };
  } catch (error) {
    if (!(error instanceof TypeError)) throw error; // the decoder's error for bytes that are not UTF-8
    return { text: new TextDecoder('utf-8').decode(bytes), utf8: false, zeroByte };
  }
}

/**
 * Sends a file out: shares it or downloads it.
 * @param {string} name the file's name, e.g. 'setlist-backup-2026-11-30.json'
 * @param {string} text its content
 * @returns {Promise<'shared' | 'downloaded' | 'closed'>} closed: the share menu was
 *   closed without a choice (nothing else happens)
 */
export async function sendFile(name, text) {
  const file = new File([text], name, { type: JSON_TYPE });
  if (canShare(file)) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      const next = afterShareError(error?.name);
      if (next === 'closed') return 'closed';
      if (next === 'download-and-log') log.warn(`The share menu failed (${error?.name}); the file is downloaded instead.`);
    }
  }
  download(file);
  return 'downloaded';
}

/**
 * What a failed share menu leads to, by the error's name (product spec
 * import-export.md, "Sending the file out"): closed without a choice (AbortError) —
 * nothing else; refused by the browser (NotAllowedError, e.g. too long after the tap) —
 * the file is downloaded instead; any other failure — downloaded too, so the file is
 * never lost, and logged.
 * @param {string | undefined} errorName
 * @returns {'closed' | 'download' | 'download-and-log'}
 */
export function afterShareError(errorName) {
  if (errorName === 'AbortError') return 'closed';
  if (errorName === 'NotAllowedError') return 'download';
  return 'download-and-log';
}

/** Whether to use the share menu: a touch device whose browser can share this file. */
function canShare(file) {
  if (!window.matchMedia('(pointer: coarse)').matches) return false;
  return typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

/** Downloads the file as the browser downloads files (usually into Downloads). */
function download(file) {
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = file.name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), REVOKE_AFTER_MS);
}

// What a file chosen in Import file is (product spec import-export.md, "Choosing the
// file" and "A song text", M202): a Setlist file (domain/library-file.js checks it) or
// one song text, which goes into the New song form. The file is told by its content:
// its name counts only when it ends with `.json`, so a damaged backup still gets the
// Setlist file's message, never the song form. And the checks of a song text, as
// error codes (the screen words them, ui/components/import-message.js). Pure logic, no
// browser APIs: reading and decoding the file's bytes is ui/files.js's work.

import { SONG_FIELD_LIMITS } from './song-fields.js';

/**
 * A chosen file as read by the device layer: its text decoded as UTF-8 (a byte order
 * mark at the start dropped; a byte that is not UTF-8 read as U+FFFD), whether all of
 * it is valid UTF-8, and whether it holds a zero byte (a binary file).
 * @typedef {{ text: string, utf8: boolean, zeroByte: boolean }} ReadFile
 */

/**
 * Why a song text cannot go into the form.
 * - `not-text`: the file holds a zero byte (a picture, a PDF, any binary file).
 * - `not-utf8`: the file is not valid UTF-8.
 * - `empty`: the text is empty or only spaces and line breaks.
 * - `too-long`: longer than the song text's maximum; `length` is the text's length,
 *   each line break counted once.
 * @typedef {{ code: 'not-text' }
 *   | { code: 'not-utf8' }
 *   | { code: 'empty' }
 *   | { code: 'too-long', length: number }} SongTextError
 */

/**
 * Whether a chosen file is checked as a Setlist file or is a song text: a name ending
 * with `.json` (any letter case), or a text that is JSON (any JSON value), is a
 * Setlist file. The name is used for nothing else.
 * @param {string} name the file's name
 * @param {string} text the file's text (ReadFile.text)
 * @returns {'setlist-file' | 'song-text'}
 */
export function importKind(name, text) {
  if (name.toLowerCase().endsWith('.json')) return 'setlist-file';
  try {
    JSON.parse(text);
    return 'setlist-file';
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error; // only "not JSON" is expected
    return 'song-text';
  }
}

/**
 * The first problem of a song text, in the order of the spec's table, or null when
 * the text goes into the form as it is.
 * @param {ReadFile} file
 * @returns {SongTextError | null}
 */
export function songTextError({ text, utf8, zeroByte }) {
  if (zeroByte) return { code: 'not-text' };
  if (!utf8) return { code: 'not-utf8' };
  if (text.trim() === '') return { code: 'empty' };
  // Counted as the Text field holds it, where every line break is one `\n` (as Save checks it).
  const length = text.replace(/\r\n?/g, '\n').length;
  if (length > SONG_FIELD_LIMITS.text) return { code: 'too-long', length };
  return null;
}

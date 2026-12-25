// The words of what is wrong with a typed value: the domain checks it and answers with a
// code and its values (InputError of domain/song-fields.js); the line below the field, or
// at the top of the screen, is written here.

import { t } from '../texts.js';

/** @typedef {import('../../domain/song-fields.js').InputError} InputError */

/** @type {Record<InputError['code'], (error: any) => string>} */
const LINES = {
  'title-missing': () => t('error.titleMissing'),
  'name-missing': () => t('error.nameMissing'),
  'nickname-missing': () => t('error.nicknameMissing'),
  'pin-incomplete': () => t('error.pinIncomplete'),
  'too-long': ({ length, max }) => t('error.tooLong', { count: length, max }),
  'too-many-tags': ({ max }) => t('error.tooManyTags', { count: max }),
  'too-many-songs': ({ count, max }) => t('error.tooManySongs', { count, max }),
  'no-format': () => t('error.noFormat'),
  'no-notation': () => t('error.noNotation'),
  'not-youtube': () => t('error.notYoutube'),
};

/**
 * @param {InputError | null | undefined} error
 * @returns {string | null} null when nothing is wrong
 */
export const fieldErrorText = (error) => (error ? LINES[error.code](error) : null);

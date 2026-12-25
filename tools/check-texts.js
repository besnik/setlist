// Rule 19 of the project check (tools/check.js): every text for the user is in the
// dictionaries of app/src/ui/texts/ (product spec languages.md, "Checks").
//
// - A file of ui/ or domain/ has no text for the user outside them: letters between the
//   tags of an `html` template or in its aria-label, placeholder, title or alt, or a string
//   that reads as a sentence or a label (a capital letter first, or several words). Left
//   out: log lines, messages of thrown errors, comparisons, the AI prompt and NOT_TEXTS.
// - A key is written out in the call, t('area.what'), is in en.js once, and is used.
//
// The dictionaries themselves are checked by tests/app/unit/dictionaries.test.js.

import { scanCode } from './scan-code.js';

const TEXTS_DIR = 'app/src/ui/texts/';
const ENGLISH = `${TEXTS_DIR}en.js`;
const CHECKED = /^app\/src\/(ui|domain)\/.*\.js$/;
const AI_PROMPT = 'app/src/domain/ai-prompt.js';

/** Files whose texts are not moved yet (M310, T-255 to T-262). It only gets shorter; the last task removes it. */
export const TO_MOVE = [
  // T-255: the domain.
  'domain/backup-reminder.js',
  'domain/day-time.js',
  'domain/feedback-mail.js',
  'domain/member-room.js',
  'domain/room-messages.js',
  'domain/room-name.js',
  'domain/setlists.js',
  'domain/song-fields.js',
  'domain/songs.js',
  // T-256: the Songs screen, the More menus, search, backup and export.
  'ui/components/artist-name.js',
  'ui/components/menu.js',
  'ui/components/search-field.js',
  'ui/components/tag-filter.js',
  'ui/library-actions.js',
  'ui/views/export-setlists-view.js',
  'ui/views/export-songs-view.js',
  'ui/views/songs-view.js',
  // T-257: the song form.
  'ui/components/ai-prompt-dialog.js',
  'ui/components/help-button.js',
  'ui/components/start-block.js',
  'ui/components/tag-field.js',
  'ui/screens/song-form-screen.js',
  'ui/views/song-form-view.js',
  // T-258: the Song view and play mode.
  'ui/components/full-screen-toggle.js',
  'ui/components/key-chip.js',
  'ui/components/play-bar.js',
  'ui/components/song-note.js',
  'ui/components/stage-bar.js',
  'ui/components/stage-song.js',
  'ui/components/tag-row.js',
  'ui/components/transpose-panel.js',
  'ui/components/unreadable-panel.js',
  'ui/components/video-block.js',
  'ui/screens/play-screen.js',
  'ui/song-note.js',
  'ui/views/song-view.js',
  // T-259: setlists.
  'ui/components/failure-message.js',
  'ui/components/name-dialog.js',
  'ui/components/row-buttons.js',
  'ui/views/setlist-edit-view.js',
  'ui/views/setlist-view.js',
  'ui/views/setlists-view.js',
  'ui/views/song-picker-view.js',
  // T-260: import and sync.
  'ui/components/import-message.js',
  'ui/components/sync-conflicts.js',
  'ui/components/sync-section.js',
  'ui/library-import.js',
  'ui/library-message.js',
  'ui/sync-flow.js',
  'ui/sync-sign-in.js',
  // T-261: Band and the live room.
  'ui/components/band-key-dialog.js',
  'ui/components/guest-setlist.js',
  'ui/components/led-rooms.js',
  'ui/components/live-room-section.js',
  'ui/components/member-room.js',
  'ui/components/person-row.js',
  'ui/components/play-room.js',
  'ui/components/right-button.js',
  'ui/components/room-controls.js',
  'ui/components/room-dialogs.js',
  'ui/play-room-link.js',
  'ui/screens/join-screen.js',
  'ui/screens/start-room-screen.js',
  'ui/views/band-view.js',
  'ui/views/join-view.js',
  'ui/views/room-view.js',
  'ui/views/start-room-view.js',
  // T-262: Settings and the notices.
  'ui/error-notice.js',
  'ui/update-notice.js',
  'ui/views/settings-view.js',
].map((path) => `app/src/${path}`);

/** Names that are the same in every language; the rest of the text around them still counts. */
const NAMES = /\b(?:Setlist|ChordPro|YouTube|Google Drive)\b/g;

/** Strings that read as texts but are values: keys, selectors, media queries, ids. A `${…}` in a template reads as `…`. */
const NOT_TEXTS = new Set(['Enter', 'Escape', 'NFD', 'not all', 'a, button', 'input, textarea, select',
  'XXXX-XXXX-XXXX', // the pattern of a band access key
  'A−', 'A+', // the buttons of the text size
  'R:', // the mark of a chorus in a song's text (domain/chordpro.js)
  'room …', // the id of a room's place in play mode (domain/led-room.js)
  'raw text', // a state of the template reader (ui/html.js)
]);

// Notes and chords (B, Bb, Es), names in camel case (ArrowLeft, NotFoundError), and CSS:
// a selector, a media query or a list of classes with a modifier (dialog dialog--stacked);
// ChordPro directives ({soc}) and the path of a drawing (M12 3v12).
const CODE_LIKE = /^(?:[A-H](?:[#b]|is|es|s)?|(?:\p{Lu}\p{Ll}+){2,}|[.#][\w…-].*|\([\w-]+: .*\)|--.*|\{[^}]*\}|M-?[\d.]+[\s,-][\d\s.,a-zA-Z-]*|[\w…-]+(?: [\w…-]+)*--[\w…-]+(?: [\w…-]+)*)$/u;

/**
 * Checks rule 19 over the files of app/src.
 * @param {Record<string, string>} sources file content by repository-relative path
 * @param {readonly string[]} [toMove] files whose texts are not moved yet
 * @returns {string[]} problem messages
 */
export function textProblems(sources, toMove = TO_MOVE) {
  const checked = Object.keys(sources).filter((path) => CHECKED.test(path) && !path.startsWith(TEXTS_DIR) && path !== AI_PROMPT);
  return [
    ...toMove.filter((path) => !checked.includes(path)).map((path) => `tools/check-texts.js: TO_MOVE names ${path}, which does not exist. Remove it from the list.`),
    ...checked.flatMap((path) => {
      const texts = userTexts(sources[path]);
      if (!toMove.includes(path)) return texts.map(({ line, text }) => `${path}:${line}: has a text for the user, '${text}'. Put it into ${ENGLISH} and ask for it with t('area.what') of app/src/ui/texts.js; the domain returns a code instead (ARCHITECTURE.md, "Texts and languages"). If it is no text for the user, add it to NOT_TEXTS in tools/check-texts.js.`);
      return texts.length ? [] : [`tools/check-texts.js: ${path} has no text left to move. Remove it from TO_MOVE.`];
    }),
    ...keyProblems(sources),
  ];
}

/** The keys: written once in English, written out where they are asked for, known and used. */
function keyProblems(sources) {
  const keys = keysOf(sources[ENGLISH]);
  const known = new Set(keys);
  const used = new Set();
  const problems = keys.filter((key, index) => keys.indexOf(key) !== index).map((key) => `${ENGLISH}: has the key '${key}' twice; the second hides the first. Remove or rename one.`);
  for (const [path, source] of Object.entries(sources)) {
    for (const { line, key } of keyCalls(source)) {
      if (key === null) problems.push(`${path}:${line}: asks for a text without a key written out. Write t('area.what'), with a choice around the calls (done ? t('a.b') : t('a.c')), so this check can find the key.`);
      else if (!known.has(key)) problems.push(`${path}:${line}: asks for the text '${key}', which ${ENGLISH} does not have. Fix the key or add the text.`);
      used.add(key);
    }
  }
  return [...problems, ...[...known].filter((key) => !used.has(key)).map((key) => `${ENGLISH}: the key '${key}' is used nowhere. Remove it from every dictionary, or use it.`)];
}

/** The keys of a dictionary file in their order: its quoted names before a colon. */
function keysOf(source) {
  const { code, strings } = scanCode(source);
  return strings.filter(({ end }) => /^\s*:/.test(code.slice(end))).map(({ text }) => text);
}

/** The calls of t and tParts in a file that imports them; key: null when it is not one plain string. */
function keyCalls(source) {
  if (!/\bfrom\s*'(?:\.\.?\/)+texts\.js'/.test(source)) return [];
  const { code, strings } = scanCode(source);
  return [...code.matchAll(/(?<![\w$.])(?:t|tParts)\(/g)].map((call) => {
    const open = call.index + call[0].length;
    const start = open + source.slice(open).search(/\S/);
    const key = strings.find((string) => string.start === start);
    return { line: lineAt(source, call.index), key: key && /^\s*[,)]/.test(code.slice(key.end)) ? key.text : null };
  });
}

const lineAt = (source, index) => source.slice(0, index).split('\n').length;

/**
 * The texts for the user written in a file.
 * @param {string} source
 * @returns {{ line: number, text: string }[]}
 */
export function userTexts(source) {
  const { code, strings, templates } = scanCode(source);
  const joined = templates.map(({ tag, start, end, chunks }) => ({ isHtml: tag === 'html', start, end, text: chunks.join('…') }));
  return [
    ...joined.filter(({ isHtml }) => isHtml).flatMap(({ start, text }) => htmlTexts(text).map((found) => ({ start, text: found }))),
    ...[...strings, ...joined.filter(({ isHtml }) => !isHtml)].filter((string) => AFTER_COUNT.test(code.slice(0, string.start)) || (readsAsText(string.text) && !isForDevelopers(code, string))),
  ].sort((a, b) => a.start - b.start).map(({ start, text }) => ({ line: lineAt(source, start), text: text.trim() }));
}

const isCode = (text) => NOT_TEXTS.has(text) || CODE_LIKE.test(text);

/** The words of `count === 1 ? 'song' : 'songs'`: a plural made in the code, which only a dictionary may do. */
const AFTER_COUNT = /=== 1\s*\?\s*$/;

/** The pieces of text in an html template: its named attributes and what is between the tags. */
function htmlTexts(markup) {
  const tags = /<!--[\s\S]*?-->|<[a-z/!](?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  const attributes = [...markup.matchAll(/\s(?:aria-label|placeholder|title|alt)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((match) => match[1] ?? match[2]);
  const between = markup.replace(tags, '\n').replace(/&#?\w+;/g, '').split('\n');
  return [...attributes, ...between].filter((text) => /\p{L}/u.test(text.replace(NAMES, '')) && !isCode(text.trim()));
}

/** Whether a string reads as a sentence or a label: a capital letter first, or several words (also a number and a word). */
function readsAsText(text) {
  if (isCode(text)) return false;
  const rest = text.replace(NAMES, '').trim();
  return /^\p{Lu}/u.test(rest) || /\p{L}[,.:;!?]?\s+[\p{L}…]|[\d…]\s+\p{L}{2}/u.test(rest);
}

/** Whether a string is compared with (===, case), logged, or the message of an error. */
function isForDevelopers(code, { start, end }) {
  if (/(?:[=!]==\s*|\bcase\s+)$/.test(code.slice(0, start)) || /^\s*[=!]==/.test(code.slice(end))) return true;
  // Walks back over the brackets around the string, up to the block it stands in.
  let depth = 0;
  for (let i = start - 1; i >= 0; i -= 1) {
    if (')]}'.includes(code[i])) depth += 1;
    else if ('([{'.includes(code[i]) && --depth < 0) {
      if (code[i] === '{') return false;
      if (code[i] === '(' && /(?:\blog\.\w+|\bnew \w*Error|\bfail)\s*$/.test(code.slice(0, i))) return true;
      depth = 0;
    }
  }
  return false;
}

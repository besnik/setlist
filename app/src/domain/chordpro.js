// ChordPro reader (product spec songs.md, "Song format (M4)", `chordpro` format):
// turns the text of a `chordpro` song into blocks for its sheet — lines of chord and
// text pieces, verses, the chorus and the bridge as sections with their marks (a `label`
// attribute is read, M202), chorus references, comments, tab blocks (`{start_of_tab}` and
// `{start_of_grid}`: lines kept as written, nothing read in them, M202) and empty lines. Hidden directives and `#` lines leave no block. Also
// changes the chords of the blocks (mapChordProChords), for the transposer and the
// chord notation.
// Pure logic, no browser APIs; knows nothing of HTML (the sheet escapes the text).

import { splitLines } from './songs.js';


// The comment directives: `{comment}` and its italic and boxed forms (T-174), all
// shown the same, as one muted line.
const COMMENTS = new Set(['comment', 'c', 'comment_italic', 'ci', 'comment_box', 'cb']);

/**
 * A chord and the text that follows it, up to the next chord. `chord` is '' for the
 * text before the first chord of a line. Both are kept as written.
 * @typedef {{ chord: string, text: string }} Piece
 */

/**
 * @typedef {{ type: 'line', pieces: Piece[] }} LineBlock a line of lyrics and chords
 * @typedef {{ type: 'empty' }} EmptyBlock an empty line (a gap between verses)
 * @typedef {{ type: 'comment', text: string }} CommentBlock `{comment: …}` (also `{ci}`, `{cb}`), e.g. 'Capo 2'
 * @typedef {{ type: 'chorus-ref', mark: string }} ChorusRefBlock `{chorus}`: "sing the chorus here"
 * @typedef {{ type: 'tab', lines: string[] }} TabBlock a tab or grid block (`{start_of_tab}`, `{start_of_grid}`): its lines as written
 * @typedef {LineBlock | EmptyBlock | CommentBlock | ChorusRefBlock | TabBlock} SectionLine
 */

/**
 * A verse, the chorus or a bridge. `mark` is shown in the margin: '1.', '2.' … for
 * verses, 'R:' for the chorus, or the value of the start directive (e.g. '3a', 'Ref.',
 * a `label="…"`); a bridge without a value has no mark ('').
 * @typedef {'verse' | 'chorus' | 'bridge'} SectionKind
 * @typedef {{ type: 'section', kind: SectionKind, mark: string, lines: SectionLine[] }} SectionBlock
 */

/** @typedef {SectionLine | SectionBlock} Block */

const CHORUS_MARK = 'R:';

// The start directives of a tab block and the end directive that closes each: a tab
// ends at its own end directive only. Maps, as above.
/** @type {Map<string, string>} */
const TAB_ENDS = new Map([
  ['start_of_tab', 'end_of_tab'], ['sot', 'end_of_tab'], ['start_of_grid', 'end_of_grid'], ['sog', 'end_of_grid'],
]);
const TAB_END_NAMES = new Map([['end_of_tab', 'end_of_tab'], ['eot', 'end_of_tab'], ['end_of_grid', 'end_of_grid'], ['eog', 'end_of_grid']]);

// The start and end directives of the sections, long and short names. Maps, not
// plain objects, so a directive named like an object property ({constructor})
// is not found in them and stays hidden.
/** @type {Map<string, SectionKind>} */
const SECTION_STARTS = new Map([
  ['start_of_verse', 'verse'], ['sov', 'verse'], ['start_of_chorus', 'chorus'], ['soc', 'chorus'], ['start_of_bridge', 'bridge'], ['sob', 'bridge'],
]);
/** @type {Map<string, SectionKind>} */
const SECTION_ENDS = new Map([
  ['end_of_verse', 'verse'], ['eov', 'verse'], ['end_of_chorus', 'chorus'], ['eoc', 'chorus'], ['end_of_bridge', 'bridge'], ['eob', 'bridge'],
]);

// A directive line, once trimmed: '{name}', '{name: value}' or (ChordPro 6) '{name
// attributes}'. Names are the ChordPro ones (letters, digits, '_', '-'); a braced line
// of another form stays a lyric line, so its text is still shown.
const DIRECTIVE = /^\{\s*([\w-]+)\s*(?::(.*)|\s(.*))?\}$/;
// One attribute, `name="value"`; a list of them (and spaces) is the attributes of a directive.
const ATTRIBUTE = /([\w-]+)="([^"]*)"/g;
const ATTRIBUTES = /^(?:\s*[\w-]+="[^"]*")+\s*$/;

/**
 * Reads the text of a `chordpro` song into blocks.
 *
 * Steps per line: inside a tab block the line is kept as written, up to the block's
 * own end directive (nothing in it is read); a `#` line is dropped; a directive starts or ends a section, adds
 * a comment or a chorus reference, or is dropped; any other line becomes a line of
 * pieces (or an empty line). Lines go into the open section, else to the top level.
 * Sections do not nest: a section ends at its end directive, at the start of the
 * next section, or with the song; a repeated start of the open kind and an end
 * without its start are ignored.
 * @param {string} text the song text, as written
 * @returns {Block[]}
 */
export function parseChordPro(text) {
  /** @type {Block[]} */
  const blocks = [];
  /** @type {SectionBlock | null} */
  let section = null;
  let verseNumber = 0;
  /** @param {SectionLine} block */
  const add = (block) => (section ? section.lines : blocks).push(block);

  /** @type {{ end: string, lines: string[] } | null} */
  let tab = null;

  for (const line of songLines(text)) {
    if (tab) {
      const closing = parseDirective(line);
      if (closing && TAB_END_NAMES.get(closing.name) === tab.end) tab = null;
      else tab.lines.push(line);
      continue;
    }
    if (line.startsWith('#')) continue;
    const directive = parseDirective(line);
    if (!directive) {
      add(parseLine(line));
      continue;
    }
    const { name, value, attributes } = directive;
    const startKind = SECTION_STARTS.get(name);
    if (startKind) {
      if (section?.kind === startKind) continue;
      // A value (or a label) replaces the mark; such a verse does not count for the
      // numbering. A bridge without a value has no mark.
      const own = attributes ? (attributes.get('label') ?? '') : unquote(value);
      const mark = own || (startKind === 'chorus' ? CHORUS_MARK : startKind === 'bridge' ? '' : `${++verseNumber}.`);
      section = { type: 'section', kind: startKind, mark, lines: [] };
      blocks.push(section);
    } else if (SECTION_ENDS.has(name)) {
      if (section?.kind === SECTION_ENDS.get(name)) section = null;
    } else if (TAB_ENDS.has(name)) {
      // A value (not a label) is a comment line above the block; the block belongs to
      // the open section, and does not start or end one.
      if (value) add({ type: 'comment', text: value });
      /** @type {TabBlock} */
      const block = { type: 'tab', lines: [] };
      add(block);
      tab = { end: TAB_ENDS.get(name), lines: block.lines };
    } else if (name === 'chorus') {
      add({ type: 'chorus-ref', mark: value || CHORUS_MARK });
    } else if (COMMENTS.has(name) && value) {
      add({ type: 'comment', text: value });
    }
    // Any other directive (title, key …) stays in the text but is not shown.
  }
  return blocks;
}

// The lines of the text. A line break at the very end closes the last line; it does
// not start an empty one.
/** @param {string} text */
function songLines(text) {
  const lines = splitLines(text);
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

/**
 * The directive on the line, or null when the line is not one. The name ignores
 * letter case (it is given in lower case); the value is trimmed, and an empty value
 * counts as none. A value that is only attributes (`label="Verse 1"`, after a colon or
 * not) is no value: `attributes` holds them by name, else it is null. Text after the
 * name without a colon that is not attributes makes the line no directive. The one
 * rule of what a directive line is, shared with the reader of the song header
 * (domain/song-header.js).
 * @param {string} line
 * @returns {{ name: string, value: string, attributes: Map<string, string> | null } | null}
 */
export function parseDirective(line) {
  const match = DIRECTIVE.exec(line.trim());
  if (!match) return null;
  const name = match[1].toLowerCase();
  const value = (match[2] ?? match[3] ?? '').trim();
  if (ATTRIBUTES.test(value)) {
    const attributes = new Map([...value.matchAll(ATTRIBUTE)].map(([, key, text]) => [key.toLowerCase(), text.trim()]));
    return { name, value: '', attributes };
  }
  if (match[2] === undefined && value !== '') return null;
  return { name, value, attributes: null };
}

/**
 * A value wholly in double quotes, without them; any other value as it is.
 * @param {string} value
 */
function unquote(value) {
  return /^"[^"]*"$/.test(value) ? value.slice(1, -1).trim() : value;
}

/**
 * Splits a line into pieces at its chords. A `[` without a closing `]` on the line
 * makes the rest of the line text, brackets included; an empty `[]` is dropped.
 * A line with no chord and only spaces is an empty line.
 * @param {string} line
 * @returns {LineBlock | EmptyBlock}
 */
function parseLine(line) {
  /** @type {Piece[]} */
  const pieces = [{ chord: '', text: '' }];
  let rest = line;
  while (rest !== '') {
    const firstOpen = rest.indexOf('[');
    const close = firstOpen === -1 ? -1 : rest.indexOf(']', firstOpen + 1);
    if (close === -1) {
      pieces[pieces.length - 1].text += rest;
      break;
    }
    // The `[` nearest to the `]`: in 'a[b[C]' the first `[` is never closed, so it is text.
    const open = rest.lastIndexOf('[', close);
    pieces[pieces.length - 1].text += rest.slice(0, open);
    const chord = rest.slice(open + 1, close);
    if (chord !== '') pieces.push({ chord, text: '' });
    rest = rest.slice(close + 1);
  }
  if (pieces[0].text === '' && pieces.length > 1) pieces.shift();
  if (pieces.every((piece) => piece.chord === '' && piece.text.trim() === '')) return { type: 'empty' };
  return { type: 'line', pieces };
}

/**
 * The blocks with the chord of every piece changed by `change` (e.g. moved by the
 * transposer, or converted to the chosen chord notation); text, comments and chorus
 * marks stay as written. Pieces without a chord stay as they are.
 * @param {Block[]} blocks
 * @param {(chord: string) => string} change
 * @returns {Block[]}
 */
export function mapChordProChords(blocks, change) {
  return blocks.map((block) => {
    if (block.type === 'section') return { ...block, lines: /** @type {SectionLine[]} */ (mapChordProChords(block.lines, change)) };
    if (block.type !== 'line') return block;
    return { ...block, pieces: block.pieces.map((piece) => (piece.chord === '' ? piece : { ...piece, chord: change(piece.chord) })) };
  });
}

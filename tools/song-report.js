// Song report (M202, T-161; product spec songs.md, "Songs from the wild"):
// `node tools/song-report.js <folder> [--json]` reads every song text of a folder
// (.cho, .chopro, .pro, .chordpro, .crd, .txt; subfolders too) with the app's own
// readers and prints a short summary of each — WITHOUT any lyrics: only counts,
// chord names, directive names and line numbers. The CEO runs it on real song files
// on their computer and can share the output. It writes nothing.
//
// The unit test of the corpus (tests/app/unit/songs-in-the-wild.test.js) uses the same
// `summarize`, so the report and the test always agree. This is the one tool that
// imports from app/ (the domain layer only; see ARCHITECTURE.md, "Layers of the app").

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { detectFormat, readSongHeader } from '../app/src/domain/song-header.js';
import { parseChordPro, parseDirective } from '../app/src/domain/chordpro.js';
import { isChord } from '../app/src/domain/chord-name.js';
import { isBarMark, isChordLine } from '../app/src/domain/chords.js';
import { splitLines } from '../app/src/domain/songs.js';
import { songChords } from '../app/src/domain/transpose.js';
import { unreadableReport } from '../app/src/domain/unreadable-chords.js';

export const SONG_EXTENSIONS = ['.cho', '.chopro', '.pro', '.chordpro', '.crd', '.txt'];

// A word that looks like a chord, also when the app's pattern does not know it.
const LOOKS_LIKE_CHORD = /^\(?[A-H][#b♯♭]?(?:[#b♯♭+°ø()\-/\d]|maj|min|mi|m|M|dim|aug|sus|add)*\)?$/;

// The notation the New song form starts with; the app never guesses another (songs.md).
const DEFAULT_NOTATION = 'german';

/**
 * What the app makes of a song text, without a word of its lyrics.
 * @param {string} text the song text as the app would get it
 * @returns {Record<string, unknown>}
 */
export function summarize(text) {
  const header = readSongHeader(text);
  const format = detectFormat(text) ?? 'plain';
  const notation = header.notation && header.notation !== 'unknown' ? header.notation : DEFAULT_NOTATION;
  const song = { key: header.key ?? '', text, format, notation };
  const lines = splitLines(text);
  const summary = {
    format,
    eol: eolOf(text),
    bom: text.startsWith('﻿'),
    lines: lines.length,
    empty: lines.filter((line) => line.trim() === '').length,
    header: { fields: Object.keys(header).sort(), key: header.key ?? '' },
    directives: directiveCounts(lines),
    lyricBraceLines: lyricBraceLines(lines, format),
    chords: [...new Set(songChords(song))].sort(),
    unreadable: {
      [DEFAULT_NOTATION]: unreadableReport({ ...song, notation: DEFAULT_NOTATION }).chords,
      international: unreadableReport({ ...song, notation: 'international' }).chords,
    },
  };
  return format === 'chordpro' ? { ...summary, ...chordProParts(text) } : { ...summary, ...plainParts(lines) };
}

/** @param {string} text */
function eolOf(text) {
  const crlf = (text.match(/\r\n/g) ?? []).length;
  const lf = (text.match(/\n/g) ?? []).length - crlf;
  const cr = (text.match(/\r(?!\n)/g) ?? []).length;
  const kinds = [crlf && 'CRLF', lf && 'LF', cr && 'CR'].filter(Boolean);
  return kinds.length === 0 ? 'none' : kinds.length === 1 ? String(kinds[0]) : 'mixed';
}

/** @param {string[]} lines */
function directiveCounts(lines) {
  /** @type {Record<string, number>} */
  const counts = {};
  for (const line of lines) {
    const directive = parseDirective(line);
    if (directive) counts[directive.name] = (counts[directive.name] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

// Lines that start with a brace but are shown as lyrics: every directive line of a
// `plain` song, a braced line of another form in a `chordpro` one (line numbers).
/**
 * @param {string[]} lines
 * @param {string} format
 */
function lyricBraceLines(lines, format) {
  const numbers = [];
  lines.forEach((line, index) => {
    if (!line.trim().startsWith('{')) return;
    if (format === 'plain' || !parseDirective(line)) numbers.push(index + 1);
  });
  return numbers;
}

/** @param {string} text */
function chordProParts(text) {
  const blocks = parseChordPro(text);
  /** @type {Record<string, number>} */
  const sections = {};
  const counts = { chordLines: 0, comments: 0, chorusRefs: 0, customMarks: 0, marksWithEquals: 0 };
  const walk = (list) => {
    for (const block of list) {
      if (block.type === 'section') {
        sections[block.kind] = (sections[block.kind] ?? 0) + 1;
        if (!/^(?:\d+\.|R:)$/.test(block.mark)) counts.customMarks++;
        if (block.mark.includes('=')) counts.marksWithEquals++; // label="…" of ChordPro 6, not a mark
        walk(block.lines);
      } else if (block.type === 'line' && block.pieces.some((piece) => piece.chord !== '')) counts.chordLines++;
      else if (block.type === 'comment') counts.comments++;
      else if (block.type === 'chorus-ref') counts.chorusRefs++;
    }
  };
  walk(blocks);
  return { sections, ...counts };
}

// A `plain` song: the chord lines, and the lines that look like a chord line but are
// not one (half of the words or more look like chords or bar marks, also ones the
// pattern does not know, such as `CM7`): the suspects of a chord line that the reader
// took for lyrics (line numbers).
/** @param {string[]} lines */
function plainParts(lines) {
  const nearChordLines = [];
  let chordLines = 0;
  lines.forEach((line, index) => {
    if (isChordLine(line)) {
      chordLines++;
      return;
    }
    const words = line.trim().split(/[\s ]+/).filter(Boolean);
    const known = words.filter((word) => isChord(word) || isBarMark(word) || LOOKS_LIKE_CHORD.test(word)).length;
    if (words.length > 0 && known > 0 && known / words.length >= 0.5) nearChordLines.push(index + 1);
  });
  return { chordLines, nearChordLines };
}

/**
 * Reads a file as the app's text: UTF-8 (the byte order mark kept as a character),
 * else Windows-1250, the usual code page of Czech and Slovak files.
 * @param {Buffer} bytes
 */
export function decode(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error; // invalid UTF-8
    return new TextDecoder('windows-1250').decode(bytes);
  }
}

/**
 * The summaries of all song files under a folder, by path relative to it ('/' as separator), sorted.
 * @param {string} folder
 * @returns {Record<string, Record<string, unknown>>}
 */
export function summarizeFolder(folder) {
  const root = resolve(folder);
  /** @type {Record<string, Record<string, unknown>>} */
  const result = {};
  for (const path of songFiles(root)) {
    const name = relative(root, path).split(/[\\/]/).join('/');
    result[name] = summarize(decode(readFileSync(path)));
  }
  return result;
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
function songFiles(dir) {
  return readdirSync(dir).sort().flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return songFiles(path);
    return SONG_EXTENSIONS.some((extension) => name.toLowerCase().endsWith(extension)) ? [path] : [];
  });
}

/** @param {Record<string, unknown>} summary */
function printSummary(summary) {
  const { format, eol, bom, lines, empty, header, directives, chords, unreadable, ...rest } = summary;
  console.log(`  ${format} · ${eol}${bom ? ' · BOM' : ''} · ${lines} lines (${empty} empty)`);
  console.log(`  header: ${JSON.stringify(header)}`);
  console.log(`  directives: ${JSON.stringify(directives)}`);
  for (const [key, value] of Object.entries(rest)) console.log(`  ${key}: ${JSON.stringify(value)}`);
  console.log(`  chords: ${JSON.stringify(chords)}`);
  console.log(`  unreadable: ${JSON.stringify(unreadable)}`);
}

/** @param {string[]} args */
function main(args) {
  const json = args.includes('--json');
  const [folder] = args.filter((arg) => !arg.startsWith('--'));
  if (!folder) {
    console.error('Usage: node tools/song-report.js <folder> [--json]');
    process.exitCode = 1;
    return;
  }
  const summaries = summarizeFolder(folder);
  if (json) {
    console.log(JSON.stringify(summaries, null, 2));
    return;
  }
  for (const [name, summary] of Object.entries(summaries)) {
    console.log(name);
    printSummary(summary);
  }
  console.log(`\n${Object.keys(summaries).length} files`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));

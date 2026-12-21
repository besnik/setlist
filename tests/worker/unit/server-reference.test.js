// The server reference stays true (docs/product/live-room-server.md; T-229): every error
// code, limit and its value, WebSocket message type and table column of the server's code
// is named in the reference. It reads the modules of the Durable Objects as text, as
// they import the runtime's `cloudflare:` modules, which Node cannot load.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ERRORS, LIMITS } from '../../../worker/src/limits.js';

const read = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const reference = read('docs/product/live-room-server.md');
const lobby = read('worker/src/lobby.js');
const room = read('worker/src/room.js');

/** Whether the reference names a word in code marks, e.g. `room-full`. */
const named = (word) => reference.includes(`\`${word}\``);

/**
 * The columns of every `CREATE TABLE` of a module: one column per line, `name TYPE`.
 * @param {string} source
 * @returns {Map<string, string[]>} table → its columns
 */
function tablesOf(source) {
  const tables = new Map();
  for (const [, table, body] of source.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n\s*\)`/g)) {
    tables.set(table, [...body.matchAll(/^\s*(\w+) (?:TEXT|INTEGER|BLOB)\b/gm)].map(([, column]) => column));
  }
  return tables;
}

/**
 * The rows of the reference's table under a heading.
 * @param {string} heading the heading's text, without the hashes
 * @returns {string}
 */
function section(heading) {
  const start = reference.indexOf(`### ${heading}\n`);
  assert.ok(start >= 0, `the reference has a section "${heading}"`);
  const end = reference.indexOf('\n#', start + 1);
  return reference.slice(start, end < 0 ? undefined : end);
}

test('every error code is in the reference', () => {
  for (const code of Object.keys(ERRORS)) assert.ok(named(code), code);
});

test('every limit is in the reference with its value', () => {
  for (const [name, value] of Object.entries(LIMITS)) {
    assert.match(reference, new RegExp(`^\\| \`${name}\` \\| ${value} \\|`, 'm'), name);
  }
});

test('every message type a room reads or sends is in the reference', () => {
  const read = [...room.matchAll(/message\?\.type === '([\w-]+)'/g)].map(([, type]) => type);
  const sent = [...room.matchAll(/type: '([\w-]+)'/g)].map(([, type]) => type);
  assert.ok(read.length > 5 && sent.length > 5, 'the patterns still find the messages');
  for (const type of new Set([...read, ...sent])) assert.ok(named(type), type);
});

test('every column of the Lobby and of a room is in its table of the reference', () => {
  const statColumns = [.../const STAT_COLUMNS = Object\.freeze\(\[([^\]]*)\]/.exec(lobby)[1].matchAll(/'(\w+)'/g)].map(([, column]) => column);
  const tables = [
    ['Lobby', tablesOf(lobby)],
    ['Room', tablesOf(room)],
  ];
  assert.deepEqual([...tables[0][1].keys()], ['keys', 'rooms', 'daily_stats']);
  assert.deepEqual([...tables[1][1].keys()], ['room', 'members']);
  tables[0][1].get('daily_stats').push(...statColumns);
  for (const [object, ofObject] of tables) {
    for (const [table, columns] of ofObject) {
      const rows = section(`${object} — table \`${table}\``);
      for (const column of columns) assert.match(rows, new RegExp(`^\\| \`${column}\` \\|`, 'm'), `${object}.${table}.${column}`);
    }
  }
});

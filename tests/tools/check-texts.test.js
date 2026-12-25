// Unit tests of rule 19 of the project check (tools/check-texts.js; product spec
// languages.md, "Checks"): texts for the user only in the dictionaries, keys written out,
// known, used and written once.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textProblems, userTexts } from '../../tools/check-texts.js';

const textsOf = (source) => userTexts(source).map(({ text }) => text);

test('letters in an html template are found: between tags and in the named attributes', () => {
  assert.deepEqual(textsOf('html`<p class="card">No songs yet</p>`'), ['No songs yet']);
  assert.deepEqual(textsOf('html`<p>${count}<b>of</b></p>`'), ['of']);
  assert.deepEqual(textsOf('html`<button aria-label="Add" title="${name}"><svg><path d="M4 5"/></svg></button>`'), ['Add']);
  assert.deepEqual(textsOf('html`<p>${done && html`<b>Done</b>`}</p>`'), ['Done']);
  assert.deepEqual(textsOf('html`<h1 class="a">${title}</h1> · ? &amp; ›<!-- a note -->`'), []);
});

test('a string that reads as a sentence or a label is found', () => {
  assert.deepEqual(textsOf(`const a = 'Cancel'; const b = "no songs"; const c = \`\${n} songs\`;`), ['Cancel', 'no songs', '… songs']);
  // A plural made in the code, also of single words.
  assert.deepEqual(textsOf(`x(count === 1 ? 'song' : 'songs')`), ['song']);
  assert.deepEqual(userTexts(`a();\nb('Too long');`), [{ line: 2, text: 'Too long' }]);
});

test('names, code, log lines, errors and comparisons are no texts', () => {
  const sources = [
    `x('Setlist', 'ChordPro', 'cancel', 'song-row', 'Bb', 'ArrowLeft', 'NotFoundError')`,
    `x('dialog dialog--stacked', '.song-header h1', '(pointer: coarse)')`,
    `log.warn('Could not load', error); throw new Error(\`No song \${id}\`);`,
    `if (key === 'Delete') x(); switch (key) { case 'Delete': }`,
    `// A comment with words\n/* Another One */`,
  ];
  assert.deepEqual(sources.flatMap(textsOf), []);
  // A name inside a sentence does not hide the sentence.
  assert.deepEqual(textsOf(`x('About Setlist')`), ['About Setlist']);
  // Only the message itself is left out, not a text in a function given to the call.
  assert.deepEqual(textsOf(`log[known ? 'warn' : 'error'](\`Sync failed: \${reason}\`, error)`), []);
  assert.deepEqual(textsOf(`log.info(() => { show('Saved'); })`), ['Saved']);
});

const EN = 'app/src/ui/texts/en.js';
const VIEW = 'app/src/ui/views/x-view.js';
const DOMAIN = 'app/src/domain/x.js';
const IMPORT = `import { t, tParts } from '../texts.js';\n`;
const english = (...keys) => `export default {\n${keys.map((key) => `  '${key}': 'Text: {one}',`).join('\n')}\n};`;

test('a text outside the dictionaries fails, except in a file still to move', () => {
  const sources = { [EN]: english(), [VIEW]: `x('Cancel')`, [DOMAIN]: `x('Too long')`, 'app/src/data/x.js': `x('Sample song')` };
  assert.deepEqual(textProblems(sources, []).map((problem) => problem.split(' ')[0]), [`${VIEW}:1:`, `${DOMAIN}:1:`]);
  assert.deepEqual(textProblems(sources, [VIEW, DOMAIN]), []);
});

// The list of files to move only gets shorter: a moved or removed file must leave it.
test('a file with nothing left to move, or gone, must leave the list', () => {
  const problems = textProblems({ [EN]: english(), [VIEW]: `x('cancel')` }, [VIEW, DOMAIN]);
  assert.match(problems[0], /TO_MOVE names app\/src\/domain\/x\.js, which does not exist/);
  assert.match(problems[1], /x-view\.js has no text left to move/);
});

test('an unknown key, an unused one and one written twice fail', () => {
  const used = `${IMPORT}x(t('a.one'), tParts(\n  'a.two', { one }));`;
  assert.deepEqual(textProblems({ [EN]: english('a.one', 'a.two'), [VIEW]: used }, []), []);
  const [twice, unknown, unused] = textProblems({ [EN]: english('a.one', 'a.one', 'a.old'), [VIEW]: used }, []);
  assert.match(twice, /has the key 'a\.one' twice/);
  assert.match(unknown, /x-view\.js:2: asks for the text 'a\.two'/);
  assert.match(unused, /the key 'a\.old' is used nowhere/);
});

test('a key put together or chosen inside the call fails', () => {
  for (const call of [`t(key)`, `t('a.' + name)`, `t(\`a.\${name}\`)`, `t(done ? 'a.one' : 'a.two')`]) {
    assert.match(textProblems({ [EN]: english(), [VIEW]: IMPORT + call }, [VIEW]).join('\n'), /without a key written out/, call);
  }
  // Another function called t, in a file that does not ask for texts, is none of this rule's business.
  assert.deepEqual(textProblems({ [EN]: english(), [VIEW]: `t(key)` }, []), []);
});

test('a key asked for without the import fails', () => {
  for (const [imports, call] of [['', 't'], [`import { tParts } from '../texts.js';\n`, 't'], [`import { t } from '../texts.js';\n`, 'tParts']]) {
    const problems = textProblems({ [EN]: english('songs.one'), [VIEW]: `${imports}show(${call}('songs.one', { one }))` }, []);
    assert.equal(problems.length, 1, imports + call);
    assert.match(problems[0], new RegExp(`'songs\\.one' without importing ${call}\\.`));
  }
});

// The texts move in T-256 to T-262: what is no text must not keep a file on TO_MOVE,
// and must not end up in a dictionary.
test('drawings, ChordPro directives and marks in a template are no texts', () => {
  assert.deepEqual(textsOf(`const ICONS = { import: 'M12 3v12m0 0l-4-4M4 17v3h16v-3' };`), []);
  assert.deepEqual(textsOf('html`<p><code>{sov}</code> <code>{eov}</code></p><input placeholder="XXXX-XXXX-XXXX"><span>A−</span><b>H</b>`'), []);
});

// ChordPro sheet (product spec songs.md, "Song format (M004)", `chordpro` format, and
// the UX "Song sheet by format and source line (M004)"): the markup of the component —
// words of pieces, section marks and the margin, comments, chorus references,
// escaping, and the choice of the sheet by format in the Song view.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chordproSheet, splitWords } from '../../../app/src/ui/components/chordpro-sheet.js';
import { songView } from '../../../app/src/ui/views/song-view.js';

const sheet = (text) => String(chordproSheet(text, 16));
const marks = (markup) => [...markup.matchAll(/<span class="chordpro-mark__text">([^<]*)<\/span>/g)].map((match) => match[1]);

// Rule (`chordpro`): a chord inside a word stays above its syllable; spaces split words.
test('pieces are grouped into words at spaces', () => {
  assert.deepEqual(splitWords([{ chord: 'G', text: 'Ama' }, { chord: 'C', text: 'zing grace ' }]), [
    [{ chord: 'G', text: 'Ama' }, { chord: 'C', text: 'zing' }],
    [{ chord: '', text: 'grace' }],
  ]);
  // A chord over a space is a word of its own; spaces at the start are dropped.
  assert.deepEqual(splitWords([{ chord: '', text: '  la ' }, { chord: 'D', text: ' da' }]), [
    [{ chord: '', text: 'la' }],
    [{ chord: 'D', text: '' }],
    [{ chord: '', text: 'da' }],
  ]);
  assert.match(
    sheet('Ama[C]zing grace'),
    /<div class="chordpro-line"><span class="chordpro-word"><span class="chordpro-piece"><span class="chordpro-text">Ama<\/span><\/span><span class="chordpro-piece"><span class="chordpro-chord">C<\/span><span class="chordpro-text">zing<\/span><\/span><\/span> <span class="chordpro-word">/,
  );
});

// Rule (`chordpro`): a line with chords only shows them in one row, without a lyric row.
test('a line of chords only has no lyric row', () => {
  const markup = sheet('[G] [C] [D]');
  assert.equal(markup.match(/class="chordpro-chord"/g).length, 3);
  assert.doesNotMatch(markup, /chordpro-text/);
});

// Rule (M202): a bridge without a value has no mark, only the margin; the song has the margin even when no mark shows.
test('a bridge without a value shows no mark but keeps the margin', () => {
  const markup = sheet('{sob}\n[G]bridge\n{eob}');
  assert.deepEqual(marks(markup), []);
  assert.match(markup, /chordpro-sheet--marked" style="--sheet-size: 16px; --mark-chars: 2"/);
  assert.match(markup, /chordpro-section--bridge/);
  assert.deepEqual(marks(sheet('{sob: B}\nx\n{eob}\n{start_of_verse: label="Verse 1"}\ny')), ['B', 'Verse 1']);
});

// Rules (`chordpro`, UX): the chorus mark is 'R:', verses are numbered, a value
// replaces the mark; the margin is as wide as the longest mark, at least 2.
test('sections show their marks and set the margin', () => {
  const markup = sheet('{sov}\n[G]one\n{eov}\n{soc}\n[C]chorus\n{eoc}\n{sov}\ntwo\n{eov}\n{chorus}');
  assert.deepEqual(marks(markup), ['1.', 'R:', '2.', 'R:']);
  assert.match(markup, /class="song-sheet chordpro-sheet chordpro-sheet--marked" style="--sheet-size: 16px; --mark-chars: 2"/);
  assert.match(markup, /<div class="chordpro-section chordpro-section--chorus"><div class="chordpro-line"><span class="chordpro-mark"><span class="chordpro-mark__text">R:<\/span><\/span><span class="chordpro-word">/);
  // {chorus} shows the mark only, not the chorus text again.
  assert.equal(markup.match(/chorus</g).length, 1);
  assert.match(sheet('{soc: Ref.}\nla\n{eoc}'), /--mark-chars: 4"/);
  assert.match(sheet('{sov: 3a}\nla'), /--mark-chars: 2"/);
});

// Rule (`chordpro`): a song without sections has no margin.
test('a song without sections has no margin', () => {
  const markup = sheet('[G]la la\n{c: Capo 2}');
  assert.doesNotMatch(markup, /chordpro-sheet--marked|--mark-chars|chordpro-mark/);
  assert.match(markup, /<div class="chordpro-comment">Capo 2<\/div>/);
});

// Rule (`chordpro`): an empty line keeps its height; a section starting with an empty line keeps its mark.
test('empty lines are kept, also with a mark', () => {
  // The empty line ends the block before it (songs.md, Columns, T-093).
  assert.match(sheet('a\n\nb'), /<\/div><div class="chordpro-empty"><\/div><\/div><div class="sheet-block"><div class="chordpro-line">/);
  assert.match(sheet('{sov}\n\nla'), /<div class="chordpro-empty"><span class="chordpro-mark"><span class="chordpro-mark__text">1\.<\/span><\/span><\/div>/);
});

// Safe rendering (ADR P-0004): chords, lyrics, comments and marks are escaped.
test('song text is escaped', () => {
  const markup = sheet('{sov: <b>}\n[<i>]<img src=x onerror=alert(1)>\n{c: <script>}');
  assert.doesNotMatch(markup, /<(b|i|img|script)[ >]/);
  assert.match(markup, /&lt;b&gt;/);
  assert.match(markup, /<span class="chordpro-chord">&lt;i&gt;<\/span>/);
  assert.match(markup, /&lt;script&gt;/);
});

// Rule (Song format): the Song view shows a `chordpro` song with the ChordPro sheet,
// any other format (also an unknown one) with the plain sheet.
test('the Song view chooses the sheet by format', () => {
  const song = { id: 'x', title: 'x', artist: '', key: '', text: '[G]la', notation: 'german' };
  assert.match(String(songView({ ...song, format: 'chordpro' }, 16)), /chordpro-sheet/);
  assert.doesNotMatch(String(songView({ ...song, format: 'plain' }, 16)), /chordpro-sheet/);
  assert.doesNotMatch(String(songView({ ...song, format: 'tabs' }, 16)), /chordpro-sheet/);
});

// Rule (Columns on a wide screen, T-093): each section is a block of its own, also
// without empty lines between; other lines form blocks between empty lines.
test('sections and groups of lines are blocks', () => {
  const markup = sheet('{c: Capo 2}\n{sov}\na\n{eov}\n{soc}\nb\n{eoc}\n\nc\nd');
  const blocks = markup.split('<div class="sheet-block">').slice(1);
  assert.equal(blocks.length, 4);
  assert.match(blocks[0], /chordpro-comment/);
  assert.match(blocks[1], /chordpro-section--verse/);
  assert.match(blocks[2], /chordpro-section--chorus[\s\S]*chordpro-empty/);
  assert.match(blocks[3], /c<\/span>[\s\S]*d<\/span>/);
});

// Rule (M202): a tab block is shown as written in the monospaced font, without a chord row, escaped.
test('a tab block is one preformatted element with its lines as written', () => {
  const markup = sheet('{sot: Intro}\ne|-0-|\n\n[G] <b>\n{eot}');
  assert.match(markup, /<div class="chordpro-comment">Intro<\/div><div class="chordpro-tab">e\|-0-\|\n\n\[G\] &lt;b&gt;<\/div>/);
  assert.doesNotMatch(markup, /chordpro-chord|chordpro-word/);
  assert.doesNotMatch(sheet('{sot}\n{eot}'), /chordpro-tab/);
});

// Rule (M202): a tab block is kept whole in columns, also with an empty line inside it.
test('a tab block with an empty line is one sheet block', () => {
  assert.equal(sheet('a\n{sot}\nx\n\ny\n{eot}\n').match(/class="sheet-block"/g).length, 1);
});

// Rule (M202): a section that starts with a tab block shows its mark on a line of its own.
test('a section starting with a tab block has its mark on its own line', () => {
  assert.deepEqual(marks(sheet('{sov}\n{sot}\nx\n{eot}\n{eov}')), ['1.']);
  assert.match(sheet('{sov}\n{sot}\nx\n{eot}\n{eov}'), /<div class="chordpro-empty"><span class="chordpro-mark">.*<\/span><\/div><div class="chordpro-tab">x<\/div>/);
});

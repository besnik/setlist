// Song view (product spec songs.md, "Song view (M003)", Content): the pure view of
// one song — fallbacks, escaping, the text as written, chord lines, the close button and
// the font size buttons.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addToSetlistQuestion, songView } from '../../../app/src/ui/views/song-view.js';
import { songList } from '../../../app/src/ui/views/songs-view.js';

const song = { id: 'my song/1', title: '<i>Tom & Jerry</i>', artist: '', key: '', text: '  C\nla <la>' };

// Rule (Content): "Unknown artist" when empty, no key chip without a key; song data is escaped.
test('the Song view shows fallbacks and escapes song data', () => {
  const markup = String(songView(song, 16));
  assert.match(markup, /Unknown artist/);
  assert.doesNotMatch(markup, /key-chip/);
  assert.match(markup, /&lt;i&gt;Tom &amp; Jerry&lt;\/i&gt;/);
  // Spaces and lines kept; the chord line in its own span, the lyric line plain.
  assert.match(markup, /<div class="song-sheet" style="--sheet-size: 16px"><div class="sheet-block"><span class="chord-line">  C<\/span>\nla &lt;la&gt;<\/div><\/div>/);
  assert.match(markup, /aria-label="Close"[^>]*data-action="close-stage"/);
  assert.match(String(songView({ ...song, key: 'Am' }, 16)), /<span class="key-chip">Am<\/span>/);
});

// Rule (Print a song): "· Key: " stands between the artist and the key on paper only; a
// song without a key prints only the artist. styles/print.css shows the attribute.
test('the artist carries the label of the key for the print, empty without a key', () => {
  assert.match(String(songView({ ...song, key: 'Am' }, 16)), /class="song-header__artist" data-key-label="Key:">/);
  assert.match(String(songView(song, 16)), /class="song-header__artist" data-key-label="">/);
});

// Rule (Manage songs (M005), Edit): the Edit button next to the close button opens the
// song's edit form, with the id encoded.
test('the Edit button links to the edit form', () => {
  assert.match(String(songView(song, 16)),
    /data-action="close-stage"[^>]*>.*?<\/button>\s*<a class="stage-button stage-button--plain" href="#\/song\/my%20song%2F1\/edit" aria-label="Edit song" title="Edit song"><svg/s);
});

// Rule (Open and close): every row links to the song's own address, with the id encoded.
test('a song row links to its Song view', () => {
  assert.match(String(songList([song], [song])), /<a class="song-row" href="#\/song\/my%20song%2F1">/);
});

// Rule (Chord lines): only chord lines are marked; empty lines keep their place.
// Rule (Columns, T-093): the lines between empty lines form a block; the empty line
// ends the block before it (one more line break keeps its height).
test('the sheet marks chord lines only and keeps empty lines', () => {
  const markup = String(songView({ ...song, text: 'Am I wrong\n\nG  (D)\n| x2 |' }, 16));
  assert.match(markup, /<div class="song-sheet" style="--sheet-size: 16px"><div class="sheet-block">Am I wrong\n\n<\/div><div class="sheet-block"><span class="chord-line">G  \(D\)<\/span>\n\| x2 \|<\/div><\/div>/);
});

// Rules (Font size): the sheet has the chosen size; A− is disabled at 12 px, A+ at 32 px.
test('the font size buttons are disabled at the limits', () => {
  const buttons = (size) => {
    const markup = String(songView(song, size));
    return {
      sheet: /class="song-sheet" style="([^"]*)"/.exec(markup)[1],
      smaller: /<button[^>]*aria-label="Smaller text"[^>]*>/.exec(markup)[0].includes(' disabled'),
      larger: /<button[^>]*aria-label="Larger text"[^>]*>/.exec(markup)[0].includes(' disabled'),
    };
  };
  assert.deepEqual(buttons(16), { sheet: '--sheet-size: 16px', smaller: false, larger: false });
  assert.deepEqual(buttons(12), { sheet: '--sheet-size: 12px', smaller: true, larger: false });
  assert.deepEqual(buttons(32), { sheet: '--sheet-size: 32px', smaller: false, larger: true });
  assert.match(String(songView(song, 16)), />A\u2212<\/button>/);
});

// Rules (Source line): "Source: <source>" as plain text, never a link; spaces around
// it ignored; none for a missing, empty or blank source.
test('the source line is plain text at the end, only for a non-empty source', () => {
  const line = (source) => /<p class="song-source">([^]*?)<\/p>/.exec(String(songView({ ...song, source }, 16)))?.[1];
  assert.equal(line('akordy.sk'), 'Source: akordy.sk');
  assert.equal(line('  akordy.sk \n'), 'Source: akordy.sk');
  assert.equal(line('<a href="https://x.sk">x</a>'), 'Source: &lt;a href=&quot;https://x.sk&quot;&gt;x&lt;/a&gt;');
  assert.equal(line('https://akordy.sk'), 'Source: https://akordy.sk');
  assert.equal(line(''), undefined);
  assert.equal(line('   '), undefined);
  assert.equal(line(undefined), undefined);
  assert.match(String(songView({ ...song, source: 'akordy.sk' }, 16)), /<\/div>\s*<p class="song-source">/);
});

// Rule (Add to setlist from a song; T-151): the button at the end of the artist row of
// the song header, after the key, before the song text; a small outline pill "+ Setlist"
// named Add to setlist.
test('the Add to setlist button is in the song header, before the song text', () => {
  const markup = String(songView({ ...song, source: 'akordy.sk' }, 16));
  assert.match(markup, /<div class="song-header__meta">[^]*?<button class="song-header__action" type="button" data-action="add-to-setlist" aria-label="Add to setlist"[^>]*><svg[^]*?<\/svg>Setlist<\/button>\s*<\/div>\s*<\/header>/);
  assert.ok(markup.indexOf('add-to-setlist') < markup.indexOf('song-sheet'));
});

// Rules (Add to setlist from a song; Security): a row per setlist with the name and
// count, checked when it has the song; a full setlist without the song cannot be
// checked; names are escaped; Cancel first, then Done.
test('the Add to setlist question shows a checkbox row per setlist', () => {
  const setlist = (id, name, songIds) => ({ id, name, songIds, createdAt: '', updatedAt: '' });
  const markup = String(addToSetlistQuestion([
    { setlist: setlist('a', '<b>Gig</b>', ['x']), songCount: 1, member: true },
    { setlist: setlist('b', 'Full', []), songCount: 500, member: false },
    { setlist: setlist('c', 'Full with it', []), songCount: 500, member: true },
  ]));
  assert.match(markup, /<h2 class="dialog__title"[^>]*>Add to setlist<\/h2>/);
  assert.match(markup, /data-item="a" checked >[\s\S]*?&lt;b&gt;Gig&lt;\/b&gt;[\s\S]*?1 song</);
  assert.match(markup, /data-item="b"  disabled>[\s\S]*?500 songs · full</);
  assert.match(markup, /data-item="c" checked >[\s\S]*?500 songs</);
  assert.doesNotMatch(markup, /Full with it<\/div>\s*<div class="checkbox-row__count">500 songs · full/);
  assert.match(markup, />Cancel<\/button>[\s\S]*>Done<\/button>/);
});

// Rule (Add to setlist from a song): with no setlists, the hint and one button, Close.
test('the Add to setlist question with no setlists has only Close', () => {
  const markup = String(addToSetlistQuestion([]));
  assert.match(markup, /No setlists yet. Create one on the Setlists screen./);
  assert.match(markup, /value="close"[^>]*>Close<\/button>/);
  assert.doesNotMatch(markup, /type="checkbox"|>Done</);
});

// Rules (import-export.md, The More menu; T-151): the More button last in the stage top
// bar, after A− and A+; its menu holds Export song, Print song (M101) and Full screen (T-157).
test('the More button is last in the stage top bar and its menu exports and prints the song', () => {
  const markup = String(songView(song, 16));
  assert.match(markup, /aria-label="Larger text"[^>]*>A\+<\/button>\s*<\/div>\s*<button class="more-button"[^]*?<\/button>\s*<\/div>\s*<\/div>/);
  assert.ok(markup.indexOf('more-button') < markup.indexOf('song-header'));
  assert.equal(markup.match(/class="more-button"/g).length, 1);
  assert.deepEqual([...markup.matchAll(/role="menuitem" value="([^"]*)"/g)].map((m) => m[1]), ['export-song', 'print-song', 'full-screen']);
});

// Rules (Columns on a wide screen, T-093): the Columns toggle and its separator come
// first on the right, hidden until ui/stage.js finds that two columns fit; the toggle
// shows the stored choice.
test('the stage bar has the Columns toggle, hidden at first, with the choice', () => {
  const one = String(songView(song, 16));
  assert.match(one, /<div class="stage-bar__end">\s*<div class="stage-bar__columns" hidden>\s*<button class="stage-button"[^>]*aria-label="Columns"[^>]*data-action="toggle-columns" aria-pressed="false"[^>]*><svg[\s\S]*?<\/button>\s*<span class="stage-bar__separator"><\/span>\s*<\/div>\s*<div class="stage-bar__size" role="group" aria-label="Text size">\s*<button[^>]*aria-label="Smaller text"/);
  assert.match(String(songView(song, 16, 'columns')), /data-action="toggle-columns" aria-pressed="true"/);
});

// Rules (Full screen; T-157): the stage top bar has no Full screen toggle (it is in the
// More menu); the view has the shared corner toggle, shown as on, outside the song part.
test('the Song view has the corner Full screen toggle and none in the bar', () => {
  const markup = String(songView({ ...song, key: 'Am' }, 16));
  const bar = markup.slice(markup.indexOf('class="stage-bar"'), markup.indexOf('id="song-part"'));
  assert.doesNotMatch(bar, /toggle-full-screen/);
  assert.match(markup, /<div class="full-screen-corner">\s*<button[^>]*data-action="toggle-full-screen" aria-pressed="true"/);
  assert.equal(markup.match(/toggle-full-screen/g).length, 1);
});

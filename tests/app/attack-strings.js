// Known attack strings for every field of a song (product spec songs.md, "Manage songs
// (M005)", Security), shared by the attack strings sweep (e2e/attack-strings.spec.js) and
// the unit test of validateSong (unit/song-fields.test.js). Each payload would show a
// browser dialog or add an element if it ever reached the page as HTML; each value fits
// its field's maximum length, so a save keeps it exactly as written.

/** The one-line fields and the private note: markup, a broken-out attribute, a `javascript:` address. */
export const ATTACK_FIELDS = Object.freeze({
  title: '<script>alert(1)</script><img src=x onerror=alert(2)>',
  artist: `"><svg onload=alert(3)>'><iframe src=javascript:alert(4)>`,
  key: '"><b>Am</b>',
  source: 'javascript:alert(5)<a href="javascript:alert(6)">x</a>',
  privateNote: '</textarea><script>alert(15)</script>\n</p><img src=x onerror=alert(16)>',
});

/**
 * The song text in each format. `chordpro` also puts markup into chords, a section
 * mark, a comment and a chorus reference; both keep escaped entities and template
 * syntax, which must show as typed too.
 */
export const ATTACK_TEXTS = Object.freeze({
  plain: [
    'Am <b>C</b> <img src=x onerror=alert(7)>',
    '</textarea><script>alert(8)</script>',
    "&lt;i&gt;stays&lt;/i&gt; ${alert(9)} {{constructor.constructor('alert(10)')()}}",
  ].join('\n'),
  chordpro: [
    '{start_of_verse: <img src=x onerror=alert(11)>}',
    '[<b>Am</b>]La [C"><svg onload=alert(12)>]la',
    '{c: </textarea><script>alert(13)</script>}',
    '{end_of_verse}',
    '{soc}',
    '<style>*{display:none}</style>&lt;i&gt;x&lt;/i&gt;',
    '{eoc}',
    '{chorus: <i>R</i>}',
  ].join('\n'),
});

/** An id that only a damaged or imported record could carry: the form never makes one. */
export const ATTACK_ID = '"><img src=x onerror=alert(14)>';

/** Elements and attributes that any of the payloads above would create. */
export const ATTACK_ELEMENTS = 'body script, body img, body svg[onload], body iframe, body style, body b, body i, '
  + 'body a[href^="javascript"], body [onerror], body [onload]';

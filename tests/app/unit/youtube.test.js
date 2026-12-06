// YouTube links of songs (product spec songs.md, "Video link"; ADR P-0011): the video
// id read from a link, and the two addresses built from it (domain/youtube.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { youtubeEmbedUrl, youtubeVideoId, youtubeWatchUrl } from '../../../app/src/domain/youtube.js';

const ID = 'dQw4w9WgXcQ';
const ID2 = 'a-b_C1d2E3f';

// Rule (Video link): the accepted hosts and paths, with any other parameters, a query
// or a fragment after the path, one `/` at the end of a path form, any letter case of
// the scheme and the host, and no scheme.
test('every accepted form of a link gives the video id', () => {
  const accepted = [
    // /watch on the four hosts, v anywhere in the query
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=${ID}&t=42s`,
    `https://www.youtube.com/watch?list=PL123&v=${ID}&si=abc`,
    `https://www.youtube.com/watch?feature=share&v=${ID}#t=10`,
    `https://www.youtube.com/watch?v=${ID}&v=${ID2}`,
    // path forms
    `https://www.youtube.com/shorts/${ID}`,
    `https://youtube.com/live/${ID}`,
    `https://m.youtube.com/embed/${ID}`,
    `https://www.youtube.com/shorts/${ID}/`,
    `https://www.youtube.com/shorts/${ID}?si=abc`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}/`,
    `https://youtu.be/${ID}?si=abc&t=42`,
    `https://youtu.be/${ID}#x`,
    `https://youtube-nocookie.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}?rel=0`,
    // scheme and host letter case, http, no scheme
    `http://youtu.be/${ID}`,
    `HTTPS://WWW.YouTube.COM/watch?v=${ID}`,
    `Https://YOUTU.BE/${ID}`,
    `youtu.be/${ID}`,
    `www.youtube.com/watch?v=${ID}`,
    `m.youtube.com/shorts/${ID}`,
  ];
  for (const link of accepted) assert.equal(youtubeVideoId(link), ID, link);
  assert.equal(youtubeVideoId(`https://youtu.be/${ID2}`), ID2);
});

// Rule (Video link): anything else is not a link the app can read.
test('every rejected example gives no video id', () => {
  const rejected = [
    // other hosts, look-alikes
    `https://vimeo.com/${ID}`,
    `https://youtube.com.example.org/watch?v=${ID}`,
    `https://example.org/youtube.com/watch?v=${ID}`,
    `https://www.youtu.be/${ID}`,
    `https://notyoutube.com/watch?v=${ID}`,
    `https://youtube.co/watch?v=${ID}`,
    `https://youtube.com./watch?v=${ID}`,
    `https://music.youtube.com/shorts/${ID}`,
    `https://youtube-nocookie.com/watch?v=${ID}`,
    `https://youtu.be/watch?v=${ID}`,
    // a YouTube address inside another one
    `https://example.org/?u=https://youtu.be/${ID}`,
    // a user name or a port
    `https://youtube.com@example.org/watch?v=${ID}`,
    `https://user@youtu.be/${ID}`,
    `https://youtube.com:443/watch?v=${ID}`,
    `https://youtu.be:8080/${ID}`,
    // the id only in the fragment
    `https://www.youtube.com/watch#v=${ID}`,
    // playlists, channels, searches, the home page
    'https://www.youtube.com/playlist?list=PL1234567890',
    'https://www.youtube.com/watch?list=PL1234567890',
    'https://www.youtube.com/@SomeChannel',
    'https://www.youtube.com/channel/UC1234567890',
    'https://www.youtube.com/results?search_query=tich%C3%A1+noc',
    'https://www.youtube.com/',
    'https://youtu.be/',
    `https://www.youtube.com/watch/?v=${ID}`,
    `https://www.youtube.com/v/${ID}`,
    // bad ids
    'https://youtu.be/dQw4w9WgXc',
    'https://youtu.be/dQw4w9WgXcQQ',
    'https://youtu.be/dQw4w9WgX.Q',
    'https://www.youtube.com/watch?v=dQw4w9WgXc',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQQ',
    'https://www.youtube.com/watch?v=',
    'https://www.youtube.com/watch?v',
    'https://youtu.be/%64Qw4w9WgXcQ',
    'https://www.youtube.com/watch?v=%64Qw4w9WgXcQ',
    'https://www.youtube.com/watch?v=dQw4w9WgX%43Q',
    'https://www.youtube.com/watch?vv=dQw4w9WgXcQ',
    // letter case of the path counts
    `https://www.youtube.com/Watch?v=${ID}`,
    `https://www.youtube.com/SHORTS/${ID}`,
    // more after the id
    `https://youtu.be/${ID}/x`,
    `https://youtu.be/${ID}//`,
    `https://www.youtube.com/shorts/${ID}abc`,
    `https://www.youtube.com/embed/${ID}/extra`,
    // backslashes
    `https:\\\\youtu.be\\${ID}`,
    `https://youtu.be\\${ID}`,
    // spaces or text around the link
    ` https://youtu.be/${ID}`,
    `https://youtu.be/${ID} `,
    `watch https://youtu.be/${ID}`,
    `https://youtu.be/${ID} great`,
    `https://youtu.be/${ID}\n`,
    `https://you tu.be/${ID}`,
    `https://youtu.be/\u0000${ID}`,
    // other schemes and broken schemes
    `javascript:alert(1)//youtu.be/${ID}`,
    `javascript://youtu.be/${ID}`,
    `data:text/html,https://youtu.be/${ID}`,
    `ftp://youtu.be/${ID}`,
    `https:youtu.be/${ID}`,
    `https:/youtu.be/${ID}`,
    `//youtu.be/${ID}`,
    `<a href="https://youtu.be/${ID}">`,
    // not a text
    '', ID, null, undefined, 42, {},
  ];
  for (const link of rejected) assert.equal(youtubeVideoId(link), null, String(link));
});

// Tech notes (ADR P-0011): the addresses built from the id only.
test('the embed and watch addresses are built from the id', () => {
  assert.equal(youtubeEmbedUrl(ID), `https://www.youtube-nocookie.com/embed/${ID}?rel=0&playsinline=1&autoplay=1`);
  assert.equal(youtubeWatchUrl(ID2), `https://www.youtube.com/watch?v=${ID2}`);
});

// Security: anything that is not a video id never becomes an address.
test('the addresses refuse anything that is not a video id', () => {
  for (const bad of ['', 'short', `${ID}x`, '"><script>', `https://youtu.be/${ID}`, null, undefined]) {
    assert.throws(() => youtubeEmbedUrl(bad), TypeError, String(bad));
    assert.throws(() => youtubeWatchUrl(bad), TypeError, String(bad));
  }
});

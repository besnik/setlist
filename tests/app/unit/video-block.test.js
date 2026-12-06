// The video block (product spec songs.md, "Video" in the Song view, Security and
// "Video block (T-095)"): the pure view — nothing without a readable link, the box and
// the link built from the video id only, the offline button, the player's attributes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { videoBlock, videoButton, videoPlayer } from '../../../app/src/ui/components/video-block.js';

const ID = 'dQw4w9WgXcQ';
const song = (video, title = 'Song') => ({ id: 's', title, artist: '', key: '', text: '', video });

// Rule: no block, no link, no message without a video the app can read.
test('nothing for a song without a readable video', () => {
  for (const video of [undefined, '', 'see the band website', `https://youtube.com.example.org/watch?v=${ID}`]) {
    assert.equal(String(videoBlock(song(video))), '', String(video));
  }
});

// Rules (Security): the link and the player use only the id; the title is escaped text.
test('the block is built from the video id only', () => {
  const title = '<b>"Hey"</b>';
  const markup = String(videoBlock(song(`https://www.youtube.com/watch?v=${ID}&x="><b>`, title)));
  assert.match(markup, new RegExp(`href="https://www.youtube.com/watch\\?v=${ID}" target="_blank" rel="noopener noreferrer"`));
  assert.match(markup, /aria-label="Play video: &lt;b&gt;&quot;Hey&quot;&lt;\/b&gt;"/);
  assert.doesNotMatch(markup, /<b>|&x=|&amp;x=/);
  assert.match(markup, /<span class="video-block__text">Play video<\/span>/);
  assert.doesNotMatch(markup, /disabled|<iframe|youtube-nocookie/);
});

// Rule: offline the button is disabled and says why.
test('offline the button is disabled with its reason', () => {
  const markup = String(videoButton('Song', false));
  assert.match(markup, /aria-describedby="video-offline" disabled/);
  assert.match(markup, /id="video-offline">The video needs an internet connection\.</);
});

// Rule (Security): the player's address, permissions, referrer and title; no sandbox.
test('the player has the privacy-friendly address and limited permissions', () => {
  const markup = String(videoPlayer(ID, 'A & B'));
  assert.match(markup, new RegExp(`src="https://www.youtube-nocookie.com/embed/${ID}\\?rel=0&amp;playsinline=1&amp;autoplay=1"`));
  assert.match(markup, /title="Video: A &amp; B"/);
  assert.match(markup, /allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen/);
  assert.match(markup, /referrerpolicy="strict-origin-when-cross-origin"/);
  assert.doesNotMatch(markup, /sandbox/);
});

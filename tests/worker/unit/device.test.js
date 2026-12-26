// Unit tests of what opened the app (worker/src/device.js; T-292): real `User-Agent`
// headers of the browsers the app supports.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deviceOf } from '../../../worker/src/device.js';

const WEBKIT = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
const BLINK = 'AppleWebKit/537.36 (KHTML, like Gecko)';

const CASES = [
  ['phone', 'iOS', 'Safari', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${WEBKIT} Version/18.6 Mobile/15E148 Safari/604.1`],
  // The app on the home screen names no browser.
  ['phone', 'iOS', 'Safari', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${WEBKIT} Mobile/15E148`],
  ['phone', 'iOS', 'Chrome', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${WEBKIT} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`],
  ['tablet', 'iPadOS', 'Safari', `Mozilla/5.0 (iPad; CPU OS 16_7 like Mac OS X) ${WEBKIT} Version/16.6 Mobile/15E148 Safari/604.1`],
  ['computer', 'macOS', 'Safari', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${WEBKIT} Version/18.6 Safari/605.1.15`],
  ['phone', 'Android', 'Chrome', `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} Chrome/140.0.0.0 Mobile Safari/537.36`],
  ['tablet', 'Android', 'Chrome', `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} Chrome/140.0.0.0 Safari/537.36`],
  ['phone', 'Android', 'Samsung Internet', `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36`],
  ['phone', 'Android', 'Firefox', 'Mozilla/5.0 (Android 15; Mobile; rv:143.0) Gecko/143.0 Firefox/143.0'],
  ['computer', 'Windows', 'Edge', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${BLINK} Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0`],
  ['computer', 'Windows', 'Opera', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${BLINK} Chrome/140.0.0.0 Safari/537.36 OPR/124.0.0.0`],
  ['computer', 'Linux', 'Firefox', 'Mozilla/5.0 (X11; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0'],
  ['computer', 'ChromeOS', 'Chrome', `Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) ${BLINK} Chrome/140.0.0.0 Safari/537.36`],
  ['other', 'other', 'other', 'curl/8.5.0'],
  ['other', 'other', 'other', null],
];

test('the device, the system and the browser are read from the header, by name only', () => {
  for (const [device, system, browser, userAgent] of CASES) {
    assert.deepEqual(deviceOf(userAgent), { device, system, browser }, String(userAgent));
  }
});

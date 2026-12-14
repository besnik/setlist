// The Google Drive connector (product spec sync.md, "Connect", "Coming back from the
// sign-in", "Sync now"; ADR P-0014): data/sync/google-drive.js with a fake Drive
// behind its fetch, a tab's storage in memory and a fake address, so the sign-in,
// the file and every failure run without a browser and without Google.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_UPLOAD_BYTES, createGoogleDrive } from '../../../app/src/data/sync/google-drive.js';
import { CONNECTORS, findConnector, syncErrorCode } from '../../../app/src/data/sync/connectors.js';

const ORIGIN = 'https://setlist.halitestudios.workers.dev';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const NOW = Date.parse('2026-12-14T18:04:00.000Z');

/** A tab's sessionStorage in memory. */
function tabStorage() {
  const texts = new Map();
  return {
    texts,
    get: (key) => texts.get(key) ?? null,
    set: (key, text) => texts.set(key, text),
    remove: (key) => texts.delete(key),
  };
}

/**
 * A fake Drive: its files of the app folder, the requests it got, and a failure to
 * play for the next request whose method and path match (`fail`).
 */
function fakeDrive() {
  const drive = {
    files: /** @type {{ id: string, version: number, createdTime: string, text: string }[]} */ ([]),
    requests: [],
    fail: null,
    nextId: 1,
  };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const describe = (file) => ({ id: file.id, version: String(file.version), createdTime: file.createdTime });
  drive.fetch = async (url, init = {}) => {
    const address = new URL(url);
    const method = init.method ?? 'GET';
    drive.requests.push({ method, address, init });
    if (drive.fail && drive.fail.method === method && address.pathname.startsWith(drive.fail.path)) {
      const { response } = drive.fail;
      drive.fail = null;
      if (response instanceof Error) throw response;
      return response;
    }
    if (init.headers?.Authorization !== 'Bearer good-token') return json({ error: { code: 401, status: 'UNAUTHENTICATED' } }, 401);
    const file = drive.files.find((one) => address.pathname.endsWith(`/files/${one.id}`));
    if (method === 'GET' && address.pathname === '/drive/v3/about') return json({ user: { emailAddress: 'me@example.com' } });
    if (method === 'GET' && address.pathname === '/drive/v3/files') return json({ files: drive.files.map(describe) });
    if (method === 'GET' && address.searchParams.get('alt') === 'media') return file ? new Response(file.text) : json({ error: { code: 404 } }, 404);
    if (method === 'POST' && address.pathname === '/upload/drive/v3/files') {
      const boundary = /boundary=(\S+)/.exec(init.headers['Content-Type'])[1];
      const [, metaPart, textPart] = init.body.split(`--${boundary}`);
      const metadata = JSON.parse(metaPart.split('\r\n\r\n')[1]);
      const created = { id: `file${drive.nextId++}`, version: 1, createdTime: `2026-12-14T18:0${drive.nextId}:00.000Z`, text: textPart.split('\r\n\r\n')[1].replace(/\r\n$/, ''), metadata };
      drive.files.push(created);
      return json(describe(created));
    }
    if (method === 'PATCH' && file) {
      file.text = init.body;
      file.version += 1;
      return json(describe(file));
    }
    if (method === 'DELETE' && file) {
      drive.files.splice(drive.files.indexOf(file), 1);
      return new Response(null, { status: 204 });
    }
    return json({ error: { code: 404 } }, 404);
  };
  return drive;
}

/** The connector with a fake Drive and a fake tab, signed in unless `token` is false. */
function connector({ token = true, hint = '' } = {}) {
  const drive = fakeDrive();
  const session = tabStorage();
  const tab = { address: `${ORIGIN}/`, left: null, online: true, clock: NOW };
  if (token) session.set('setlist.sync.google-drive', JSON.stringify({ token: 'good-token', expiresAt: NOW + 3_600_000 }));
  const google = createGoogleDrive({
    fetch: drive.fetch,
    session,
    origin: () => ORIGIN,
    replaceAddress: (path) => { tab.address = new URL(path, ORIGIN).href; },
    leave: (url) => { tab.left = new URL(url); },
    now: () => tab.clock,
    random: () => 'random-state_1',
    online: () => tab.online,
    accountHint: async () => hint,
  });
  return { google, drive, session, tab };
}

const errorAnswer = (status, reason) => new Response(JSON.stringify({ error: { code: status, errors: [{ reason }] } }), { status });

/** The address of a sign-in answer. */
const answerAddress = (params) => `${ORIGIN}/#${new URLSearchParams(params)}`;
const goodAnswer = { access_token: 'good-token', token_type: 'Bearer', expires_in: '3599', scope: SCOPE, state: 'random-state_1' };

/** The code of the SyncError a promise fails with. */
async function codeOf(promise) {
  try {
    await promise;
  } catch (error) {
    return syncErrorCode(error) ?? error;
  }
  assert.fail('expected a SyncError');
}

test('Google Drive is the registry\'s provider, at prod and on localhost only', () => {
  const google = findConnector('google-drive');
  assert.equal(CONNECTORS[0], google);
  assert.equal(google.name, 'Google Drive');
  assert.equal(google.origins[0], ORIGIN);
  assert.ok(google.origins.every((origin) => origin === ORIGIN || origin.startsWith('http://localhost:')));
});

// Rule: the app leaves for the provider's sign-in page; it asks only for its own hidden folder.
test('sign-in leaves for Google with the app folder scope, a state and the account hint', async () => {
  const { google, session, tab } = connector({ token: false, hint: 'me@example.com' });
  await google.signIn();
  assert.equal(tab.left.origin + tab.left.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  const query = Object.fromEntries(tab.left.searchParams);
  assert.equal(query.response_type, 'token');
  assert.equal(query.scope, SCOPE);
  assert.equal(query.redirect_uri, `${ORIGIN}/`);
  assert.equal(query.state, 'random-state_1');
  assert.equal(query.login_hint, 'me@example.com');
  assert.match(query.client_id, /\.apps\.googleusercontent\.com$/);
  assert.equal('client_secret' in query, false);
  assert.equal(session.get('setlist.sync.google-drive.pending'), 'random-state_1');
});

test('sign-in without an account last connected sends no hint', async () => {
  const { google, tab } = connector({ token: false });
  await google.signIn();
  assert.equal(tab.left.searchParams.has('login_hint'), false);
});

// Rule: the answer is removed from the address at once; a valid answer gives this tab a sign-in.
test('the answer of this tab\'s sign-in is taken out of the address and gives a token', async () => {
  const { google, session, tab } = connector({ token: false });
  await google.signIn();
  tab.address = answerAddress(goodAnswer);
  assert.equal(await google.finishSignIn(tab.address), true);
  assert.equal(tab.address, `${ORIGIN}/`);
  assert.equal(google.hasToken(), true);
  assert.equal(session.get('setlist.sync.google-drive.pending'), null);
  // An answer is accepted once: the same address again is refused.
  assert.equal(await codeOf(google.finishSignIn(answerAddress(goodAnswer))), 'sign-in-needed');
});

test('an address without an answer is left alone', async () => {
  const { google, tab } = connector({ token: false });
  for (const address of [`${ORIGIN}/`, `${ORIGIN}/#/settings`, `${ORIGIN}/#/song/abc`]) {
    tab.address = address;
    assert.equal(await google.finishSignIn(address), false);
    assert.equal(tab.address, address);
  }
});

// Rule: an answer that does not belong to a sign-in this tab started connects nothing.
test('an answer this tab did not start, or with another state, connects nothing', async () => {
  const lonely = connector({ token: false });
  lonely.tab.address = answerAddress(goodAnswer);
  assert.equal(await codeOf(lonely.google.finishSignIn(lonely.tab.address)), 'sign-in-needed');
  assert.equal(lonely.tab.address, `${ORIGIN}/`);
  assert.equal(lonely.google.hasToken(), false);

  const altered = connector({ token: false });
  await altered.google.signIn();
  altered.tab.address = answerAddress({ ...goodAnswer, state: 'someone-else' });
  assert.equal(await codeOf(altered.google.finishSignIn(altered.tab.address)), 'sign-in-needed');
  assert.equal(altered.tab.address, `${ORIGIN}/`);
  assert.equal(altered.google.hasToken(), false);
});

// Rule: given the user cancels or refuses, nothing is connected.
test('a cancelled sign-in or a refused app folder connects nothing', async () => {
  const cancelled = connector({ token: false });
  await cancelled.google.signIn();
  const address = answerAddress({ error: 'access_denied', state: 'random-state_1' });
  assert.equal(await codeOf(cancelled.google.finishSignIn(address)), 'sign-in-cancelled');
  assert.equal(cancelled.tab.address, `${ORIGIN}/`);
  assert.equal(cancelled.google.hasToken(), false);

  const unticked = connector({ token: false });
  await unticked.google.signIn();
  const withoutFolder = answerAddress({ ...goodAnswer, scope: 'email' });
  assert.equal(await codeOf(unticked.google.finishSignIn(withoutFolder)), 'sign-in-cancelled');
  assert.equal(unticked.google.hasToken(), false);
});

test('an answer with another error or no usable token connects nothing', async () => {
  const answers = [
    { error: 'server_error', state: 'random-state_1' },
    { ...goodAnswer, access_token: 'bad token\n' },
    { ...goodAnswer, token_type: 'mac' },
    { ...goodAnswer, expires_in: 'soon' },
  ];
  for (const answer of answers) {
    const { google } = connector({ token: false });
    await google.signIn();
    assert.equal(await codeOf(google.finishSignIn(answerAddress(answer))), 'sign-in-needed', JSON.stringify(answer));
    assert.equal(google.hasToken(), false);
  }
});

// Rule: given the sign-in has expired, Sync now passes through the sign-in again.
test('a token is not used in its last minute, nor when its stored text is altered', () => {
  const { google, session, tab } = connector();
  assert.equal(google.hasToken(), true);
  tab.clock = NOW + 3_600_000 - 59_000;
  assert.equal(google.hasToken(), false);
  tab.clock = NOW;
  session.set('setlist.sync.google-drive', '{not json');
  assert.equal(google.hasToken(), false);
});

test('sign-out forgets the token of this tab', async () => {
  const { google } = connector();
  await google.signOut();
  assert.equal(google.hasToken(), false);
  assert.equal(await codeOf(google.read()), 'sign-in-needed');
});

test('the account is the e-mail address Drive reports', async () => {
  const { google } = connector();
  assert.equal(await google.account(), 'me@example.com');
});

test('every request carries the token and is never answered from a cache', async () => {
  const { google, drive } = connector();
  await google.account();
  const { text, revision } = await google.read();
  await google.write('{"a":1}', revision);
  assert.equal(text, null);
  assert.ok(drive.requests.length >= 4);
  for (const { address, init } of drive.requests) {
    assert.equal(address.origin, 'https://www.googleapis.com');
    assert.equal(init.cache, 'no-store');
    assert.equal(init.headers.Authorization, 'Bearer good-token');
  }
});

test('the first write creates the file in the app folder; later writes replace it', async () => {
  const { google, drive } = connector();
  assert.deepEqual(await google.read(), { text: null, revision: null });
  const first = await google.write('{"first":true}', null);
  assert.equal(drive.files.length, 1);
  assert.deepEqual(drive.files[0].metadata, { name: 'setlist-sync.json', parents: ['appDataFolder'], mimeType: 'application/json' });
  const listing = drive.requests.find(({ address }) => address.pathname === '/drive/v3/files');
  assert.equal(listing.address.searchParams.get('spaces'), 'appDataFolder');
  assert.deepEqual(await google.read(), { text: '{"first":true}', revision: first.revision });

  const second = await google.write('{"second":true}', first.revision);
  assert.notEqual(second.revision, first.revision);
  assert.deepEqual(await google.read(), { text: '{"second":true}', revision: second.revision });
  assert.equal(drive.files.length, 1);
});

test('a write fails with remote-changed when the file changed since it was read', async () => {
  const { google, drive } = connector();
  const { revision } = await google.write('{"mine":1}', null);
  drive.files[0].version += 1; // another device wrote
  assert.equal(await codeOf(google.write('{"mine":2}', revision)), 'remote-changed');
  assert.equal(drive.files[0].text, '{"mine":1}');
  // Another device created the file after this one read none.
  assert.equal(await codeOf(google.write('{"mine":3}', null)), 'remote-changed');
  // The file was deleted meanwhile.
  const { revision: now } = await google.read();
  drive.files.length = 0;
  assert.equal(await codeOf(google.write('{"mine":4}', now)), 'remote-changed');
});

// Drive allows two files of one name: the oldest is used, the others go after a write.
test('of two sync files the oldest is read and the other deleted after a write', async () => {
  const { google, drive } = connector();
  drive.files.push(
    { id: 'newer', version: 3, createdTime: '2026-12-14T10:00:01.000Z', text: '{"newer":true}' },
    { id: 'older', version: 7, createdTime: '2026-12-14T10:00:00.000Z', text: '{"older":true}' },
  );
  const read = await google.read();
  assert.deepEqual(read, { text: '{"older":true}', revision: 'older:7' });
  assert.deepEqual(drive.files.map((file) => file.id), ['newer', 'older']); // a read deletes nothing
  await google.write('{"merged":true}', read.revision);
  assert.deepEqual(drive.files.map((file) => [file.id, file.text]), [['older', '{"merged":true}']]);
});

test('a copy that cannot be deleted stays; the write has finished', async () => {
  const { google, drive } = connector();
  drive.files.push(
    { id: 'older', version: 1, createdTime: '2026-12-14T10:00:00.000Z', text: '{}' },
    { id: 'newer', version: 1, createdTime: '2026-12-14T10:00:01.000Z', text: '{}' },
  );
  drive.fail = { method: 'DELETE', path: '/drive/v3/files/newer', response: new Response('', { status: 500 }) };
  assert.deepEqual(await google.write('{"x":1}', 'older:1'), { revision: 'older:2' });
  assert.equal(drive.files.length, 2);
});

test('a file deleted between the check and the upload fails the write with remote-changed', async () => {
  const { google, drive } = connector();
  const { revision } = await google.write('{}', null);
  drive.fail = { method: 'PATCH', path: `/upload/drive/v3/files/${drive.files[0].id}`, response: errorAnswer(404, 'notFound') };
  assert.equal(await codeOf(google.write('{"x":1}', revision)), 'remote-changed');
  // Anywhere else a 404 is no change of the file.
  drive.fail = { method: 'GET', path: '/drive/v3/files', response: errorAnswer(404, 'notFound') };
  assert.equal(await codeOf(google.read()), 'unavailable');
});

test('a file larger than the upload limit is not sent', async () => {
  const { google, drive } = connector();
  assert.equal(await codeOf(google.write('x'.repeat(MAX_UPLOAD_BYTES + 1), null)), 'too-big');
  assert.equal(drive.requests.length, 0);
});

// Rule: the lines of a failed sync (sync.md, "Sync now") come from these codes.
test('Drive\'s refusals become the codes the UI words', async () => {
  const cases = [
    [errorAnswer(403, 'storageQuotaExceeded'), 'cloud-full'],
    [errorAnswer(403, 'insufficientPermissions'), 'denied'],
    [errorAnswer(403, 'appNotAuthorizedToFile'), 'denied'],
    [errorAnswer(403, 'userRateLimitExceeded'), 'unavailable'],
    [errorAnswer(429, 'rateLimitExceeded'), 'unavailable'],
    [errorAnswer(413, 'uploadTooLarge'), 'too-big'],
    [errorAnswer(500, 'backendError'), 'unavailable'],
    [new Response('<html>busy</html>', { status: 503 }), 'unavailable'],
  ];
  for (const [response, code] of cases) {
    const { google, drive } = connector();
    drive.fail = { method: 'POST', path: '/upload/drive/v3/files', response };
    assert.equal(await codeOf(google.write('{}', null)), code, `${response.status} → ${code}`);
  }
});

test('an expired or taken back token is forgotten and asks for a sign-in', async () => {
  const { google, drive } = connector();
  drive.fail = { method: 'GET', path: '/drive/v3/files', response: errorAnswer(401, 'authError') };
  assert.equal(await codeOf(google.read()), 'sign-in-needed');
  assert.equal(google.hasToken(), false);
});

test('a request that cannot reach Drive is offline, or unavailable when the device is online', async () => {
  const offline = connector();
  offline.tab.online = false;
  offline.drive.fail = { method: 'GET', path: '/drive/v3/files', response: new TypeError('Failed to fetch') };
  assert.equal(await codeOf(offline.google.read()), 'offline');

  const online = connector();
  online.drive.fail = { method: 'GET', path: '/drive/v3/files', response: new TypeError('Failed to fetch') };
  assert.equal(await codeOf(online.google.read()), 'unavailable');
});

test('a file deleted between the list and the download makes the read unavailable', async () => {
  const { google, drive } = connector();
  drive.files.push({ id: 'gone', version: 1, createdTime: '2026-12-14T10:00:00.000Z', text: '{}' });
  drive.fail = { method: 'GET', path: '/drive/v3/files/gone', response: errorAnswer(404, 'notFound') };
  assert.equal(await codeOf(google.read()), 'unavailable');
});

test('an answer Drive should not give is unavailable, never trusted', async () => {
  const { google, drive } = connector();
  drive.fail = { method: 'GET', path: '/drive/v3/files', response: new Response(JSON.stringify({ files: [{ id: '../about', version: '1' }] })) };
  assert.equal(await codeOf(google.read()), 'unavailable');
  drive.fail = { method: 'GET', path: '/drive/v3/files', response: new Response('not json') };
  assert.equal(await codeOf(google.read()), 'unavailable');
});

// The token never reaches an error message (they go to the app's log).
test('no error message holds the token', async () => {
  const { google, drive } = connector();
  drive.fail = { method: 'GET', path: '/drive/v3/files', response: errorAnswer(403, 'insufficientPermissions') };
  try {
    await google.read();
  } catch (error) {
    assert.doesNotMatch(`${error.message} ${error.stack}`, /good-token/);
  }
});

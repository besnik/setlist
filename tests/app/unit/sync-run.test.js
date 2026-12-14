// The run of Sync now (product spec sync.md, "Sync now", "Conflicts"):
// data/sync/sync-run.js with a fake connector and a device in memory, so every step
// and every failure can be played without a cloud and without IndexedDB.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syncNow, TRIES } from '../../../app/src/data/sync/sync-run.js';
import { SYNC_ERROR_CODES, syncError } from '../../../app/src/data/sync/connectors.js';
import { readSyncFile, writeSyncFile } from '../../../app/src/domain/sync-file.js';

const T0 = '2026-12-01T10:00:00.000Z';
const T1 = '2026-12-02T10:00:00.000Z';
const NOW = '2026-12-14T18:04:00.000Z';

const song = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'Am', format: 'plain', notation: 'german', text: 'Am\nla la',
  createdAt: T0, updatedAt: T0, ...changes,
});
const empty = () => ({ songs: [], setlists: [], deleted: [] });

// A cloud of one file: its text, a revision raised by every write, the calls made,
// and failures to play (`failRead`, `failWrite`: an error for the next call; a
// function `beforeWrite` runs before a write, e.g. another device writing first).
function fakeConnector({ library = null, token = true } = {}) {
  const cloud = {
    text: library === null ? null : writeSyncFile(library, T0),
    revision: library === null ? null : 1,
    calls: [],
    failRead: null,
    failWrite: null,
    beforeWrite: null,
  };
  const connector = {
    id: 'fake', name: 'Fake Cloud', origins: ['https://app.example'],
    hasToken: () => token,
    async signIn() { cloud.calls.push('signIn'); },
    async finishSignIn() { return false; },
    async account() { return 'me@example.com'; },
    async signOut() {},
    async read() {
      cloud.calls.push('read');
      if (cloud.failRead) { const error = cloud.failRead; cloud.failRead = null; throw error; }
      return cloud.text === null ? { text: null, revision: null } : { text: cloud.text, revision: String(cloud.revision) };
    },
    async write(text, revision) {
      cloud.calls.push('write');
      cloud.beforeWrite?.();
      if (cloud.failWrite) { const error = cloud.failWrite; cloud.failWrite = null; throw error; }
      if (revision !== (cloud.revision === null ? null : String(cloud.revision))) throw syncError('remote-changed', 'changed');
      cloud.text = text;
      cloud.revision = (cloud.revision ?? 0) + 1;
      return { revision: String(cloud.revision) };
    },
  };
  return { connector, cloud, library: () => { const read = readSyncFile(/** @type {string} */ (cloud.text)); assert.ok(read.ok); return read.library; } };
}

// This device in memory, saved as applySync saves it.
function fakeDevice({ songs = [], setlists = [], deleted = [], base = [] } = {}) {
  const device = { songs, setlists, deleted, base, saves: 0, changeBeforeSave: null, failSave: null, lastSync: null };
  const stamp = () => JSON.stringify([device.songs, device.setlists, device.deleted, device.base]);
  const library = {
    async readSyncInput() {
      return {
        device: { songs: structuredClone(device.songs), setlists: structuredClone(device.setlists), deleted: structuredClone(device.deleted), damaged: { songs: [], setlists: [] } },
        base: structuredClone(device.base),
        stamp: stamp(),
      };
    },
    async applySync(result, input) {
      device.changeBeforeSave?.();
      if (device.failSave) throw device.failSave;
      if (stamp() !== input.stamp) return false;
      const put = (list, records) => [...list.filter((r) => !records.some((n) => n.id === r.id)), ...records];
      const marked = (kind) => new Set(result.device.deleted.filter((m) => m.kind === kind).map((m) => m.id));
      device.songs = put(device.songs, result.device.songs).filter((r) => !marked('song').has(r.id));
      device.setlists = put(device.setlists, result.device.setlists).filter((r) => !marked('setlist').has(r.id));
      device.deleted = [...device.deleted.filter((m) => !result.device.deleted.some((d) => d.kind === m.kind && d.id === m.id)), ...result.device.deleted];
      device.base = result.base;
      device.saves += 1;
      return true;
    },
  };
  let ids = 0;
  const parts = {
    library,
    saveLastSync: async (time) => { device.lastSync = time; },
    online: () => true,
    now: () => NOW,
    newId: () => `new-${(ids += 1)}`,
    lock: (run) => run(),
  };
  return { device, parts };
}

const noQuestions = async () => assert.fail('no conflict expected');

// Rule: after a sync the device and the cloud hold the merge, and the line counts what
// was received and sent; the time of the last sync is saved.
test('the first sync sends the library to an empty cloud', async () => {
  const { connector, cloud, library } = fakeConnector();
  const { device, parts } = fakeDevice({ songs: [song('a'), song('b')] });
  const outcome = await syncNow(connector, noQuestions, parts);
  assert.deepEqual(outcome, { status: 'synced', received: 0, sent: 2, at: NOW });
  assert.deepEqual(library().songs.map((s) => s.id), ['a', 'b']);
  assert.equal(cloud.revision, 1);
  assert.equal(device.lastSync, NOW);
  assert.deepEqual(device.base.map((e) => e.id), ['a', 'b']);
});

test('changes in the cloud are received, and a repeated sync changes nothing', async () => {
  const { connector, cloud } = fakeConnector({ library: { ...empty(), songs: [song('c')] } });
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'synced', received: 1, sent: 1, at: NOW });
  assert.deepEqual(device.songs.map((s) => s.id).sort(), ['a', 'c']);

  const writes = cloud.calls.filter((call) => call === 'write').length;
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'synced', received: 0, sent: 0, at: NOW });
  assert.equal(cloud.calls.filter((call) => call === 'write').length, writes, 'nothing to send: no write');
});

// Rule: offline, nothing is tried.
test('offline: nothing is read or written', async () => {
  const { connector, cloud } = fakeConnector();
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  assert.deepEqual(await syncNow(connector, noQuestions, { ...parts, online: () => false }), { status: 'failed', reason: 'offline' });
  assert.deepEqual(cloud.calls, []);
  assert.equal(device.lastSync, null);
});

// Rule: given this tab holds no valid sign-in, Sync now first passes through the
// provider's sign-in (also when it expires mid-way).
test('without a sign-in the run leaves for it', async () => {
  const { connector, cloud } = fakeConnector({ token: false });
  const { parts } = fakeDevice();
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'signing-in' });
  assert.deepEqual(cloud.calls, ['signIn']);
});

test('a sign-in that expired mid-way leaves for the sign-in', async () => {
  const { connector, cloud } = fakeConnector();
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  cloud.failWrite = syncError('sign-in-needed', '401');
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'signing-in' });
  assert.deepEqual(cloud.calls, ['read', 'write', 'signIn']);
  assert.equal(device.lastSync, null, 'not synced yet');

  // After the sign-in the cloud still lacks the song: the next run sends it again.
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'synced', received: 0, sent: 1, at: NOW });
  assert.deepEqual(readSyncFile(/** @type {string} */ (cloud.text)).ok, true);
});

// Rule: the cloud file kept changing (another device synced at the same moment):
// another try, at most three.
test('the cloud file changed before the write: the run tries again', async () => {
  const { connector, cloud, library } = fakeConnector({ library: empty() });
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  let others = 0;
  cloud.beforeWrite = () => {
    if (others > 0) return;
    others += 1; // another device adds a song first
    cloud.text = writeSyncFile({ ...empty(), songs: [song('x')] }, T1);
    cloud.revision += 1;
  };
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'synced', received: 1, sent: 1, at: NOW });
  assert.deepEqual(library().songs.map((s) => s.id).sort(), ['a', 'x']);
  assert.deepEqual(device.songs.map((s) => s.id).sort(), ['a', 'x']);
});

// What the device received in a try whose cloud write lost the race still counts.
test('changes received in an earlier try are counted', async () => {
  const { connector, cloud } = fakeConnector({ library: { ...empty(), songs: [song('x')] } });
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  let raced = false;
  cloud.beforeWrite = () => {
    if (raced) return;
    raced = true;
    cloud.revision += 1; // another device wrote the same content first
  };
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'synced', received: 1, sent: 1, at: NOW });
  assert.equal(device.saves, 2);
});

test('the cloud file kept changing: the run gives up after three tries', async () => {
  const { connector, cloud } = fakeConnector({ library: empty() });
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  cloud.beforeWrite = () => { cloud.revision += 1; };
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'failed', reason: 'busy' });
  assert.equal(cloud.calls.filter((call) => call === 'write').length, TRIES);
  assert.equal(device.lastSync, null);
});

// A change on the device in another tab between the read and the save: nothing is
// saved, and the run reads again.
test('the device changed before the save: the run tries again', async () => {
  const { connector, library } = fakeConnector({ library: empty() });
  const { device, parts } = fakeDevice({ songs: [song('a')] });
  device.changeBeforeSave = () => {
    device.changeBeforeSave = null;
    device.songs = [...device.songs, song('b')];
  };
  assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'synced', received: 0, sent: 2, at: NOW });
  assert.deepEqual(library().songs.map((s) => s.id).sort(), ['a', 'b']);
});

// Rules: a cloud file of a newer app version, or one that cannot be read, is never
// written; the device is not changed.
test('a cloud file of a newer version or a damaged one changes nothing', async () => {
  for (const [text, reason] of [[JSON.stringify({ ...JSON.parse(writeSyncFile(empty(), T0)), syncVersion: 99 }), 'newer-version'], ['{not json', 'damaged']]) {
    const { connector, cloud } = fakeConnector();
    cloud.text = text;
    cloud.revision = 1;
    const { device, parts } = fakeDevice({ songs: [song('a')] });
    assert.deepEqual(await syncNow(connector, noQuestions, parts), { status: 'failed', reason });
    assert.equal(cloud.text, text);
    assert.equal(device.saves, 0);
  }
});

// Rule: each failure has its line; the connector's code is passed on, a full or
// unavailable storage of the device is `storage`, anything else `unavailable` with
// the error for the log.
test('failures are returned with their reason', async () => {
  // Every code of the contract, met where the run does not expect it (on the read).
  const expected = {
    'offline': 'offline', 'denied': 'denied', 'cloud-full': 'cloud-full', 'too-big': 'too-big', 'unavailable': 'unavailable',
    'sign-in-needed': 'signing-in', 'sign-in-cancelled': 'unavailable', 'remote-changed': 'unavailable',
  };
  assert.deepEqual(Object.keys(expected).sort(), [...SYNC_ERROR_CODES].sort(), 'every code is mapped');
  for (const [code, reason] of Object.entries(expected)) {
    const { connector, cloud } = fakeConnector();
    const { parts } = fakeDevice({ songs: [song('a')] });
    cloud.failRead = syncError(code, 'details');
    const outcome = await syncNow(connector, noQuestions, parts);
    assert.equal(outcome.status === 'failed' ? outcome.reason : outcome.status, reason, code);
  }
  for (const code of ['offline', 'denied', 'cloud-full', 'too-big', 'unavailable']) {
    const { connector, cloud } = fakeConnector();
    const { parts } = fakeDevice({ songs: [song('a')] });
    cloud.failWrite = syncError(code, 'details');
    const outcome = await syncNow(connector, noQuestions, parts);
    assert.equal(outcome.status === 'failed' && outcome.reason, code);
  }
  const { connector } = fakeConnector();
  const quota = fakeDevice({ songs: [song('a')] });
  quota.device.failSave = new DOMException('full', 'QuotaExceededError');
  assert.equal((await syncNow(connector, noQuestions, quota.parts)).reason, 'storage');

  const bug = new TypeError('a bug');
  const broken = { ...fakeConnector().connector, read: async () => { throw bug; } };
  assert.deepEqual(await syncNow(broken, noQuestions, fakeDevice().parts), { status: 'failed', reason: 'unavailable', error: bug });
});

// Rules of Conflicts: nothing is saved before the user decides; Cancel changes
// nothing; the choices are saved with the rest; a cloud file that changed while the
// user decided saves nothing.
test('conflicts are asked, then saved, cancelled, or stopped by a change meanwhile', async () => {
  const mine = song('a', { title: 'Mine', updatedAt: T1 });
  const theirs = song('a', { title: 'Theirs', updatedAt: T1 });

  const cancelled = fakeConnector({ library: { ...empty(), songs: [theirs] } });
  const first = fakeDevice({ songs: [mine] });
  assert.deepEqual(await syncNow(cancelled.connector, async () => null, first.parts), { status: 'cancelled' });
  assert.equal(first.device.saves, 0);
  assert.equal(cancelled.cloud.calls.includes('write'), false);

  const decided = fakeConnector({ library: { ...empty(), songs: [theirs] } });
  const second = fakeDevice({ songs: [mine] });
  let asked = [];
  const keepMine = async (conflicts) => {
    asked = conflicts.map((conflict) => conflict.key);
    return new Map(conflicts.map((conflict) => [conflict.key, 'keep-mine']));
  };
  assert.deepEqual(await syncNow(decided.connector, keepMine, second.parts), { status: 'synced', received: 0, sent: 1, at: NOW });
  assert.deepEqual(asked, ['song:a']);
  assert.equal(decided.library().songs[0].title, 'Mine');

  const meanwhile = fakeConnector({ library: { ...empty(), songs: [theirs] } });
  const third = fakeDevice({ songs: [mine] });
  const otherDeviceSyncs = async (conflicts) => {
    meanwhile.cloud.revision += 1;
    return new Map(conflicts.map((conflict) => [conflict.key, 'keep-mine']));
  };
  assert.deepEqual(await syncNow(meanwhile.connector, otherDeviceSyncs, third.parts), { status: 'failed', reason: 'changed-meanwhile' });
  assert.equal(third.device.saves, 0);
  assert.equal(meanwhile.cloud.calls.includes('write'), false);
});

// Rule: one sync at a time across tabs: the run goes through the lock.
test('the run holds the lock of the tabs', async () => {
  const { connector } = fakeConnector();
  const { parts } = fakeDevice();
  const held = [];
  const lock = async (run) => { held.push('lock'); return run(); };
  assert.equal((await syncNow(connector, noQuestions, { ...parts, lock })).status, 'synced');
  assert.deepEqual(held, ['lock']);
});

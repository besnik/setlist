// The Sync section of the Settings screen (product spec sync.md, "Where sync is
// offered", "Connect", "Sync now", "Disconnect", "Reset data and samples"; UX "Sync
// section"): connect through the sign-in and a first sync at once, Sync now with the
// button busy, a change received from the cloud, Sync now through the sign-in when the
// tab holds none, the failure lines (offline, refused access shows Connect again),
// Disconnect with the link, a cancelled sign-in, the line about the cloud in the Reset
// data question and Reset data disconnecting, a cancelled sign-in of Sync now, and the
// preview line at an address the sign-in is not registered for. Google is faked: its
// sign-in page sends the browser straight back to the app (a script, not a redirect:
// WebKit cannot fulfill one), and a small Drive in memory answers the API.

import { test, expect } from '@playwright/test';
import { offerSlovak } from '../offer-slovak.js';
import { inStore } from '../stored.js';

test.use({ serviceWorkers: 'block' }); // for offerSlovak

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const ACCOUNT = 'musician@example.com';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE' };
const A_SONG = {
  id: 'from-another-device', title: 'From another device', artist: 'Someone', key: 'G', format: 'chordpro', notation: 'international',
  text: '[G]Hello', createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z',
};

const card = (page) => page.locator('#settings-sync');
const button = (page, name) => card(page).getByRole('button', { name, exact: true });
const line = (page) => card(page).getByRole('status');

/**
 * Fakes Google: the sign-in page sends the browser back with a token (or with the
 * user's cancel), and a Drive in memory holds the files of the app's folder.
 * `drive.hold` makes the next file list wait until it is called; `drive.fail` makes
 * the next request answer with this status and reason.
 */
async function fakeGoogle(page) {
  const drive = { files: [], signIn: 'agree', hold: null, fail: null, version: 1 };
  await page.route('https://accounts.google.com/**', (route) => {
    const asked = new URL(route.request().url());
    const state = asked.searchParams.get('state');
    const answer = drive.signIn === 'agree'
      ? { access_token: 'test-token', token_type: 'Bearer', expires_in: '3599', scope: SCOPE, state }
      : { error: 'access_denied', state };
    // A page that goes back at once, in place of itself (WebKit cannot fulfill a redirect).
    const back = `${asked.searchParams.get('redirect_uri')}#${new URLSearchParams(answer)}`;
    return route.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(back)})</script>` });
  });
  await page.route('https://www.googleapis.com/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const json = (status, body) => route.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) });
    if (drive.fail !== null) {
      const { status, reason } = drive.fail;
      drive.fail = null;
      return json(status, { error: { errors: [{ reason }] } });
    }
    const url = new URL(request.url());
    const described = (file) => ({ id: file.id, version: String(file.version), createdTime: file.createdTime });
    if (url.pathname === '/drive/v3/about') return json(200, { user: { emailAddress: ACCOUNT } });
    if (url.pathname === '/drive/v3/files') {
      if (drive.hold !== null) await new Promise((release) => { drive.hold = release; });
      return json(200, { files: drive.files.map(described) });
    }
    const file = drive.files.find((each) => url.pathname.endsWith(`/files/${each.id}`));
    if (request.method() === 'GET' && file) return route.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: file.text });
    if (request.method() === 'POST') {
      const [, , content] = request.postData().split(/--setlist-[\w-]+/);
      const created = { id: 'sync-file', version: drive.version++, createdTime: '2026-12-15T10:00:00.000Z', text: content.split('\r\n\r\n')[1].replace(/\r\n$/, '') };
      drive.files.push(created);
      return json(200, described(created));
    }
    if (request.method() === 'PATCH' && file) {
      Object.assign(file, { text: request.postData(), version: drive.version++ });
      return json(200, described(file));
    }
    return json(404, { error: { errors: [{ reason: 'notFound' }] } });
  });
  return drive;
}

const cloudSongs = (drive) => JSON.parse(drive.files[0].text).songs;

test('the Sync section connects, syncs and disconnects', async ({ page, context }) => {
  // Rule (Where sync is offered): at an address the sign-in is not registered for (a
  // preview), the section names the app's address and offers no button.
  await test.step('at another address the section shows where sync works', async () => {
    const preview = await context.newPage();
    await preview.goto('http://127.0.0.1:4173/#/settings');
    await expect(card(preview)).toHaveText('Sync works only in the app at https://setlist.halitestudios.workers.dev.');
    await expect(card(preview).getByRole('button')).toHaveCount(0);
    await preview.close();
  });

  const drive = await fakeGoogle(page);
  await offerSlovak(page);
  await page.goto('./#/settings');

  // Rule (Connect): without a cloud the section shows the text and Connect.
  await test.step('without a cloud the section offers Connect', async () => {
    await expect(card(page)).toContainText('Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of your own Google Drive.');
    await expect(button(page, 'Connect Google Drive')).toHaveClass(/pill-button--accent/);
  });

  // Rules (Connect, Coming back from the sign-in, Sync now): the sign-in comes back to
  // Settings, the cloud is connected and a first sync runs at once.
  await test.step('Connect signs in, connects and syncs at once', async () => {
    await button(page, 'Connect Google Drive').click();
    await expect(line(page)).toHaveText('Synced. 0 changes received, 13 sent.');
    expect(new URL(page.url()).hash).toBe('#/settings');
    await expect(card(page).locator('p')).toHaveText(['Google Drive', ACCOUNT, /^Last synced today at \d\d:\d\d$/, 'Synced. 0 changes received, 13 sent.']);
    expect(cloudSongs(drive)).toHaveLength(11);
    expect(await inStore(page, 'syncBase', 'getAll')).toHaveLength(13);
  });

  // Rule (Sync now): while a sync runs the button shows it and both buttons are disabled.
  await test.step('Sync now shows that it works', async () => {
    drive.hold = true;
    await button(page, 'Sync now').click();
    await expect(card(page).getByRole('button', { name: 'Syncing…' })).toBeDisabled();
    await expect(button(page, 'Disconnect')).toBeDisabled();
    await expect(page.locator('#language-row')).toBeDisabled(); // languages.md: no change of the language meanwhile
    await expect.poll(() => typeof drive.hold).toBe('function');
    drive.hold();
    drive.hold = null;
    await expect(line(page)).toHaveText('Synced. Everything was up to date.');
    await expect(button(page, 'Sync now')).toBeEnabled();
    await expect(page.locator('#language-row')).toBeEnabled();
  });

  // languages.md: the Sync card goes on in the new language after a change.
  await test.step('Sync now works after a change of the language', async () => {
    const choose = async (name) => {
      await page.locator('#language-row').click();
      await page.locator('#language-dialog').getByRole('button', { name, exact: true }).click();
    };
    await choose('Slovenčina');
    await button(page, 'Spustiť sync').click();
    await expect(line(page)).toHaveText(/^Sync je hotový\./);
    await choose('English');
    await expect(button(page, 'Sync now')).toBeEnabled();
  });

  // Rules (Merge): a song added on another device arrives without a question.
  await test.step('a change in the cloud is received', async () => {
    const library = JSON.parse(drive.files[0].text);
    library.songs.push(A_SONG);
    drive.files[0].text = JSON.stringify(library);
    drive.files[0].version = drive.version++;
    await button(page, 'Sync now').click();
    await expect(line(page)).toHaveText('Synced. 1 change received, 0 sent.');
    expect(await inStore(page, 'songs', 'get', A_SONG.id)).toEqual(A_SONG);
  });

  // Rule (Sync now): without a sign-in in this tab, Sync now passes through the sign-in
  // and continues on its own; the answer never stays in the address.
  await test.step('Sync now passes through the sign-in', async () => {
    await page.evaluate(() => sessionStorage.removeItem('setlist.sync.google-drive'));
    await button(page, 'Sync now').click();
    await expect(line(page)).toHaveText('Synced. Everything was up to date.');
    expect(page.url()).not.toContain('access_token');
  });

  // Rule (Coming back from the sign-in): a cancelled sign-in of Sync now syncs nothing.
  await test.step('a cancelled sign-in of Sync now syncs nothing', async () => {
    await page.evaluate(() => sessionStorage.removeItem('setlist.sync.google-drive'));
    drive.signIn = 'cancel';
    await button(page, 'Sync now').click();
    await expect(line(page)).toHaveText('Sync cancelled. Nothing was changed.');
    await expect(button(page, 'Sync now')).toBeEnabled();
    drive.signIn = 'agree';
  });

  // Rule (Sync now, the failures): offline says so; refused access shows Connect again.
  await test.step('a failure says what went wrong', async () => {
    await context.setOffline(true);
    await button(page, 'Sync now').click();
    await expect(line(page)).toHaveText('You are offline. Connect to the internet and try again.');
    await expect(line(page)).toHaveClass(/sync-message--failure/);
    await context.setOffline(false);

    drive.fail = { status: 403, reason: 'insufficientPermissions' };
    await button(page, 'Sync now').click();
    await expect(line(page)).toHaveText('Google Drive refused access. Connect again.');
    await expect(button(page, 'Connect Google Drive')).toBeVisible();
  });

  // Connect again: the first sync after it finds both sides the same.
  await test.step('connect again', async () => {
    await button(page, 'Connect Google Drive').click();
    await expect(line(page)).toHaveText('Synced. Everything was up to date.');
  });

  // Rule (Reset data and samples): with a cloud connected, the question says so.
  await test.step('the Reset data question tells about the cloud', async () => {
    await page.getByRole('button', { name: 'Reset data…' }).click();
    const question = page.getByRole('dialog', { name: 'Reset data?' });
    await expect(question).toContainText('This device will also be disconnected from your cloud. The copy in your cloud stays: connect again and sync to bring it back.');
    await question.getByRole('button', { name: 'Cancel' }).click();
  });

  // Rule (Disconnect): the connection and what was remembered are forgotten, the songs stay.
  await test.step('Disconnect forgets the connection', async () => {
    await button(page, 'Disconnect').click();
    await expect(line(page)).toHaveText("Disconnected. Your copy in Google Drive stays. To remove the app's access, open your Google account's settings.");
    const link = line(page).getByRole('link', { name: "your Google account's settings" });
    await expect(link).toHaveAttribute('href', 'https://myaccount.google.com/connections');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(button(page, 'Connect Google Drive')).toBeVisible();
    expect(await inStore(page, 'syncBase', 'getAll')).toEqual([]);
    expect(await inStore(page, 'songs', 'get', A_SONG.id)).toEqual(A_SONG);
    expect(await page.evaluate(() => [localStorage.getItem('setlist.sync'), sessionStorage.getItem('setlist.sync.google-drive')])).toEqual([null, null]);
  });

  // Rule (Connect): a cancelled sign-in connects nothing.
  await test.step('a cancelled sign-in connects nothing', async () => {
    drive.signIn = 'cancel';
    await button(page, 'Connect Google Drive').click();
    await expect(line(page)).toHaveText('Not connected. You cancelled the sign-in.');
    await expect(button(page, 'Connect Google Drive')).toBeVisible();
    drive.signIn = 'agree';
  });

  // Rule (Reset data and samples): Reset data also disconnects; the cloud copy stays.
  await test.step('Reset data disconnects', async () => {
    await button(page, 'Connect Google Drive').click();
    await expect(line(page)).toHaveText('Synced. Everything was up to date.');
    await page.getByRole('button', { name: 'Reset data…' }).click();
    await page.getByRole('dialog', { name: 'Reset data?' }).getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('setlist.sync'))).toBeNull();
    expect(cloudSongs(drive)).toHaveLength(12);
  });
});

// Rules (Conflicts; UX "The conflict question and steps"): a song or setlist changed on
// this device and in the cloud asks first; Cancel changes nothing; the steps one by one
// with Back; Keep mine, Keep the cloud's and Keep both with Do the same for the
// remaining; the cloud changing while the user decides saves nothing; Escape cancels.
test('conflicts are decided one by one', async ({ page }) => {
  const drive = await fakeGoogle(page);
  await page.goto('./#/settings');
  await button(page, 'Connect Google Drive').click();
  await expect(line(page)).toHaveText('Synced. 0 changes received, 13 sent.');

  const dialog = page.locator('#sync-conflicts-dialog');
  const songs = (await inStore(page, 'songs', 'getAll')).sort((a, b) => a.title.localeCompare(b.title, 'en'));
  const [first, second] = songs;
  const [setlist] = await inStore(page, 'setlists', 'getAll');
  // Changes the cloud file as another device's sync would.
  const changeCloud = (change) => {
    const library = JSON.parse(drive.files[0].text);
    change(library);
    drive.files[0].text = JSON.stringify(library);
    drive.files[0].version = drive.version++;
  };
  const later = (seconds) => new Date(Date.now() + seconds * 1000).toISOString();
  const edit = (record, field, value, seconds) => ({ ...record, [field]: value, updatedAt: later(seconds) });

  await inStore(page, 'songs', 'put', [edit(first, 'text', 'mine\nmine', 0), edit({ ...second, transpose: 2 }, 'text', 'mine 2', 0)]);
  await inStore(page, 'setlists', 'put', [edit(setlist, 'songIds', [first.id], 0)]);
  changeCloud((library) => {
    library.songs = library.songs.map((song) => (song.id === first.id || song.id === second.id ? edit(song, 'text', 'cloud', 5) : song));
    library.setlists = library.setlists.map((each) => (each.id === setlist.id ? edit(each, 'songIds', [second.id], 5) : each));
  });

  await test.step('the summary question; Cancel changes nothing', async () => {
    await button(page, 'Sync now').click();
    await expect(dialog.getByRole('heading')).toHaveText('Changed on both sides');
    await expect(dialog).toContainText('2 songs and 1 setlist were changed on this device and in your cloud since the last sync. Decide for each which version to keep.');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await expect(card(page).getByRole('button', { name: 'Syncing…' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(line(page)).toHaveText('Sync cancelled. Nothing was changed.');
    expect((await inStore(page, 'songs', 'get', first.id)).text).toBe('mine\nmine');
    expect(cloudSongs(drive).find((song) => song.id === first.id).text).toBe('cloud');
  });

  await test.step('the steps one by one, with Back', async () => {
    await button(page, 'Sync now').click();
    await dialog.getByRole('button', { name: 'Resolve' }).click();
    await expect(dialog).toContainText('1 of 3');
    await expect(dialog.getByRole('heading')).toHaveText(`${first.title} — ${first.artist || 'Unknown artist'}`);
    await expect(dialog.getByRole('heading')).toBeFocused();
    await expect(dialog.locator('.sync-version__label')).toHaveText(['This device', 'Your cloud']);
    await expect(dialog.locator('.sync-version__details')).toHaveText([/^today \d\d:\d\d · .* · 2 lines$/, /^today \d\d:\d\d · .* · 1 line$/]);
    await expect(dialog.getByRole('button', { name: 'Back' })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Keep mine' }).click();
    await expect(dialog).toContainText('2 of 3');
    await expect(dialog.locator('.sync-version').first()).toContainText('(+2)');
    await dialog.getByRole('button', { name: 'Back' }).click();
    await expect(dialog).toContainText('1 of 3');
    await expect(dialog.getByRole('checkbox')).not.toBeChecked();
    await dialog.getByRole('button', { name: "Keep the cloud's" }).click();
    await expect(dialog).toContainText('2 of 3');
    await dialog.getByText('Do the same for the remaining 1').click();
    await dialog.getByRole('button', { name: 'Keep both' }).click();
    await expect(line(page)).toHaveText(/^Synced\. /);
    await expect(dialog).not.toBeVisible();
  });

  await test.step('the choices are applied on both sides', async () => {
    expect((await inStore(page, 'songs', 'get', first.id)).text).toBe('cloud');
    expect((await inStore(page, 'songs', 'get', second.id)).text).toBe('cloud');
    const stored = await inStore(page, 'songs', 'getAll');
    expect(stored.find((song) => song.title === `${second.title} (2)`)?.text).toBe('mine 2');
    const setlists = await inStore(page, 'setlists', 'getAll');
    expect(setlists.find((each) => each.id === setlist.id).songIds).toEqual([second.id]);
    expect(setlists.find((each) => each.name === `${setlist.name} (2)`)?.songIds).toEqual([first.id]);
    expect(cloudSongs(drive)).toHaveLength(stored.length);
  });

  await test.step('the cloud changing meanwhile saves nothing', async () => {
    await inStore(page, 'songs', 'put', [edit(await inStore(page, 'songs', 'get', first.id), 'text', 'mine again', 10)]);
    changeCloud((library) => {
      library.songs = library.songs.map((song) => (song.id === first.id ? edit(song, 'text', 'cloud again', 15) : song));
    });
    await button(page, 'Sync now').click();
    await dialog.getByRole('button', { name: 'Resolve' }).click();
    changeCloud((library) => library.songs.push(A_SONG));
    await dialog.getByRole('button', { name: 'Keep mine' }).click();
    await expect(line(page)).toHaveText('Another device synced meanwhile. Sync again.');
    await expect(line(page)).toHaveClass(/sync-message--failure/);
    expect((await inStore(page, 'songs', 'get', first.id)).text).toBe('mine again');
    expect(await inStore(page, 'songs', 'get', A_SONG.id)).toBeUndefined();
  });

  await test.step('Escape cancels', async () => {
    await button(page, 'Sync now').click();
    await dialog.getByRole('button', { name: 'Resolve' }).click();
    await expect(dialog).toContainText('1 of 1');
    await expect(dialog.getByRole('checkbox')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(line(page)).toHaveText('Sync cancelled. Nothing was changed.');
    await expect(page).toHaveURL(/#\/settings$/);
  });
});

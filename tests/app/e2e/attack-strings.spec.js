// Attack strings sweep (product spec songs.md, "Manage songs (M5)", Security): known
// attack strings saved into every field — title, artist, key, source and the text in
// `plain` and `chordpro` — show as typed on every screen that shows them: the Songs
// screen, the Song view, the edit form, the delete question and the id line; imported
// from a Setlist file (import-export.md, Security), also in a setlist's name. Nothing
// in them creates an element, opens a browser dialog or breaks the Content Security
// Policy. The only cross-screen sweep: the tasks' own attack checks stay short.

import { test, expect } from '@playwright/test';
import { ATTACK_ELEMENTS, ATTACK_FIELDS, ATTACK_ID, ATTACK_TEXTS } from '../attack-strings.js';

const field = (page, label) => page.getByLabel(label, { exact: true });
const save = (page) => page.getByRole('button', { name: 'Save' });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const idLine = (page) => page.locator('.song-form__id-line');
const row = (page) => page.locator('.song-row', { hasText: ATTACK_FIELDS.title });
const deleteQuestion = (page) => page.getByRole('dialog', { name: `Delete “${ATTACK_FIELDS.title}”?` });

// What each format shows of its text: every line of `plain`; the lyrics, chords,
// section mark, comment and chorus reference of `chordpro`.
const SHOWN = {
  plain: ATTACK_TEXTS.plain.split('\n'),
  chordpro: ['<b>Am</b>', 'C"><svg onload=alert(12)>', '<img src=x onerror=alert(11)>', '</textarea><script>alert(13)</script>',
    '<style>*{display:none}</style>&lt;i&gt;x&lt;/i&gt;', '<i>R</i>'],
};

/**
 * Watches the page from its first moment for what an attack that ran would leave:
 * a browser dialog, a CSP violation, a page error. Returns a check that none happened
 * and that no element exists now; call it on every screen, since elements vanish with it.
 */
async function watch(page) {
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.cspViolations.push(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  const dialogs = [];
  const errors = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  page.on('pageerror', (error) => errors.push(error.message));
  return async () => {
    expect(await page.locator(ATTACK_ELEMENTS).count(), 'no element made from a field').toBe(0);
    expect(dialogs, 'no browser dialog').toEqual([]);
    expect(await page.evaluate(() => window.cspViolations), 'no CSP violation').toEqual([]);
    expect(errors, 'no page error').toEqual([]);
  };
}

// The Song view shows every field as typed (the key only while it is not empty).
async function expectSongView(page, format, check) {
  await expect(page.locator('.song-header h1')).toHaveText(ATTACK_FIELDS.title);
  await expect(page.locator('.song-header__artist')).toHaveText(ATTACK_FIELDS.artist);
  await expect(page.locator('.song-header .key-chip')).toHaveText(`${ATTACK_FIELDS.key}▾`); // the Transpose button (T-100)
  await expect(page.locator('.song-source')).toHaveText(`Source: ${ATTACK_FIELDS.source}`);
  const sheet = page.locator(format === 'chordpro' ? '.chordpro-sheet' : '.song-sheet');
  for (const shown of SHOWN[format]) await expect(sheet).toContainText(shown);
  await check();
}

// The edit form holds every field exactly as saved; the delete question names the
// title as typed; Cancel keeps the form.
async function expectEditForm(page, text, check) {
  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();
  for (const [label, name] of [['Title', 'title'], ['Artist', 'artist'], ['Key', 'key'], ['Source', 'source']]) {
    await expect(field(page, label)).toHaveValue(ATTACK_FIELDS[name]);
  }
  await expect(field(page, 'Text')).toHaveValue(text);
  await check();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await expect(deleteQuestion(page)).toBeVisible();
  await check();
  await deleteQuestion(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(deleteQuestion(page)).toBeHidden();
}

// Rule (Security): typed into the form and saved, every field shows as text in the
// Song view, the Songs screen, the edit form and the delete question — after a reload
// too, so the values come back from storage unchanged.
for (const format of ['plain', 'chordpro']) {
  test(`attack strings typed into a ${format} song show as text everywhere`, async ({ page }) => {
    const check = await watch(page);
    await page.goto('./#/new');
    await field(page, 'Title').fill(ATTACK_FIELDS.title);
    await field(page, 'Artist').fill(ATTACK_FIELDS.artist);
    await field(page, 'Key').fill(ATTACK_FIELDS.key);
    if (format === 'chordpro') await page.getByRole('radio', { name: 'ChordPro' }).check();
    await field(page, 'Text').fill(ATTACK_TEXTS[format]);
    await field(page, 'Source').fill(ATTACK_FIELDS.source);
    await save(page).click();
    await expectSongView(page, format, check);

    await page.reload();
    await expectSongView(page, format, check);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(songsHeading(page)).toBeVisible();
    await expect(row(page).locator('.song-row__title')).toHaveText(ATTACK_FIELDS.title);
    await expect(row(page).locator('.song-row__artist')).toHaveText(ATTACK_FIELDS.artist);
    await expect(row(page).locator('.key-chip')).toHaveText(ATTACK_FIELDS.key);
    await check();

    await row(page).click();
    await expectEditForm(page, ATTACK_TEXTS[format], check);
    await expect(idLine(page)).toHaveText(/^ID [0-9a-f]{6} · added \d{1,2} \w{3,4} \d{4}$/);
    await check();
  });
}

// Rule (Security): a record in storage with an attack string in its id too (only a
// damaged or imported record could have one) shows as text, and its addresses still
// work: the row opens the song, the id line shows the id whole, Delete removes it.
test('a stored song with an attack string in its id shows as text and can be deleted', async ({ page }) => {
  const check = await watch(page);
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.evaluate((song) => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const request = open.result.transaction('songs', 'readwrite').objectStore('songs').put(song);
      request.onsuccess = () => { open.result.close(); resolve(); };
      request.onerror = () => reject(request.error);
    };
  }), {
    id: ATTACK_ID, ...ATTACK_FIELDS, text: ATTACK_TEXTS.chordpro, format: 'chordpro', notation: 'german',
    createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z',
  });
  await page.reload();
  await expect(page.getByText('8 songs')).toBeVisible();
  await expect(row(page).locator('.song-row__title')).toHaveText(ATTACK_FIELDS.title);

  await row(page).click();
  await expectSongView(page, 'chordpro', check);
  await expectEditForm(page, ATTACK_TEXTS.chordpro, check);
  await expect(idLine(page)).toHaveText(/^ID "><img src=x onerror=alert\(14\)> · added .+ · edited .+$/);

  await page.getByRole('button', { name: 'Delete song' }).click();
  await deleteQuestion(page).getByRole('button', { name: 'Delete' }).click();
  await expect(songsHeading(page)).toBeVisible();
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(row(page)).toHaveCount(0);
  await check();
});

// Rule (import-export.md, Security): a Setlist file full of attack strings — in every
// field, the id, a setlist's name, an unknown field and a `__proto__` key — imports as
// plain data: the result message holds only numbers, every field shows as text, and
// nothing in the file changes the page's objects. The same file with other content
// again: the conflict question shows the names as text.
test('a Setlist file with attack strings imports as text', async ({ page }) => {
  const check = await watch(page);
  await page.goto('./#/setlists');
  await expect(page.getByText('1 setlist', { exact: true })).toBeVisible();
  const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z' };
  const song = { id: ATTACK_ID, ...ATTACK_FIELDS, text: ATTACK_TEXTS.chordpro, format: 'chordpro', notation: 'german', ...times };
  // Written as text, so the `__proto__` key is in the file as JSON.parse reads it.
  const text = `{"app": "setlist", "fileVersion": 1, "__proto__": {"polluted": "file"}, "songs": [${JSON.stringify({ ...song, [ATTACK_FIELDS.title]: ATTACK_FIELDS.artist }).slice(0, -1)}, "__proto__": {"polluted": "song"}}],
    "setlists": [${JSON.stringify({ id: ATTACK_ID, name: ATTACK_FIELDS.title, songIds: [ATTACK_ID], ...times })}]}`;
  const choosing = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  await (await choosing).setFiles({ name: ATTACK_FIELDS.title, mimeType: 'application/json', buffer: Buffer.from(text) });
  const result = page.getByRole('dialog', { name: 'Import done' });
  await expect(result.locator('p')).toHaveText(['Added: 1 song, 1 setlist.']);
  await check();
  await result.getByRole('button', { name: 'Close' }).click();
  expect(await page.evaluate(() => ({}).polluted)).toBeUndefined();

  const setlistRow = page.locator('.setlist-row', { hasText: ATTACK_FIELDS.title });
  await expect(setlistRow).toBeVisible();
  await check();
  await setlistRow.click();
  await expect(page.getByRole('heading', { name: ATTACK_FIELDS.title })).toBeVisible();
  await expect(row(page).locator('.song-row__title')).toHaveText(ATTACK_FIELDS.title);
  await check();
  await row(page).click();
  await expectSongView(page, 'chordpro', check);

  await page.goto('./#/setlists');
  const changed = JSON.stringify({
    app: 'setlist', fileVersion: 1, songs: [{ ...song, text: 'other' }], setlists: [{ id: ATTACK_ID, name: ATTACK_FIELDS.title, songIds: [], ...times }],
  });
  const choosingAgain = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  await (await choosingAgain).setFiles({ name: ATTACK_FIELDS.title, mimeType: 'application/json', buffer: Buffer.from(changed) });
  const question = page.getByRole('dialog', { name: 'Some items differ from yours' });
  await expect(question.locator('li')).toHaveText([`${ATTACK_FIELDS.title} — ${ATTACK_FIELDS.artist}`, `${ATTACK_FIELDS.title} (setlist)`]);
  await check();
  await question.getByRole('button', { name: 'Cancel' }).click();
  expect(await page.evaluate(() => ({}).polluted)).toBeUndefined();
});

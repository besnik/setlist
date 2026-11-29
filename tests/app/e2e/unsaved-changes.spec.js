// Unsaved changes (product spec songs.md, "Manage songs (M5)": Unsaved changes): with
// changes, leaving the song form by Cancel, Escape, Back (also the Android back
// gesture, which is the same history step), a typed address or a reload asks first;
// Keep editing keeps the form and its address, Discard goes where the user was going.
// Without changes nothing asks. Back while a dialog is open closes it first.

import { test, expect } from '@playwright/test';

const GRACE = 'sample-amazing-grace';
const field = (page, label) => page.getByLabel(label, { exact: true });
const question = (page) => page.getByRole('dialog', { name: 'Discard changes?' });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const newHeading = (page) => page.getByRole('heading', { name: 'New song' });
const hash = (page) => page.evaluate(() => location.hash);
const storedSongs = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('setlist');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const request = open.result.transaction('songs').objectStore('songs').getAll();
    request.onsuccess = () => { open.result.close(); resolve(request.result); };
  };
}));

// Opens the add form from the Songs screen.
async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(newHeading(page)).toBeVisible();
}

// The ways out of the form; each leads to the Songs screen from the add form opened from it.
const WAYS_OUT = [
  ['Cancel', (page) => page.getByRole('button', { name: 'Cancel' }).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['Back', (page) => page.goBack()],
  // A goto in the loaded app only changes the hash: a new history entry without state.
  ['a typed address', (page) => page.goto('./#/')],
];

// Rule: given no unsaved changes, leaving asks nothing — also after typing and
// removing the same text.
for (const [name, leave] of WAYS_OUT) {
  test(`without changes, ${name} leaves the form without asking`, async ({ page }) => {
    await openNewForm(page);
    await field(page, 'Title').fill('Draft');
    await field(page, 'Title').fill('');
    await leave(page);
    await expect(songsHeading(page)).toBeVisible();
    await expect(question(page)).toHaveCount(0);
  });
}

// Rule: given unsaved changes, every way out asks; Keep editing keeps the form as it
// was with the form's address; Discard then goes where the user was going, unsaved.
for (const [name, leave] of WAYS_OUT) {
  test(`with changes, ${name} asks: Keep editing stays, Discard leaves`, async ({ page }) => {
    await openNewForm(page);
    await field(page, 'Title').fill('Draft');
    await field(page, 'Text').fill('[G]la la');

    await leave(page);
    await expect(question(page)).toBeVisible();
    await expect(question(page).getByRole('button', { name: 'Keep editing' })).toBeFocused();
    expect(await hash(page)).toBe('#/new');

    await question(page).getByRole('button', { name: 'Keep editing' }).click();
    await expect(question(page)).toBeHidden();
    await expect(newHeading(page)).toBeVisible();
    await expect(field(page, 'Title')).toHaveValue('Draft');
    await expect(field(page, 'Text')).toHaveValue('[G]la la');
    expect(await hash(page)).toBe('#/new');

    await leave(page);
    await question(page).getByRole('button', { name: 'Discard' }).click();
    await expect(songsHeading(page)).toBeVisible();
    await expect(page.getByText('7 songs')).toBeVisible();
    expect(await storedSongs(page)).toHaveLength(7);
  });
}

// ui/dialogs.js, "One way to settle": the browser fires a dialog's `close` event as a
// separate task, on a slow machine well after the dialog is gone. Delayed here on
// purpose: leaving again right after Keep editing still asks (the answer did not wait
// for the event), and the late event of the first close does not settle the second
// question.
for (const [name, leave] of WAYS_OUT.filter(([name]) => name !== 'a typed address')) {
  test(`with a late close event, ${name} right after Keep editing asks again`, async ({ page }) => {
    await page.addInitScript(() => {
      window.addEventListener('close', (event) => {
        if (!event.isTrusted) return; // the delayed copy below
        event.stopImmediatePropagation();
        setTimeout(() => event.target.dispatchEvent(new Event('close')), 500);
      }, true);
    });
    await openNewForm(page);
    await field(page, 'Title').fill('Draft');

    await leave(page);
    await question(page).getByRole('button', { name: 'Keep editing' }).click();
    await leave(page);
    await expect(question(page)).toBeVisible();
    await page.waitForTimeout(600); // the first close's event arrives while the question is open
    await expect(question(page)).toBeVisible();
    await question(page).getByRole('button', { name: 'Discard' }).click();
    await expect(songsHeading(page)).toBeVisible();
  });
}

// The edit form: its changes are compared with the song it opened with; Discard via
// Back reaches the Song view, which shows the song as it was.
test('the edit form asks only after a change and Discard keeps the song', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();

  await page.keyboard.press('Escape'); // no changes: like Cancel
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}`);

  await page.getByRole('link', { name: 'Edit song' }).click();
  await page.getByRole('radio', { name: 'German — H, B' }).check();
  await page.goBack();
  await expect(question(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}/edit`);
  await question(page).getByRole('button', { name: 'Discard' }).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}`);
  expect((await storedSongs(page)).find((song) => song.id === GRACE).notation).toBe('international');
});

// Rule: given a help is open, Back closes it and then acts as Back: with changes the
// Discard question; without changes the form is left.
test('Back with a help open closes it first', async ({ page }) => {
  await openNewForm(page);
  const help = page.getByRole('dialog', { name: 'Format' });
  await page.getByRole('button', { name: 'Help: Format' }).click();
  await expect(help).toBeVisible();
  await page.goBack();
  await expect(help).toBeHidden();
  await expect(songsHeading(page)).toBeVisible();

  await page.getByRole('link', { name: 'Add song' }).click();
  await field(page, 'Artist').fill('Me');
  await page.getByRole('button', { name: 'Help: Format' }).click();
  await expect(help).toBeVisible();
  await page.goBack();
  await expect(help).toBeHidden();
  await expect(question(page)).toBeVisible();
  expect(await hash(page)).toBe('#/new');
});

// Rule: given the Discard question is open, Back (and Escape) count as Keep editing.
test('Back or Escape while the question is open keeps editing', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Title').fill('Draft');
  for (const press of [(p) => p.goBack(), (p) => p.keyboard.press('Escape')]) {
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(question(page)).toBeVisible();
    await press(page);
    await expect(question(page)).toBeHidden();
    await expect(newHeading(page)).toBeVisible();
    await expect(field(page, 'Title')).toHaveValue('Draft');
    expect(await hash(page)).toBe('#/new');
  }
  // The history is as before: one Back (with Discard) reaches the Songs screen.
  await page.goBack();
  await question(page).getByRole('button', { name: 'Discard' }).click();
  await expect(songsHeading(page)).toBeVisible();
  expect(await page.evaluate(() => history.state)).toEqual({ index: 0, from: null });
});

// Rule: given unsaved changes, reloading or closing the tab gets the browser's own
// question; without changes it does not.
test('closing the tab with changes gets the browser question', async ({ page }) => {
  await openNewForm(page);
  const asked = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    dialog.accept();
  });
  await page.getByRole('button', { name: 'Cancel' }).click(); // no changes
  await page.getByRole('link', { name: 'Add song' }).click();
  await field(page, 'Title').click();
  await page.keyboard.type('Draft'); // a real key press: browsers ask only after one
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
  await expect(newHeading(page)).toBeVisible();
  await field(page, 'Title').click();
  await page.keyboard.type('x');
  await page.keyboard.press('Backspace'); // no changes again
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
});

// Rule: the address stays the form's while it asks — also after two quick Backs,
// which reach the router as one move of two entries.
test('two quick Backs keep the form and its address', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await field(page, 'Key').fill('A');
  await page.evaluate(() => {
    history.back();
    history.back();
  });
  await expect(question(page)).toBeVisible();
  await expect.poll(() => hash(page)).toBe(`#/song/${GRACE}/edit`);
  await question(page).getByRole('button', { name: 'Keep editing' }).click();
  await expect(field(page, 'Key')).toHaveValue('A');
  expect(await hash(page)).toBe(`#/song/${GRACE}/edit`);
});

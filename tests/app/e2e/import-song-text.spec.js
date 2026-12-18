// Import file with a song text (product spec import-export.md, "Choosing the file" and
// "A song text", M202): a .cho file opens the New song form filled as by a paste, with
// its own status; Cancel asks first and goes back to the screen of Import file; Save
// adds the song. A damaged .json file is still a Setlist file. What a file is and the
// messages of a song text are unit tests (import-kind, import-message).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const field = (page, label) => page.getByLabel(label, { exact: true });
const message = (page, title) => page.getByRole('dialog', { name: title });

const SONG = '﻿{title: Morning Road}\r\n{artist: The Walkers}\r\n{key: G}\r\n\r\n{start_of_chorus}\r\n[G]La la [C]la\r\n{end_of_chorus}\r\n';

/** Chooses Import file in the More menu and gives the file chooser this file. */
async function importFile(page, name, content) {
  const choosing = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Import file' }).click();
  await (await choosing).setFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(content) });
}

test('a song text opens the New song form filled from it, and Save adds the song', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();

  await test.step('a damaged .json file is still a Setlist file', async () => {
    await importFile(page, 'backup.json', '{title: Morning Road}');
    const shown = message(page, 'Import file');
    await expect(shown.locator('p')).toHaveText(['This is not a Setlist file.']);
    await shown.getByRole('button', { name: 'Close' }).click();
  });

  await test.step('a .cho file opens the New song form, filled as by a paste', async () => {
    await importFile(page, 'morning-road.cho', SONG);
    await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
    await expect(field(page, 'Title')).toHaveValue('Morning Road');
    await expect(field(page, 'Artist')).toHaveValue('The Walkers');
    await expect(field(page, 'Key')).toHaveValue('G');
    await expect(page.getByRole('radio', { name: 'ChordPro' })).toBeChecked();
    await expect(field(page, 'Text')).toHaveValue(SONG.slice(1).replaceAll('\r\n', '\n'));
    await expect(page.getByRole('status')).toHaveText('Text from the file. Filled in: Title, Artist, Key, Format.');
    await expect(page.getByRole('button', { name: 'Paste again' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo paste' })).toHaveCount(0);
  });

  await test.step('Cancel asks first and goes back to the Songs screen', async () => {
    await page.getByRole('button', { name: 'Cancel' }).click();
    const question = message(page, 'Discard changes?');
    await question.getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByText('11 songs')).toBeVisible();
  });

  await test.step('imported again, Save adds the song', async () => {
    await importFile(page, 'morning-road.cho', SONG);
    await expect(field(page, 'Title')).toHaveValue('Morning Road');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { name: 'Morning Road' })).toBeVisible();
    const added = (await inStore(page, 'songs', 'getAll')).find((song) => song.title === 'Morning Road');
    expect(added).toMatchObject({ artist: 'The Walkers', key: 'G', format: 'chordpro', text: SONG.slice(1).replaceAll('\r\n', '\n') });
    await page.goBack();
    await expect(page.getByText('12 songs')).toBeVisible();
  });
});

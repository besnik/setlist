// The band access key and Live room in Settings (product spec live-room.md, *Band access
// key*, *Live room in Settings*; T-220): one walk through the question on the Band screen,
// what the device keeps, and Remove and Enter key in Settings, on a 320 px phone.

import { test, expect } from '@playwright/test';

test('the band access key is asked for once, kept, removed and entered again in Settings', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./#/band');
  const start = page.getByRole('button', { name: 'Start a room' });
  const question = page.getByRole('dialog', { name: 'Band access key' });
  const field = question.getByRole('textbox', { name: 'Band access key' });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  await test.step('offline nothing opens', async () => {
    await context.setOffline(true);
    await expect(page.getByText('You are offline.')).toBeVisible();
    await start.click();
    await expect(question).toBeHidden();
    await context.setOffline(false);
    await expect(page.getByText('You are offline.')).toBeHidden();
  });

  await test.step('a wrong key says only that it is invalid, and typing takes the line away', async () => {
    await start.click();
    await expect(question.getByRole('link', { name: 'Request access' })).toHaveAttribute('href', /^mailto:/);
    await field.pressSequentially('k7qf2mz');
    await expect(field).toHaveValue('K7QF-2MZ');
    await field.press('Enter');
    await expect(question.getByText('Invalid key.', { exact: true })).toBeVisible();
    await field.pressSequentially('d9xpa');
    await expect(question.getByText('Invalid key.')).toBeHidden();
    expect(await fits()).toBe(true);
    await question.getByRole('button', { name: 'Continue' }).click();
    await expect(question).toBeHidden();
  });

  await test.step('the key is kept: Start a room does not ask again', async () => {
    await expect(page.getByRole('heading', { name: 'Start a room' })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await start.click();
    await expect(page.getByRole('heading', { name: 'Start a room' })).toBeVisible();
    await expect(question).toBeHidden();
  });

  await test.step('Settings keep the nickname while typed and show the key masked', async () => {
    await page.goto('./#/settings');
    await page.getByRole('textbox', { name: 'Nickname' }).fill('Anna');
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Nickname' })).toHaveValue('Anna');
    await expect(page.getByText('K7QF-••••-••••')).toBeVisible();
    expect(await fits()).toBe(true);
  });

  await test.step('Remove asks first, then the key can be entered again', async () => {
    const remove = page.getByRole('button', { name: 'Remove', exact: true });
    await remove.click();
    const confirm = page.getByRole('dialog', { name: 'Remove the band access key?' });
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('K7QF-••••-••••')).toBeVisible();
    await remove.click();
    await confirm.getByRole('button', { name: 'Remove' }).click();
    const enter = page.getByRole('button', { name: 'Enter key' });
    await expect(enter).toBeFocused();
    await enter.click();
    await field.fill('K7QF-2MZD-9XPA');
    await question.getByRole('button', { name: 'Save key' }).click();
    await expect(page.getByText('K7QF-••••-••••')).toBeVisible();
  });
});

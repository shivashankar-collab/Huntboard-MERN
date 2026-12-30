import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const lane = (page, name) => page.getByRole('region', { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('article').first()).toBeVisible();
});

test('create, edit, move, reload, complete a follow-up, archive, restore and delete', async ({
  page,
}) => {
  await button(page, 'Add to Applied').click();
  const dialog = page.getByRole('dialog');
  await button(dialog, 'Add application').click();
  await expect(dialog.getByText('Company is required')).toBeVisible();
  await dialog.locator('[name=company]').fill('Test Orchard');
  await dialog.locator('[name=role]').fill('Test Engineer');
  await dialog.locator('[name=url]').fill('javascript:test()');
  await button(dialog, 'Add application').click();
  await expect(dialog.getByRole('alert')).toContainText('HTTPS');
  await dialog.locator('[name=url]').fill('https://example.org/job');
  await dialog.getByLabel('Follow-up date').fill('2027-03-04');
  await button(dialog, 'Add application').click();
  await expect(lane(page, 'Applied')).toContainText('Test Orchard');
  await page.getByText('Test Orchard', { exact: true }).click();
  await dialog.locator('[name=notes]').fill('Remember the portfolio');
  await button(dialog, 'Save changes').click();
  await expect(dialog).toHaveCount(0);
  const options = button(page, 'Options for Test Orchard Test Engineer');
  await options.click();
  await button(page, 'Interview').click();
  await expect(lane(page, 'Interview')).toContainText('Test Orchard');
  await page.reload();
  await expect(lane(page, 'Interview')).toContainText('Test Orchard');
  await page.getByRole('button', { name: /^Follow-ups/ }).click();
  const row = page.locator('article').filter({ hasText: 'Test Orchard' });
  await button(row, 'Done').click();
  await expect(row).toHaveCount(0);
  await button(page, 'Applications').click();
  await options.click();
  await button(row, 'Archive').click();
  await expect(row).toHaveCount(0);
  await button(page, 'Archive').click();
  await button(row, 'Restore').click();
  await expect(row).toHaveCount(0);
  await button(page, 'Applications').click();
  await page.getByText('Test Orchard', { exact: true }).click();
  await expect(dialog.getByRole('textbox', { name: 'Notes', exact: true })).toHaveValue(
    'Remember the portfolio',
  );
  await button(dialog, 'Delete application').click();
  await button(dialog, 'Delete permanently').click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.locator('article')).toHaveCount(12);
});

test('drag between lanes and export a CSV', async ({ page }) => {
  const source = page.locator('article').filter({ hasText: 'GitHub' });
  await source.dragTo(lane(page, 'Offer'));
  await expect(lane(page, 'Offer')).toContainText('GitHub');
  await source.dragTo(lane(page, 'Saved'));
  await expect(lane(page, 'Saved')).toContainText('GitHub');
  const download = page.waitForEvent('download');
  await button(page, 'Export all jobs as CSV').click();
  expect((await download).suggestedFilename()).toBe('huntboard.csv');
});

test('phone layout, list, filter, search, empty state and reset', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(390);
  await button(page, 'List').click();
  await button(page, 'Filters and sorting').click();
  await page.getByLabel('Job type').selectOption('Internship');
  await button(page, 'Done').click();
  await expect(page.locator('article')).toHaveCount(1);
  await page.getByLabel('Search jobs').fill('no-match-found');
  await button(page, 'Clear search and filters').click();
  await expect(page.locator('article')).toHaveCount(12);
  await page.getByLabel('Search jobs').fill('stripe');
  await expect(page.locator('article')).toHaveCount(1);
  await page.getByText('Stripe', { exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('failed load shows a retry button and recovers', async ({ page }) => {
  await page.route('**/api/applications', (route) => route.abort(), { times: 1 });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Connection failed');
  await button(page, 'Reload').click();
  await expect(page.locator('article')).toHaveCount(12);
});

test('a stale tab can recover without overwriting another edit', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/');
  await other.getByText('Notion', { exact: true }).click();
  await page.getByText('Notion', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('Edited from first tab');
  await button(page, 'Save changes').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await other.getByRole('textbox', { name: 'Notes', exact: true }).fill('Stale draft');
  await button(other, 'Save changes').click();
  await expect(other.getByRole('alert')).toContainText('another tab');
  await button(other, 'Reload').click();
  await other.getByText('Notion', { exact: true }).click();
  await expect(other.getByRole('textbox', { name: 'Notes', exact: true })).toHaveValue(
    'Edited from first tab',
  );
  await other.close();
});

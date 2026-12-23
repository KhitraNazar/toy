import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

interface Messages {
  cms: { title: string; description: string };
  notFound: { title: string; description: string };
}

// Texts come from the catalog, not from the test: the page must render exactly what i18n provides.
const messages = JSON.parse(
  readFileSync(new URL('../messages/uk.json', import.meta.url), 'utf8'),
) as Messages;

test.describe('CMS home page', () => {
  test('/ responds 200 without a locale prefix and renders the CMS title as h1', async ({
    page,
  }) => {
    const response = await page.goto('/');

    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.cms.title);
  });

  test('/ shows the CMS description', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText(messages.cms.description, { exact: true })).toBeVisible();
  });

  test('document title is the CMS title', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(messages.cms.title);
  });
});

test.describe('not found page', () => {
  test('unknown path responds 404 with the Ukrainian not-found page', async ({ page }) => {
    const response = await page.goto('/nope');

    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.notFound.title);
    await expect(page.getByText(messages.notFound.description, { exact: true })).toBeVisible();
  });

  // Next 16 ignores metadata of not-found.tsx (notes.md, T09); the storefront sets it via a catch-all route.
  test('document title of the not-found page is notFound.title', async ({ page }) => {
    await page.goto('/nope');

    await expect(page).toHaveTitle(messages.notFound.title);
  });
});

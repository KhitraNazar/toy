import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { setMockHealth } from './mock-api';

interface Messages {
  home: {
    title: string;
    apiStatus: { ok: string; error: string };
    refresh: string;
  };
  notFound: { title: string };
}

type Locale = 'uk' | 'en';
const locales: readonly Locale[] = ['uk', 'en'];

function loadMessages(locale: Locale): Messages {
  const file = new URL(`../messages/${locale}.json`, import.meta.url);
  return JSON.parse(readFileSync(file, 'utf8')) as Messages;
}

const messages: Record<Locale, Messages> = {
  uk: loadMessages('uk'),
  en: loadMessages('en'),
};

async function expectNotFoundPage(page: Page, locale: Locale): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages[locale].notFound.title);
}

test.describe('home page per locale', () => {
  // No mock reset here: these tests do not check the status, and touching the shared mock
  // would race with the serial "API status" group running in another worker.
  for (const locale of locales) {
    test(`/${locale} renders the translated title`, async ({ page }) => {
      const response = await page.goto(`/${locale}`);

      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages[locale].home.title);
    });

    test(`/${locale} has a refresh link back to /${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`);

      const refresh = page.getByRole('link', { name: messages[locale].home.refresh, exact: true });
      await expect(refresh).toBeVisible();
      await expect(refresh).toHaveAttribute('href', `/${locale}`);
    });
  }
});

test.describe('API status is rendered per request from the health endpoint', () => {
  // All tests here switch the shared mock API, so they must not interleave.
  test.describe.configure({ mode: 'serial' });

  test.afterAll(async ({ request }) => {
    await setMockHealth(request, 'ok');
  });

  for (const locale of locales) {
    test(`/${locale} follows the mock API: 200 → ok, then 503 → error`, async ({
      page,
      request,
    }) => {
      const { ok, error } = messages[locale].home.apiStatus;
      const status = page.getByTestId('api-status');

      await setMockHealth(request, 'ok');
      await page.goto(`/${locale}`);
      await expect(status).toHaveText(ok);

      await setMockHealth(request, 'error');
      await page.reload();
      await expect(status).toHaveText(error);
    });
  }
});

test.describe('locale routing', () => {
  // Chromium sends an English Accept-Language by default; `/` must still go to the default locale `uk`.
  test.use({ locale: 'en-US' });

  test('/ redirects to /uk', async ({ page }) => {
    const response = await page.goto('/');

    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/uk');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });

  test('/ responds with a redirect whose location is /uk', async ({ request }) => {
    const response = await request.get('/', { maxRedirects: 0 });

    expect([307, 308]).toContain(response.status());
    const location = response.headers()['location'] ?? '';
    expect(new URL(location, 'http://localhost').pathname).toBe('/uk');
  });
});

test.describe('not found', () => {
  for (const locale of locales) {
    test(`/${locale}/foo returns the localized 404 page`, async ({ page }) => {
      const response = await page.goto(`/${locale}/foo`);

      expect(response?.status()).toBe(404);
      await expectNotFoundPage(page, locale);
    });

    test(`/${locale}/foo has the localized 404 document title`, async ({ page }) => {
      await page.goto(`/${locale}/foo`);

      await expect(page).toHaveTitle(messages[locale].notFound.title);
    });
  }

  test('unknown locale /de redirects to /uk/de and shows 404', async ({ page }) => {
    const response = await page.goto('/de');

    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe('/uk/de');
    await expectNotFoundPage(page, 'uk');
  });

  test('/apiary (path starting with "api") redirects to /uk/apiary and shows 404', async ({
    page,
  }) => {
    const response = await page.goto('/apiary');

    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe('/uk/apiary');
    await expectNotFoundPage(page, 'uk');
  });
});

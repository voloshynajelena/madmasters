import { test, expect } from '@playwright/test';

// Scenarios for bugs found in the 2026-11-30 audit. None of them submits a real
// order: the orders endpoint is stubbed in the browser so nothing reaches
// Firestore or Telegram.

test('robots.txt is served (public/robots.txt used to collide with app/robots.ts → 500)', async ({ request }) => {
  const res = await request.get('/robots.txt');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('Disallow: /admin/');
});

test('unknown case study is a real 404 with a way back', async ({ page }) => {
  const res = await page.goto('/work/definitely-not-a-project');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
});

test('legacy /web redirect lands on a page that exists', async ({ page }) => {
  const res = await page.goto('/web');
  expect(res?.status()).toBe(200);
  expect(new URL(page.url()).pathname).toBe('/services');
});

test('case study is server-rendered with its own title', async ({ request }) => {
  const list = await (await request.get('/api/portfolio')).json();
  const slug = list.projects[0].slug;
  const html = await (await request.get(`/work/${slug}`)).text();
  expect(html).toContain(`<title>${list.projects[0].name}`);
  expect(html).not.toContain('Loading...');
});

test('work filters match projects that carry `categories`', async ({ page, request }) => {
  const { projects } = await (await request.get('/api/portfolio')).json();
  const mobile = projects.filter((p: { categories?: string[]; category?: string }) =>
    (p.categories ?? [p.category]).includes('mobile'),
  ).length;
  test.skip(mobile === 0, 'no mobile projects in this dataset');

  await page.goto('/work');
  await page.getByRole('button', { name: /Mobile Apps/ }).click();
  await expect(page.locator('a[href^="/work/"]')).toHaveCount(mobile);
});

test('contact form shows an inline error when sending fails', async ({ page }) => {
  await page.route('**/api/orders', route => route.fulfill({ status: 500, body: '{}' }));
  await page.goto('/contact');
  await page.getByLabel('Name').fill('QA');
  await page.getByLabel('Email').fill('qa@example.com');
  await page.getByLabel('Your message').fill('Hello');
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Failed to send' })).toBeVisible();
});

test('orders API rejects malformed JSON with 400, not 500', async ({ request }) => {
  const res = await request.post('/api/orders', { data: 'not json', headers: { 'content-type': 'application/json' } });
  expect(res.status()).toBe(400);
});

test('admin APIs refuse anonymous requests', async ({ request }) => {
  for (const path of ['/api/admin/projects', '/api/admin/orders', '/api/admin/users', '/api/admin/content']) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
});

test('security headers are set', async ({ request }) => {
  const res = await request.get('/');
  expect(res.headers()['x-frame-options']).toBe('SAMEORIGIN');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
});

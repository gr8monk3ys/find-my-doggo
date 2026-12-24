import { expect, looksRight, test } from './support/board';

/** The pages anyone can open, with the sample dogs `npm run seed` puts on the board. */
const PAGES: [name: string, address: string][] = [
  ['home', '/'],
  ['dogs', '/dogs'],
  ['dogs-none', '/dogs?q=purple'],
  ['post-lost', '/post?kind=lost'],
  ['post-found', '/post?kind=found'],
  ['dog-lost', '/dogs/sample22'],
  ['dog-found', '/dogs/sample66'],
  ['dog-long-name', '/dogs/sample55'],
  ['dog-home', '/dogs/sample77'],
  ['poster', '/dogs/sample22/poster'],
  ['saw', '/dogs/sample22/saw'],
  ['message', '/dogs/sample33/message'],
  ['report', '/dogs/sample33/report'],
  ['help', '/help'],
  ['contact', '/contact'],
  ['privacy', '/privacy'],
  ['find-my-post', '/manage'],
  ['not-found', '/dogs/nothere2'],
];

for (const [name, address] of PAGES) {
  test(`${name} is laid out and accessible`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await looksRight(page, name);
  });
}

test('every link on the public pages goes somewhere', async ({ page, request, baseURL }) => {
  const seen = new Set<string>();
  const queue = PAGES.filter(([name]) => name !== 'not-found').map(([, address]) => address);
  for (const address of queue) {
    await page.goto(address);
    for (const href of await page.locator('a[href]').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href))) {
      if (href.startsWith(baseURL ?? '') && !href.includes('#')) seen.add(href);
    }
  }
  expect(seen.size).toBeGreaterThan(15);
  for (const href of seen) expect((await request.get(href)).status(), href).toBe(200);
});

test('sample dogs say so, and search engines are told to leave them', async ({ page }) => {
  await page.goto('/dogs/sample22');
  await expect(page.getByText('This is a sample, not a real dog.')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

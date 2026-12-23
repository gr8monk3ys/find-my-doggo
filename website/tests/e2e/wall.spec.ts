import { expect, test } from './support/board';

/** One screen each, sharp enough to show people. The full-page pictures are in look.spec.ts. */
const SCREENS: [name: string, address: string, width: number, height: number, from?: string][] = [
  ['wall-home', '/', 1440, 900],
  ['wall-posters', '/', 1440, 1000, 'On the wall now'],
  ['wall-dog', '/dogs/sample22', 1440, 900],
  ['wall-gone-home', '/dogs/sample77', 1440, 900],
  ['wall-phone-home', '/', 390, 844],
  ['wall-phone-posters', '/', 390, 844, 'On the wall now'],
  ['wall-phone-dog', '/dogs/sample22', 390, 844],
];

for (const [name, address, width, height, from] of SCREENS) {
  test(`${name} shows real posters`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    await page.goto(address);
    if (from) {
      const top = await page.getByRole('heading', { name: from }).evaluate((heading) => heading.getBoundingClientRect().top + scrollY - 24);
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top);
    }
    // Every photo on the screen has arrived, so no poster is a black square.
    await expect
      .poll(() =>
        page.locator('main img').evaluateAll((photos) =>
          photos
            .filter((photo) => photo.getBoundingClientRect().top < innerHeight && photo.getBoundingClientRect().bottom > 0)
            .every((photo) => (photo as HTMLImageElement).complete && (photo as HTMLImageElement).naturalWidth > 0),
        ),
      )
      .toBe(true);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `test-results/pictures/${name}.png` });
    await page.close();
  });
}

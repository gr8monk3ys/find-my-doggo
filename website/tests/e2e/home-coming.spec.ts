import { bigPhoto, expect, fillPost, emailTo, linkIn, someone, test } from './support/board';

/** Kept as a film among the pictures: it is the one moment a still can't show. */
test('the poster comes down when the dog gets home, and the news stays readable', async ({ browser }, { project }) => {
  const photo = await bigPhoto();
  const size = project.use.viewport ?? { width: 1280, height: 900 };
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: 'test-results/films', size } });
  const page = await context.newPage();
  const email = someone('film');

  await page.goto('/');
  await page.waitForTimeout(1200);
  await fillPost(page, 'lost', { looks: 'tan dog with a black mask', name: 'Clementine', email });
  await page.getByLabel('Add a photo').setInputFiles(photo);
  await expect(page.getByAltText('The photo you chose')).toBeVisible();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Post it' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('One step left: check your email');
  await page.goto(linkIn(await emailTo(email, /^Put your post/)));
  await page.getByRole('button', { name: 'Put it on the board' }).click();
  await expect(page.getByText(/^On the board until/)).toBeVisible();
  const owner = page.url();

  await page.goto('/dogs');
  await page.waitForTimeout(900);
  await page.getByRole('link', { name: 'Clementine' }).click();
  await expect(page.getByRole('button', { name: 'Tear off a tab to share this dog' })).toBeVisible();
  await page.waitForTimeout(1200);

  await page.goto(owner);
  await page.getByRole('button', { name: 'Clementine is home' }).click();
  await expect(page.locator('.ripping')).toBeAttached();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clementine is home');
  await expect(page.locator('.ripping')).toBeHidden();
  await page.waitForTimeout(1500);
  // Looking again later does not play it again.
  await page.goto('/dogs');
  await expect(page.locator('.ripping')).toHaveCount(0);

  await context.close();
  await page.video()?.saveAs(`test-results/pictures/home-coming-${project.name}.webm`);
});

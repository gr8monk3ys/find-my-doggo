import { expect, fillPost, looksRight, someone, test } from './support/board';

// The trace recorder reads the chosen photo's blob: address, which the site's own rules refuse, and `quiet` hears that.
test.use({ trace: 'off' });

test('a file too big to send says so and keeps what was typed', async ({ page }) => {
  await fillPost(page, 'lost', { looks: 'tan boxer', email: someone('big-file') });
  // Not a picture a browser can open, so it cannot be shrunk first, and bigger than the server takes in one request.
  await page.locator('input[type=file]').setInputFiles({ name: 'IMG_2041.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(6 * 1024 * 1024, 1) });
  await expect(page.getByAltText('The photo you chose')).toBeVisible();
  await page.getByRole('button', { name: 'Post it' }).click();
  await expect(page.locator('#photo-problem')).toHaveText('That photo is too big. Choose one under 4 MB.');
  await expect(page.getByLabel('What does the dog look like?')).toHaveValue('tan boxer');
  await looksRight(page, 'post-photo-too-big');
});

import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';
import sharp from 'sharp';
import { dogPicture } from '../../../scripts/lib/dog-picture.mjs';
import { OUTSIDE } from './env';

let visitors = 0;

/**
 * Every test is a different visitor, because the site limits how much one
 * visitor may do, and fails on anything the browser complains about.
 */
export const test = base.extend<{ quiet: void }>({
  extraHTTPHeaders: async ({}, provide) => {
    visitors += 1;
    await provide({ 'x-real-ip': `10.${process.pid % 250}.${visitors >> 8}.${visitors & 255}` });
  },
  quiet: [
    async ({ page }, provide) => {
      const complaints: string[] = [];
      page.on('pageerror', (error) => complaints.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' && !message.text().includes('404')) complaints.push(message.text());
      });
      await provide();
      expect(complaints, 'the browser console').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** An address nobody else in this run uses. */
export const someone = (who: string) => `${who}-${process.pid}-${(visitors += 1)}@example.com`;

interface Email {
  subject: string;
  text: string;
}

export async function emailTo(address: string, subject: RegExp): Promise<Email> {
  let found: Email | undefined;
  await expect
    .poll(async () => {
      const response = await fetch(`${OUTSIDE}/emails?to=${encodeURIComponent(address)}`);
      found = ((await response.json()) as Email[]).findLast((email) => subject.test(email.subject));
      return found?.subject;
    }, `an email to ${address} about ${subject}`)
    .toMatch(subject);
  return found as Email;
}

export const linkIn = (email: Email) => /https?:\/\/\S+/.exec(email.text)?.[0] ?? '';

/** A big photo, as phones take them: 12 megapixels, and grainy so it does not compress to nothing. */
export const bigPhoto = async () => {
  const grain = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 40 } } })
    .png()
    .toBuffer();
  const dog = dogPicture({ coat: '#d6a868', ears: 'pointed', ear: '#3a2c22', muzzle: '#3a2c22', collar: '#c8102e', wall: '#9fc4b5' });
  return {
    name: 'IMG_2041.jpg',
    mimeType: 'image/jpeg',
    buffer: await sharp(Buffer.from(dog)).resize(4000, 3000).composite([{ input: grain, blend: 'soft-light' }]).jpeg({ quality: 92 }).toBuffer(),
  };
};

export async function fillPost(page: Page, kind: 'lost' | 'found', post: { looks: string; name?: string; place?: string; email: string; secret?: string }) {
  await page.goto(`/post?kind=${kind}`);
  await page.getByLabel('What does the dog look like?').fill(post.looks);
  if (post.name) await page.getByLabel('Name', { exact: true }).fill(post.name);
  await page.getByLabel(/^Where (was it last seen|did you find it)/).fill(post.place ?? 'Echo Park Lake');
  if (post.secret) await page.getByLabel(/^One thing you will keep/).fill(post.secret);
  await page.getByLabel(/^Your email/).fill(post.email);
}

/** Writes a post, opens the link in the email and puts it up. Ends on its owner's page. */
export async function putUp(page: Page, kind: 'lost' | 'found', post: Parameters<typeof fillPost>[2]) {
  await fillPost(page, kind, post);
  await page.getByRole('button', { name: 'Post it' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('One step left: check your email');
  await page.goto(linkIn(await emailTo(post.email, /^Put your post/)));
  await page.getByRole('button', { name: 'Put it on the board' }).click();
  await expect(page.getByText(/^On the board until/)).toBeVisible();
  const publicPage = await page.getByRole('link', { name: 'See it as others do' }).getAttribute('href');
  return { owner: page.url(), post: publicPage ?? '' };
}

/** Accessibility, and the layout mistakes a screenshot would show. */
export async function looksRight(page: Page, name: string) {
  // Next swaps the title in a moment after the page itself.
  await expect(page).toHaveTitle(/Find My Doggo/);
  await page.evaluate(() => document.fonts.ready);
  // A choice that is still fading between two colours has neither colour's contrast.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)).then(() => null));
  const { violations } = await new AxeBuilder({ page }).exclude('.leaflet-container').analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`), `accessibility of ${name}`).toEqual([]);

  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) found.push(`scrolls sideways: ${root.scrollWidth} in ${root.clientWidth}`);
    for (const line of document.querySelectorAll<HTMLElement>('.lettering')) {
      const words = document.createRange();
      words.selectNodeContents(line);
      const over = words.getBoundingClientRect().width - line.getBoundingClientRect().width;
      if (over > 1) found.push(`"${line.textContent}" is ${Math.round(over)}px wider than its board`);
      // A column that grew with its letters hides the first check, so look at the paper too.
      const paper = line.closest('.board')?.getBoundingClientRect().right ?? root.clientWidth;
      const off = line.getBoundingClientRect().right - paper;
      if (off > 1) found.push(`"${line.textContent}" runs ${Math.round(off)}px off the paper`);
    }
    for (const control of document.querySelectorAll<HTMLElement>('button, .button, .field, .choice, nav a, footer li a')) {
      const { height, width } = control.getBoundingClientRect();
      if (width > 0 && height > 0 && height < 43.5 && !control.closest('.leaflet-container')) {
        found.push(`"${control.textContent?.trim().slice(0, 30)}" is only ${Math.round(height)}px tall`);
      }
    }
    return found;
  });
  expect(problems, `layout of ${name}`).toEqual([]);

  const size = page.viewportSize();
  await page.screenshot({ path: path.join('test-results/pictures', `${name}-${(size?.width ?? 0) < 600 ? 'phone' : 'computer'}.png`), fullPage: true });
}

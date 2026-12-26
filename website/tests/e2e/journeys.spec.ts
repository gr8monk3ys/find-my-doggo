import { bigPhoto, emailTo, expect, fillPost, linkIn, looksRight, putUp, someone, test } from './support/board';

test('a lost dog: post it, confirm it, and it is on the board', async ({ page, browser }, { project }) => {
  // The phone and the computer share one board, so each looks for its own dog.
  const coat = project.name === 'phone' ? 'sable' : 'golden';
  const email = someone('owner');
  await fillPost(page, 'lost', { looks: `young ${coat} shepherd`, name: 'Pixel', email, secret: 'a nick in her left ear' });
  await page.getByLabel('Add a photo').setInputFiles(await bigPhoto());
  await expect(page.getByAltText('The photo you chose')).toBeVisible();
  await page.getByRole('button', { name: 'Find on map' }).click();
  await expect(page.getByText('Move the pin if it is not quite right.')).toBeVisible();
  await page.getByText('Shy, will run').click();
  await looksRight(page, 'post-filled');
  await page.getByRole('button', { name: 'Post it' }).click();

  await expect(page.getByText(email)).toBeVisible();
  await looksRight(page, 'post-sent');
  const link = linkIn(await emailTo(email, /^Put your post about Pixel/));

  // Nobody can see it until the link in the email is used.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/dogs?q=${coat}`);
  await expect(stranger.getByText('0 dogs')).toBeVisible();

  await page.goto(link);
  await page.getByRole('button', { name: 'Put it on the board' }).click();
  await expect(page.getByText(/^On the board until/)).toBeVisible();
  await looksRight(page, 'manage-empty');

  await stranger.goto(`/dogs?q=${coat}`);
  await stranger.getByRole('link', { name: /Pixel/ }).click();
  await expect(stranger.getByRole('heading', { level: 1 })).toContainText(`young ${coat} shepherd`);
  await expect(stranger.getByText('Do not chase or call. This dog will run.')).toBeVisible();
  await expect(stranger.getByAltText(`Photo of young ${coat} shepherd`)).toBeVisible();
  // Neither the email nor what the owner kept back is anywhere in the page.
  const source = await stranger.content();
  expect(source).not.toContain(email);
  expect(source).not.toContain('a nick in her left ear');
});

test('a post with mistakes says what to fix and keeps what was typed', async ({ page }) => {
  await page.goto('/post?kind=lost');
  await page.getByLabel('Name', { exact: true }).fill('Dash');
  await page.getByLabel(/^Your email/).fill('not an email');
  await page.getByRole('button', { name: 'Post it' }).click();
  await expect(page.getByLabel('What does the dog look like?')).toBeFocused();
  await expect(page.locator('#email-problem')).toBeVisible();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Dash');
  await looksRight(page, 'post-mistakes');
});

test('when the email cannot be sent, the page does not claim it was', async ({ page }) => {
  await fillPost(page, 'lost', { looks: 'grey whippet', email: someone('refused') });
  await page.getByRole('button', { name: 'Post it' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your post is saved, but the email did not go');
  await expect(page.getByText('We sent a link to')).toHaveCount(0);
  await looksRight(page, 'sent-failed');
  const working = someone('working');
  await page.getByLabel('Your email').fill(working);
  await page.getByRole('button', { name: 'Send it again' }).click();
  await expect(page.getByText(`Sent again to ${working}.`)).toBeVisible();
  await emailTo(working, /^Put your post about/);
});

test('a wrong email can be fixed before the post goes up', async ({ page }) => {
  await fillPost(page, 'lost', { looks: 'old black labrador', name: 'Tar', email: someone('typo') });
  await page.getByRole('button', { name: 'Post it' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('One step left: check your email');
  const right = someone('right');
  await page.getByLabel('Your email').fill(right);
  await page.getByRole('button', { name: 'Send it again' }).click();
  await expect(page.getByText(`Sent again to ${right}.`)).toBeVisible();
  await emailTo(right, /^Put your post about Tar/);
});

test('search: near a place, by words, and a town with two answers', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Near').fill('Echo Park');
  await page.getByRole('button', { name: 'Show dogs' }).click();
  await expect(page.getByText(/within 25 miles, nearest first/)).toBeVisible();
  await expect(page.locator('main article').first()).toContainText('right here');
  await expect(page.locator('main article').filter({ hasText: 'Biscuit' })).toContainText(/0\.\d mi away/);
  await page.getByText('Show them on a map').click();
  await expect(page.locator('.pin').first()).toBeVisible();
  await looksRight(page, 'dogs-near-map');

  await page.getByLabel('Looks like').fill('shiny coat');
  await page.getByRole('button', { name: 'Show dogs' }).click();
  await expect(page.locator('main article')).toHaveCount(1);
  await expect(page.locator('main article')).toContainText('Oso');

  await page.goto('/dogs?near=nowhereville');
  await expect(page.getByText(/We could not find “nowhereville”/)).toBeVisible();

  await page.goto('/post?kind=lost');
  await page.getByLabel(/^Where was it/).fill('Pasadena');
  await page.getByRole('button', { name: 'Find on map' }).click();
  await page.getByRole('button', { name: /Texas/ }).click();
  await expect(page.locator('input[name="lat"]')).toHaveValue('29.6911');
});

test('use where I am fills in the place', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 34.0731, longitude: -118.2604 });
  await page.goto('/dogs/sample22/saw');
  await page.getByRole('button', { name: 'I am there now' }).click();
  await expect(page.getByLabel(/^Where did you see it/)).toHaveValue('Echo Park Lake, Echo Park');
  await page.goto('/');
  await page.getByRole('button', { name: 'Use where I am' }).click();
  await expect(page).toHaveURL(/lat=34\.073&lng=-118\.260/);
});

test('sightings and messages reach the owner, and answers go back', async ({ page, browser }) => {
  const email = someone('owner');
  const { owner, post } = await putUp(page, 'lost', { looks: 'spotted pointer', name: 'Domino', email, secret: 'one blue toenail' });

  const visitor = await (await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': '10.9.9.1' } })).newPage();
  await visitor.goto(post);
  await visitor.getByRole('link', { name: 'I saw this dog' }).click();
  await visitor.getByLabel(/^Where did you see it/).fill('Pasadena, by the station');
  await visitor.getByRole('button', { name: 'Find on map' }).click();
  await visitor.getByRole('button', { name: /California/ }).click();
  await visitor.getByLabel(/^Anything else/).fill('Trotting north, no lead');
  await visitor.getByRole('button', { name: 'Tell the owner' }).click();
  await expect(visitor.getByText('Sent to the owner.')).toBeVisible();
  await emailTo(email, /^Somebody saw Domino/);

  const finder = someone('finder');
  await visitor.goto(`${post}/message`);
  await visitor.getByLabel('Your name').fill('Ana');
  await visitor.getByLabel(/^Message/).fill('He is asleep in my kitchen.');
  await visitor.getByLabel(/^Your email/).fill(finder);
  await visitor.getByRole('button', { name: 'Send message' }).click();
  await expect(visitor.getByText('He is asleep in my kitchen.')).toBeVisible();
  await emailTo(email, /^Ana wrote about Domino/);

  await page.goto(owner);
  await expect(page.getByText('Trotting north, no lead')).toBeVisible();
  await expect(page.locator('.pin-seen')).toBeVisible();
  await looksRight(page, 'manage-busy');
  await page.getByRole('link', { name: /Ana/ }).click();
  await expect(page.getByText('one blue toenail')).toBeVisible();
  await page.getByLabel('Your answer').fill('Thank you! Does he have an odd toenail?');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'odd toenail' })).toBeVisible();
  await expect(page.getByLabel('Your answer')).toHaveValue('');
  await looksRight(page, 'talk-owner');

  await visitor.goto(linkIn(await emailTo(finder, /^An answer about Domino/)));
  await expect(visitor.getByText('Does he have an odd toenail?')).toBeVisible();
  // Neither side ever sees the other's address, or what the owner kept back.
  const source = await visitor.content();
  expect(source).not.toContain(email);
  expect(source).not.toContain('one blue toenail');
  await visitor.getByLabel('Your answer').fill('Yes, a blue one!');
  await visitor.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(visitor.getByRole('listitem').filter({ hasText: 'Yes, a blue one!' })).toBeVisible();
  await looksRight(visitor, 'talk-visitor');

  await page.reload();
  await page.getByRole('button', { name: 'Stop messages from Ana' }).click();
  await expect(page.getByText('This conversation is closed.')).toBeVisible();

  // Deleting the post also forgets the links to it that this device kept.
  await page.goto('/manage');
  await expect(page.getByRole('link', { name: 'Conversation about Domino' })).toBeVisible();
  await page.goto(owner);
  await page.getByText('Delete everything').click();
  await page.getByRole('button', { name: 'Delete it for good' }).click();
  await expect(page.getByText(/^Your post is deleted/)).toBeVisible();
  await expect(page.getByText('Yours, opened on this device')).toBeHidden();
});

test('a found dog tells the owner of one lost nearby', async ({ page }) => {
  const owner = someone('owner');
  await putUp(page, 'lost', { looks: 'curly poodle cross', name: 'Noodle', email: owner, place: 'Echo Park' });
  await putUp(page, 'found', { looks: 'curly dog, quite dirty', email: someone('finder'), place: 'Echo Park' });
  const email = await emailTo(owner, /^A dog was found near where you lost Noodle/);
  await page.goto(linkIn(email));
  await expect(page.getByRole('heading', { level: 1 })).toContainText('curly dog, quite dirty');
});

test('a stranger never sees the house number, wherever it was written', async ({ page, browser }) => {
  const owner = someone('owner');
  const { post } = await putUp(page, 'lost', { looks: 'spotted hound', name: 'Pixel', email: owner, place: 'Echo Park Ave 71418, Echo Park' });
  await putUp(page, 'found', { looks: 'spotted dog, no collar', email: someone('finder'), place: 'Echo Park Ave 71418, Echo Park' });
  expect((await emailTo(owner, /^A dog was found near where you lost Pixel/)).text).not.toContain('71418');

  const stranger = await (await browser.newContext()).newPage();
  const seen: string[] = [];
  for (const path of [post, `${post}/poster`, '/dogs', '/dogs?near=echo+park', '/']) {
    const response = await stranger.goto(path);
    seen.push((await response?.text()) ?? '', await stranger.content());
  }
  await stranger.goto(post);
  await expect(stranger.locator('meta[name="description"]')).toHaveAttribute('content', /Echo Park Ave, Echo Park\.$/);
  await looksRight(stranger, 'dog-without-house-number');
  await stranger.goto('/dogs?q=71418');
  await expect(stranger.getByText('0 dogs')).toBeVisible();
  expect(seen.join('\n')).toContain('Echo Park Ave, Echo Park');
  expect(seen.join('\n')).not.toContain('71418');
  await stranger.context().close();
});

test('change it, print it, bring it home, and delete it', async ({ page }) => {
  const { owner, post } = await putUp(page, 'lost', { looks: 'tan mutt', name: 'Waffle', email: someone('owner') });

  await page.getByRole('link', { name: 'Change the post' }).click();
  await expect(page.getByLabel('What does the dog look like?')).toHaveValue('tan mutt');
  await page.getByLabel('What does the dog look like?').fill('tan mutt with a pink nose');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(owner);

  await page.getByRole('link', { name: 'Print the poster' }).click();
  await expect(page.getByText('tan mutt with a pink nose')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Code that opens this post' })).toBeVisible();
  // One sheet of paper, whatever is on it.
  const pdf = await page.pdf({ format: 'Letter', printBackground: true, path: 'test-results/pictures/poster.pdf' });
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);

  await page.goto(owner);
  await page.getByRole('button', { name: 'Waffle is home' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Waffle is home');
  await looksRight(page, 'manage-home');
  await page.goto('/dogs?q=waffle');
  await expect(page.getByText('0 dogs')).toBeVisible();
  await page.goto(post);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Waffle is home');
  await expect(page.getByText('Thank you to everyone who looked.')).toBeVisible();
  await looksRight(page, 'dog-just-home');

  await page.goto(owner);
  await page.getByRole('button', { name: 'That was a mistake, put it back' }).click();
  await expect(page.getByText(/^On the board until/)).toBeVisible();

  await page.getByText('Delete everything').click();
  await page.getByRole('button', { name: 'Delete it for good' }).click();
  await expect(page.getByText(/^Your post is deleted/)).toBeVisible();
  expect((await page.request.get(post)).status()).toBe(404);
  expect((await page.request.get(owner)).status()).toBe(404);
});

test('a bad post is hidden after three reports until a person decides', async ({ page, browser }) => {
  const { post } = await putUp(page, 'found', { looks: 'puppies for sale', email: someone('spammer') });
  for (const address of ['10.8.0.1', '10.8.0.2', '10.8.0.3']) {
    const reporter = await (await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': address } })).newPage();
    await reporter.goto(`${post}/report`);
    await reporter.locator('.choice').first().click();
    await reporter.getByRole('button', { name: 'Report this post' }).click();
    await expect(reporter.getByText('Thank you. A person will look at this post.')).toBeVisible();
    await reporter.context().close();
  }
  expect((await page.request.get(post)).status()).toBe(404);
  const email = await emailTo('support@example.com', /^Reported post: the puppies for sale \(now hidden\)/);
  await page.goto(/https?:\/\/\S+\/review\/\S+/.exec(email.text)?.[0] ?? '');
  await looksRight(page, 'review');
  await page.getByRole('button', { name: 'Keep it on the board' }).click();
  await expect(page.getByText('It is on the board now.')).toBeVisible();
  expect((await page.request.get(post)).status()).toBe(200);
  await page.getByRole('button', { name: 'Take it down for good' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This post is gone');
});

test('a lost link can be emailed again, and this phone remembers it', async ({ page }) => {
  const email = someone('owner');
  await putUp(page, 'lost', { looks: 'grey lurcher', name: 'Fig', email });
  await page.goto('/manage');
  await expect(page.getByRole('link', { name: /Fig/ })).toBeVisible();
  await page.getByLabel('The email you posted with').fill(email);
  await page.getByRole('button', { name: 'Email me my links' }).click();
  await expect(page.getByText(/their links are on the way/)).toBeVisible();
  await page.goto(linkIn(await emailTo(email, /^Your posts on Find My Doggo/)));
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Fig');
});

test('contact reaches a person, and old addresses still work', async ({ page }) => {
  await page.goto('/contact');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByLabel(/email/i).fill(someone('sam'));
  await page.getByLabel(/message|say/i).fill('Could you add a Spanish version?');
  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByText('Sent. Any answer comes to your email.')).toBeVisible();
  await emailTo('support@example.com', /^Find My Doggo contact: Sam/);
  await page.goto('/report');
  await expect(page).toHaveURL(/\/post$/);
  await page.goto('/map');
  await expect(page).toHaveURL(/\/dogs$/);
});

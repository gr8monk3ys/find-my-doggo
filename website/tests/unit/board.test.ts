import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import {
  decideReport,
  editPost,
  endThread,
  managePost,
  openThread,
  resendConfirmation,
  runDailyJob,
  sendMyLinks,
  submitContact,
  submitFirstMessage,
  submitPost,
  submitReply,
  submitReport,
  submitSighting,
} from '@/lib/board';
import { db, resetDbForTests } from '@/lib/db';
import { sign } from '@/lib/links';
import { getOwnedPost, getPublicPost, possibleMatches, searchBoard } from '@/lib/posts';
import { listMessages, listSightings, listThreads } from '@/lib/threads';

interface Mail {
  to: string;
  subject: string;
  text: string;
}

let mails: Mail[] = [];
/** Every email of the test: `post` empties `mails`. */
let mailsEver: Mail[] = [];
let mailerUp = true;
/** What place search answers with. */
let places: { lat: string; lon: string; display_name: string }[] = [];

const ECHO_PARK = { lat: 34.0782, lng: -118.2606 };
const PASADENA = { lat: 34.1478, lng: -118.1445 };

beforeEach(async () => {
  process.env.DATABASE_URL = 'memory://';
  process.env.RESEND_API_KEY = 'test';
  process.env.MAIL_FROM = 'board@example.com';
  process.env.UPLOADS_DIR = './data/test-uploads';
  delete process.env.DISABLE_GEOCODING;
  mails = [];
  mailsEver = [];
  mailerUp = true;
  places = [];
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.includes('resend')) {
      if (!mailerUp) return new Response('down', { status: 500 });
      const mail = JSON.parse(String(init?.body)) as Mail;
      mails.push(mail);
      mailsEver.push(mail);
      return Response.json({ id: 'mail' });
    }
    return Response.json(places);
  });
  const database = await db();
  await database.exec('TRUNCATE posts, contacts, limits, place_cache CASCADE');
});

afterAll(resetDbForTests);

const now = () => new Date().toISOString().slice(0, 16);
const form = (fields: Record<string, string | File>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const lostBiscuit = (more: Record<string, string | File> = {}) =>
  form({
    kind: 'lost',
    name: 'Biscuit',
    looks: 'Small brown terrier',
    size: 'small',
    approach: 'shy',
    secret: 'Scar behind the left ear',
    place: '1418 Sunset Blvd, Echo Park',
    lat: String(ECHO_PARK.lat),
    lng: String(ECHO_PARK.lng),
    seenLocal: now(),
    utcOffset: '0',
    email: 'Owner@Example.com ',
    ...more,
  });

let visitors = 0;
const someone = () => `10.0.0.${(visitors += 1)}`;

/** A confirmed post, the way a person gets one. */
async function post(fields = lostBiscuit()) {
  const result = await submitPost(fields, someone());
  if (!result.ok) throw new Error(JSON.stringify(result));
  await managePost(result.id, sign('manage', result.id), 'confirm');
  mails = [];
  return result.id;
}

describe('posting', () => {
  it('waits for the email to be confirmed, then goes on the board', async () => {
    const result = await submitPost(lostBiscuit(), someone());
    expect(result).toMatchObject({ ok: true, confirmed: false });
    if (!result.ok) return;
    expect(await searchBoard()).toEqual([]);
    expect(await getPublicPost(result.id)).toBeNull();

    expect(mails).toHaveLength(1);
    expect(mails[0]?.to).toBe('owner@example.com');
    const link = /\/manage\/(\w+)\/([\w-]+)/.exec(mails[0]?.text ?? '');
    expect(await managePost(link?.[1] ?? '', link?.[2] ?? '', 'confirm')).toEqual({ ok: true });
    expect((await searchBoard()).map((dog) => dog.id)).toEqual([result.id]);
  });

  it('goes straight up when this copy of the site cannot send email', async () => {
    delete process.env.RESEND_API_KEY;
    expect(await submitPost(lostBiscuit(), someone())).toMatchObject({ ok: true, confirmed: true });
    expect(await searchBoard()).toHaveLength(1);
  });

  it('says whether the email with the link was sent', async () => {
    expect(await submitPost(lostBiscuit(), someone())).toMatchObject({ ok: true, mailed: true });
    mailerUp = false;
    expect(await submitPost(lostBiscuit(), someone())).toMatchObject({ ok: true, confirmed: false, mailed: false });
  });

  it('never shows the email, the held-back detail, the house number or the exact spot', async () => {
    const dog = await getPublicPost(await post());
    const seen = JSON.stringify(dog);
    expect(seen).not.toContain('owner@example.com');
    expect(seen).not.toContain('Scar');
    expect(seen).not.toContain('1418');
    expect(dog?.at).toEqual({ lat: 34.078, lng: -118.261 });
  });

  it.each(['Sunset Blvd 1418, Echo Park', 'Hauptstraße 1418', 'Calle Mayor 1418, 2ºB'])('hides the number after the street everywhere: %s', async (place) => {
    const lost = await post(lostBiscuit({ place }));
    expect(JSON.stringify(await getPublicPost(lost))).not.toMatch(/1418|2ºB/);
    expect(JSON.stringify(await searchBoard())).not.toMatch(/1418|2ºB/);
    // Nobody can find the house by guessing its number either.
    expect(await searchBoard({ words: '1418' })).toEqual([]);

    await post(lostBiscuit({ kind: 'found', name: '', place, email: 'finder@example.com' }));
    const match = mailsEver.find((mail) => mail.to === 'owner@example.com' && mail.subject.startsWith('A dog was found'));
    expect(match?.text).toContain('found a dog');
    expect(match?.text).not.toMatch(/ 1418|2ºB/);

    const edited = await editPost(lost, sign('manage', lost), lostBiscuit({ place }));
    expect(edited).toMatchObject({ ok: true });
    expect((await getPublicPost(lost))?.place).not.toMatch(/1418|2ºB/);
  });

  it('hides the number on posts saved before this was done', async () => {
    const id = await post();
    await (await db()).query('UPDATE posts SET place = $2 WHERE id = $1', [id, 'Sunset Blvd 1418, Echo Park']);
    expect((await getPublicPost(id))?.place).toBe('Sunset Blvd, Echo Park');
    expect((await searchBoard())[0]?.place).toBe('Sunset Blvd, Echo Park');
  });

  it('asks again when the place is only a house number', async () => {
    expect(await submitPost(lostBiscuit({ place: '1418' }), someone())).toMatchObject({
      ok: false,
      errors: { place: 'Say where: a street, park or town.' },
    });
  });

  it('says what is wrong, field by field, and saves nothing', async () => {
    const result = await submitPost(lostBiscuit({ looks: '', email: 'nope', place: '', seenLocal: '' }), someone());
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(Object.keys(result.errors ?? {}).sort()).toEqual(['email', 'looks', 'place', 'seenLocal']);
    expect(mails).toEqual([]);
  });

  it('refuses a time that has not happened', async () => {
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
    expect(await submitPost(lostBiscuit({ seenLocal: tomorrow }), someone())).toMatchObject({
      errors: { seenLocal: 'That time has not happened yet.' },
    });
  });

  it('reads the time on the clock of the person posting', async () => {
    const id = await post(lostBiscuit({ seenLocal: '2026-12-01T18:30', utcOffset: '-480' }));
    expect((await getPublicPost(id))?.seenAt.toISOString()).toBe('2026-12-02T02:30:00.000Z');
  });

  it('finds a pin from the words when none was placed', async () => {
    places = [{ lat: '34.07', lon: '-118.26', display_name: 'Echo Park, Los Angeles' }];
    const fields = lostBiscuit();
    fields.delete('lat');
    fields.delete('lng');
    expect((await getPublicPost(await post(fields)))?.at).toEqual({ lat: 34.07, lng: -118.26 });
  });

  it('lets a mistyped address be fixed until the post is confirmed, and not after', async () => {
    const result = await submitPost(lostBiscuit({ email: 'typo@example.com' }), someone());
    if (!result.ok) throw new Error('not posted');
    expect(await resendConfirmation(result.id, 'wrong', form({ email: 'right@example.com' }))).toMatchObject({ ok: false });
    expect(await resendConfirmation(result.id, result.draft, form({ email: 'right@example.com' }))).toMatchObject({ ok: true });
    expect(mails.at(-1)?.to).toBe('right@example.com');
    await managePost(result.id, sign('manage', result.id), 'confirm');
    expect(await resendConfirmation(result.id, result.draft, form({ email: 'thief@example.com' }))).toMatchObject({ ok: false });
  });

  it('stops one visitor after five posts in an hour', async () => {
    const who = someone();
    for (let i = 0; i < 5; i += 1) expect((await submitPost(lostBiscuit(), who)).ok).toBe(true);
    expect(await submitPost(lostBiscuit(), who)).toMatchObject({ ok: false });
    expect((await submitPost(lostBiscuit(), someone())).ok).toBe(true);
  });

  it('ignores a form filled in by a program', async () => {
    expect((await submitPost(lostBiscuit({ website: 'http://spam.example' }), someone())).ok).toBe(false);
  });
});

describe('photos', () => {
  const picture = (options: { width: number; height: number }) =>
    sharp({ create: { ...options, channels: 3, background: '#884400' } });

  it('shrinks a photo and removes where it was taken', async () => {
    const bytes = await picture({ width: 3000, height: 2000 })
      .withExif({ IFD3: { GPSLatitude: '34/1 4/1 41/1', GPSLatitudeRef: 'N' } })
      .jpeg()
      .toBuffer();
    expect((await sharp(bytes).metadata()).exif).toBeDefined();
    const id = await post(lostBiscuit({ photo: new File([new Uint8Array(bytes)], 'dog.jpg', { type: 'image/jpeg' }) }));
    const url = (await getPublicPost(id))?.photoUrl ?? '';
    expect(url).toMatch(/^\/uploads\/[\w-]+\.jpg$/);
    const saved = await sharp(`./data/test-uploads/${url.split('/').pop()}`).metadata();
    expect(saved).toMatchObject({ width: 1400, height: 933, format: 'jpeg' });
    expect(saved.exif).toBeUndefined();
  });

  it('refuses a file that only says it is a photo', async () => {
    const fake = new File(['<script>alert(1)</script>'], 'dog.jpg', { type: 'image/jpeg' });
    expect(await submitPost(lostBiscuit({ photo: fake }), someone())).toMatchObject({
      errors: { photo: 'That file is not a photo we can open. Use a JPEG, PNG or WebP.' },
    });
  });
});

describe('the board', () => {
  it('puts the nearest first and leaves out what is too far', async () => {
    const far = await post(lostBiscuit({ name: 'Far', lat: String(PASADENA.lat), lng: String(PASADENA.lng) }));
    const near = await post(lostBiscuit({ name: 'Near' }));
    const found = await searchBoard({ near: ECHO_PARK, miles: 25 });
    expect(found.map((dog) => dog.id)).toEqual([near, far]);
    expect(found[1]?.miles).toBeGreaterThan(7);
    expect(found[1]?.miles).toBeLessThan(9);
    expect((await searchBoard({ near: ECHO_PARK, miles: 2 })).map((dog) => dog.id)).toEqual([near]);
  });

  it('matches every word, in any part of the post', async () => {
    const id = await post(lostBiscuit({ wearing: 'Red collar' }));
    expect((await searchBoard({ words: 'red TERRIER' })).map((dog) => dog.id)).toEqual([id]);
    expect(await searchBoard({ words: 'red poodle' })).toEqual([]);
    expect(await searchBoard({ words: '%' })).toEqual([]);
  });

  it('shows lost or found on its own', async () => {
    await post();
    expect(await searchBoard({ kind: 'found' })).toEqual([]);
    expect(await searchBoard({ kind: 'lost' })).toHaveLength(1);
  });
});

describe('matching lost and found', () => {
  it('tells the owner when a dog like theirs is found nearby', async () => {
    const lost = await post();
    const result = await submitPost(
      lostBiscuit({ kind: 'found', name: '', looks: 'Scruffy brown dog', email: 'finder@example.com' }),
      someone(),
    );
    if (!result.ok) throw new Error('not posted');
    expect(mails.map((mail) => mail.to)).toEqual(['finder@example.com']);
    await managePost(result.id, sign('manage', result.id), 'confirm');
    expect(mails.map((mail) => mail.to)).toEqual(['finder@example.com', 'owner@example.com']);
    expect(mails[1]?.text).toContain(`/dogs/${result.id}`);
    expect(mails[1]?.text).not.toContain('finder@example.com');
    const dog = await getPublicPost(result.id);
    expect(dog && (await possibleMatches(dog)).map((match) => match.id)).toEqual([lost]);
  });

  it('does not match a dog of another size, or one found before the other was lost', async () => {
    const lost = await getPublicPost(await post());
    await post(lostBiscuit({ kind: 'found', size: 'large' }));
    const lastWeek = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 16);
    await post(lostBiscuit({ kind: 'found', seenLocal: lastWeek }));
    expect(lost && (await possibleMatches(lost))).toEqual([]);
  });
});

describe('sightings', () => {
  const sighting = () => form({ place: 'Glendale Blvd', lat: '34.09', lng: '-118.25', seenLocal: now(), utcOffset: '0', note: 'Running north' });

  it('reach the owner and nobody else', async () => {
    const id = await post();
    expect(await submitSighting(id, sighting(), someone())).toEqual({ ok: true });
    expect(await listSightings(id)).toMatchObject([{ place: 'Glendale Blvd', note: 'Running north' }]);
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({ to: 'owner@example.com', subject: 'Somebody saw Biscuit' });
    expect(JSON.stringify(await getPublicPost(id))).not.toContain('Glendale');
  });

  it('are only for dogs that are still lost', async () => {
    const found = await post(lostBiscuit({ kind: 'found' }));
    expect((await submitSighting(found, sighting(), someone())).ok).toBe(false);
    const home = await post();
    await managePost(home, sign('manage', home), 'home');
    expect((await submitSighting(home, sighting(), someone())).ok).toBe(false);
  });
});

describe('conversations', () => {
  const hello = () => form({ name: 'Sam', email: 'sam@example.com', body: 'I have a small brown dog here.' });

  it('go both ways without either side seeing an email address', async () => {
    const id = await post();
    const started = await submitFirstMessage(id, hello(), someone());
    if (!started.ok) throw new Error('not sent');
    expect(mails[0]).toMatchObject({ to: 'owner@example.com', subject: 'Sam wrote about Biscuit' });
    expect(mails[0]?.text).not.toContain('sam@example.com');

    const ownerKey = sign('talk-owner', started.threadId);
    expect(mails[0]?.text).toContain(`/talk/${started.threadId}/owner/${ownerKey}`);
    expect(await submitReply(started.threadId, 'owner', ownerKey, form({ body: 'Is there a scar?' }), someone())).toEqual({ ok: true });
    expect(mails[1]).toMatchObject({ to: 'sam@example.com' });
    expect(mails[1]?.text).not.toContain('owner@example.com');
    expect((await listMessages(started.threadId)).map((message) => message.fromOwner)).toEqual([false, true]);
  });

  it('cannot be read or answered with the other side’s link', async () => {
    const started = await submitFirstMessage(await post(), hello(), someone());
    if (!started.ok) throw new Error('not sent');
    const visitorKey = sign('talk-visitor', started.threadId);
    expect(await openThread(started.threadId, 'owner', visitorKey)).toBeNull();
    expect((await submitReply(started.threadId, 'owner', visitorKey, form({ body: 'Pay me first' }), someone())).ok).toBe(false);
  });

  it('can be ended by the owner', async () => {
    const id = await post();
    const started = await submitFirstMessage(id, hello(), someone());
    if (!started.ok) throw new Error('not sent');
    await endThread(started.threadId, sign('talk-owner', started.threadId));
    const again = submitReply(started.threadId, 'visitor', sign('talk-visitor', started.threadId), form({ body: 'Hello?' }), someone());
    expect(await again).toMatchObject({ ok: false, message: 'This conversation is closed.' });
  });

  it('are kept when the email fails, and shown as new to the owner', async () => {
    const id = await post();
    mailerUp = false;
    expect((await submitFirstMessage(id, hello(), someone())).ok).toBe(true);
    expect(await listThreads(id)).toMatchObject([{ visitorName: 'Sam', unread: true }]);
  });
});

describe('looking after a post', () => {
  it('needs its own link', async () => {
    const id = await post();
    expect(await managePost(id, sign('manage', 'another'), 'delete')).toMatchObject({ ok: false });
    expect(await managePost(id, sign('talk-owner', id), 'delete')).toMatchObject({ ok: false });
    expect(await getPublicPost(id)).not.toBeNull();
  });

  it('takes a dog that is home off the board, and can put it back', async () => {
    const id = await post();
    await managePost(id, sign('manage', id), 'home');
    expect(await searchBoard()).toEqual([]);
    expect((await getPublicPost(id))?.home).toBe(true);
    await managePost(id, sign('manage', id), 'not-home');
    expect(await searchBoard()).toHaveLength(1);
  });

  it('can be changed without losing the photo or the email', async () => {
    const id = await post();
    const changed = lostBiscuit({ looks: 'Small brown terrier, limping' });
    changed.delete('email');
    changed.delete('kind');
    expect(await editPost(id, sign('manage', id), changed)).toEqual({ ok: true });
    expect(await getOwnedPost(id)).toMatchObject({ looks: 'Small brown terrier, limping', email: 'owner@example.com' });
  });

  it('deletes everything that came with it', async () => {
    const id = await post();
    await submitFirstMessage(id, form({ name: 'Sam', body: 'Hello there' }), someone());
    await managePost(id, sign('manage', id), 'delete');
    for (const table of ['posts', 'threads', 'messages']) {
      expect(await (await db()).query(`SELECT 1 FROM ${table}`), table).toEqual([]);
    }
  });

  it('emails lost links, and answers the same for an address it does not know', async () => {
    const id = await post();
    const known = await sendMyLinks(form({ email: 'owner@example.com' }), someone());
    expect(mails[0]?.text).toContain(`/manage/${id}/${sign('manage', id)}`);
    const unknown = await sendMyLinks(form({ email: 'stranger@example.com' }), someone());
    expect(unknown).toEqual(known);
    expect(mails).toHaveLength(1);
  });
});

describe('bad posts', () => {
  const report = () => form({ reason: 'scam', note: 'Asked me for a gift card' });

  it('are hidden once three different people report them', async () => {
    const id = await post();
    const same = someone();
    for (let i = 0; i < 4; i += 1) await submitReport(id, report(), same);
    expect(await getPublicPost(id)).not.toBeNull();
    await submitReport(id, report(), someone());
    await submitReport(id, report(), someone());
    expect(await getPublicPost(id)).toBeNull();
    expect(mails.at(-1)).toMatchObject({ to: 'support@lscaturchio.xyz', subject: 'Reported post: Biscuit (now hidden)' });
    expect(mails.at(-1)?.text).toContain(`/review/${id}/${sign('review', id)}`);
  });

  it('come back when we keep them, and further reports do not hide them again', async () => {
    const id = await post();
    for (let i = 0; i < 3; i += 1) await submitReport(id, report(), someone());
    expect(await decideReport(id, 'wrong', 'keep')).toMatchObject({ ok: false });
    await decideReport(id, sign('review', id), 'keep');
    await submitReport(id, report(), someone());
    expect(await getPublicPost(id)).not.toBeNull();
  });

  it('are gone when we take them down', async () => {
    const id = await post();
    await decideReport(id, sign('review', id), 'remove');
    expect(await getOwnedPost(id)).toBeNull();
  });
});

describe('the daily job', () => {
  const age = async (sql: string, id: string) => void (await (await db()).query(`UPDATE posts SET ${sql} WHERE id = $1`, [id]));

  it('reminds once, a week before a post leaves the board', async () => {
    const id = await post();
    expect(await runDailyJob()).toEqual({ reminded: 0, deleted: 0 });
    await age(`expires_at = now() + interval '6 days'`, id);
    expect(await runDailyJob()).toEqual({ reminded: 1, deleted: 0 });
    expect(mails[0]?.subject).toBe('Is Biscuit still missing?');
    expect(await runDailyJob()).toEqual({ reminded: 0, deleted: 0 });
  });

  it('deletes posts nobody confirmed, dogs long home, and posts long gone', async () => {
    const [unconfirmed, home, old, kept] = [await post(), await post(), await post(), await post()];
    await age(`confirmed_at = NULL, created_at = now() - interval '3 days'`, unconfirmed as string);
    await age(`home_at = now() - interval '15 days'`, home as string);
    await age(`expires_at = now() - interval '31 days'`, old as string);
    expect(await runDailyJob()).toMatchObject({ deleted: 3 });
    expect((await searchBoard()).map((dog) => dog.id)).toEqual([kept]);
  });

  it('is not needed for a post to leave the board', async () => {
    const id = await post();
    await age(`expires_at = now() - interval '1 minute'`, id);
    expect(await searchBoard()).toEqual([]);
    expect(await getPublicPost(id)).toBeNull();
    await managePost(id, sign('manage', id), 'renew');
    expect(await searchBoard()).toHaveLength(1);
  });
});

describe('mail', () => {
  it('stops at thirty a day for one post, and still keeps the messages', async () => {
    const id = await post();
    for (let i = 0; i < 32; i += 1) await submitFirstMessage(id, form({ name: `N${i}`, body: 'Hello there' }), someone());
    expect(mails).toHaveLength(30);
    expect(await listThreads(id)).toHaveLength(32);
  });

  it('cannot be given extra headers through a name', async () => {
    await submitFirstMessage(await post(), form({ name: 'Sam\r\nBcc: all@example.com', body: 'Hello there' }), someone());
    expect(mails[0]?.subject).not.toMatch(/[\r\n]/);
  });

  it('says so when a contact message could not be sent on', async () => {
    const message = () => form({ name: 'Sam', email: 'sam@example.com', body: 'Please help' });
    expect(await submitContact(message(), someone())).toEqual({ ok: true, delivered: true });
    mailerUp = false;
    expect(await submitContact(message(), someone())).toEqual({ ok: true, delivered: false });
  });
});

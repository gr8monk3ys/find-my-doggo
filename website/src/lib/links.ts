import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { isHostedDatabase } from './db';
import { siteUrl } from './site';

/**
 * Private links instead of accounts. A link carries an HMAC of what it opens,
 * so nothing that grants access is stored and any email can include one.
 *
 *   manage: the owner's page for a post
 *   draft:  fix a mistyped email before the post is confirmed
 *   talk:   one side of a conversation
 *   review: keep or remove a reported post
 */
type Purpose = 'manage' | 'draft' | 'talk-owner' | 'talk-visitor' | 'review';

const LOCAL_SECRET = 'local-only-not-a-secret';

function secret(): string {
  const value = process.env.LINK_SECRET?.trim();
  if (value && value.length >= 32) return value;
  if (isHostedDatabase()) {
    throw new Error('LINK_SECRET must be set to at least 32 characters when DATABASE_URL is a hosted database');
  }
  return value || LOCAL_SECRET;
}

export function sign(purpose: Purpose, id: string): string {
  return createHmac('sha256', secret()).update(`${purpose}:${id}`).digest('base64url').slice(0, 32);
}

export function verify(purpose: Purpose, id: string, signature: string): boolean {
  const expected = Buffer.from(sign(purpose, id));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** No 0/O, 1/l/I: post ids get typed in from a paper poster. */
const ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

export function newId(length = 8): string {
  return Array.from({ length }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join('');
}

export const paths = {
  post: (id: string) => `/dogs/${id}`,
  manage: (id: string) => `/manage/${id}/${sign('manage', id)}`,
  talk: (id: string, side: 'owner' | 'visitor') => `/talk/${id}/${side}/${sign(`talk-${side}`, id)}`,
  review: (id: string) => `/review/${id}/${sign('review', id)}`,
};

export function absolute(path: string): string {
  return `${siteUrl()}${path}`;
}

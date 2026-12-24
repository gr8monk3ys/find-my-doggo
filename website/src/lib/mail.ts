import { features, supportEmail } from './features';
import { allow } from './limits';
import { absolute, paths } from './links';
import type { OwnedPost, PublicPost, Thread } from './types';
import { DAYS_ON_BOARD } from './posts';
import { clock } from './when';

interface Mail {
  to: string;
  subject: string;
  lines: string[];
  replyTo?: string;
}

/** Newlines in a subject could add headers; a name can hold anything. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 150);

/**
 * The one place mail leaves from. Returns whether it was accepted, and never
 * throws: what someone wrote is already saved, and the page says what happened.
 */
async function send({ to, subject, lines, replyTo }: Mail): Promise<boolean> {
  if (!features().email) {
    console.info(`[mail] not sent, email is not set up: "${oneLine(subject)}"`);
    return false;
  }
  try {
    const response = await fetch(process.env.RESEND_URL?.trim() || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to,
        reply_to: replyTo,
        subject: oneLine(subject),
        text: lines.join('\n\n'),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error(`[mail] refused with ${response.status}: "${oneLine(subject)}"`);
    return response.ok;
  } catch (error) {
    console.error(`[mail] failed: "${oneLine(subject)}"`, error);
    return false;
  }
}

/** "Biscuit", or "the small brown terrier" when nobody knows the name. */
export function dogName(post: Pick<PublicPost, 'name' | 'looks'>): string {
  if (post.name) return post.name;
  const looks = post.looks.replace(/^(?:an?|the)\s+/i, '');
  return `the ${looks.charAt(0).toLowerCase()}${looks.slice(1)}`;
}

async function toOwner(post: OwnedPost, mail: Omit<Mail, 'to'>): Promise<boolean> {
  if (post.sample || !(await allow('mail-post', post.id))) return false;
  return send({ to: post.email, ...mail });
}

export async function mailConfirm(post: OwnedPost): Promise<boolean> {
  if (!(await allow('mail-address', post.email))) return false;
  return send({
    to: post.email,
    subject: `Put your post about ${dogName(post)} on the board`,
    lines: [
      `You wrote a post about ${dogName(post)} on Find My Doggo. Open this link and press the button to put it on the board:`,
      absolute(paths.manage(post.id)),
      'Keep this email. The same link lets you read messages, change the post, print a poster and take it down. Anyone with the link can do that, so do not share it.',
      'If this was not you, ignore this email. The post never goes up and is deleted in two days.',
    ],
  });
}

export async function mailLinks(email: string, posts: OwnedPost[]): Promise<boolean> {
  if (posts.length === 0 || !(await allow('mail-address', email))) return false;
  return send({
    to: email,
    subject: 'Your posts on Find My Doggo',
    lines: [
      'Here are the private links to your posts:',
      ...posts.map((post) => `${dogName(post)} (${post.kind})\n${absolute(paths.manage(post.id))}`),
      'If you did not ask for this, ignore it.',
    ],
  });
}

export function mailOwnerMessage(post: OwnedPost, thread: Thread, body: string): Promise<boolean> {
  return toOwner(post, {
    subject: `${thread.visitorName} wrote about ${dogName(post)}`,
    lines: [
      `${thread.visitorName} wrote:`,
      body,
      `Answer here: ${absolute(paths.talk(thread.id, 'owner'))}`,
      'They cannot see your email address. Never pay anyone, or read out a code sent to your phone, before you have seen the dog.',
    ],
  });
}

export async function mailVisitorReply(post: OwnedPost, thread: Thread, body: string): Promise<boolean> {
  if (!thread.visitorEmail || !(await allow('mail-address', thread.visitorEmail))) return false;
  return send({
    to: thread.visitorEmail,
    subject: `An answer about ${dogName(post)}`,
    lines: ['They wrote back:', body, `Answer here: ${absolute(paths.talk(thread.id, 'visitor'))}`],
  });
}

export function mailSighting(post: OwnedPost, sighting: { place: string; seenAt: Date; utcOffset: number; note: string | null }) {
  return toOwner(post, {
    subject: `Somebody saw ${dogName(post)}`,
    lines: [
      `Somebody says they saw ${dogName(post)} at ${sighting.place}, ${clock(sighting.seenAt, sighting.utcOffset)}.`,
      ...(sighting.note ? [`They added: ${sighting.note}`] : []),
      `See it on your map: ${absolute(paths.manage(post.id))}`,
      'Go quietly and do not chase. Sit or kneel, look away, and let your dog come to you.',
    ],
  });
}

/** Tells the owner of a lost dog that one has been found near where theirs went missing. */
export function mailMatch(owner: OwnedPost, found: PublicPost, miles: number): Promise<boolean> {
  return toOwner(owner, {
    subject: `A dog was found near where you lost ${dogName(owner)}`,
    lines: [
      `Somebody found a dog ${miles.toFixed(1)} miles from where ${dogName(owner)} was last seen: ${found.looks}, at ${found.place}.`,
      `Is it yours? ${absolute(paths.post(found.id))}`,
      'We compare distance, date and size only, so it may well be another dog.',
    ],
  });
}

export function mailReminder(post: OwnedPost): Promise<boolean> {
  return toOwner(post, {
    subject: `Is ${dogName(post)} still ${post.kind === 'lost' ? 'missing' : 'with you'}?`,
    lines: [
      `Your post leaves the board in a week. Posts stay up for ${DAYS_ON_BOARD} days so the board stays current.`,
      `Keep it up, or tell us the dog is home: ${absolute(paths.manage(post.id))}`,
    ],
  });
}

async function toSupport(mail: Omit<Mail, 'to'>): Promise<boolean> {
  if (!(await allow('mail-support', 'all'))) return false;
  return send({ to: supportEmail(), ...mail });
}

export function mailContact(from: { name: string; email: string; body: string }): Promise<boolean> {
  return toSupport({
    subject: `Find My Doggo contact: ${from.name}`,
    replyTo: from.email,
    lines: [`${from.name} (${from.email}) wrote:`, from.body],
  });
}

export function mailReport(post: OwnedPost, report: { reason: string; note: string | null; total: number }): Promise<boolean> {
  return toSupport({
    subject: `Reported post: ${dogName(post)}${post.hidden ? ' (now hidden)' : ''}`,
    lines: [
      `Report ${report.total} on ${absolute(paths.post(post.id))}: ${report.reason}`,
      ...(report.note ? [report.note] : []),
      post.hidden ? 'Three people have reported it, so it is hidden until you decide.' : 'It is still on the board.',
      `Keep it or take it down: ${absolute(paths.review(post.id))}`,
    ],
  });
}

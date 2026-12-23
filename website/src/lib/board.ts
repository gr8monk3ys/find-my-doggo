import { features } from './features';
import { allow } from './limits';
import { sign, verify } from './links';
import {
  mailConfirm,
  mailContact,
  mailLinks,
  mailMatch,
  mailOwnerMessage,
  mailReminder,
  mailReport,
  mailSighting,
  mailVisitorReply,
} from './mail';
import { cleanPhoto, deletePhoto, PhotoProblem, savePhoto } from './photos';
import { findPlaces } from './places';
import { roundPoint } from './place-text';
import {
  changeUnconfirmedEmail,
  confirmPost,
  createPost,
  dailyWork,
  deletePost,
  getOwnedPost,
  getPublicPost,
  keepPost,
  MATCH_MILES,
  possibleMatches,
  postsByEmail,
  renewPost,
  reportPost,
  setHome,
  updatePost,
} from './posts';
import { addMessage, addSighting, closeThread, getThread, startThread } from './threads';
import type { OwnedPost, Point, Thread } from './types';
import {
  contactSchema,
  editSchema,
  emailOnlySchema,
  type FieldErrors,
  fieldErrors,
  firstMessageSchema,
  postSchema,
  replySchema,
  REPORT_REASONS,
  reportSchema,
  sightingSchema,
} from './validation';
import { db } from './db';

/**
 * What a person can do on the board, start to finish: check the form, save,
 * then send mail. Server actions are thin wrappers over these.
 */
export type Failed = { ok: false; message: string; errors?: FieldErrors };
export type Outcome<T = object> = ({ ok: true } & T) | Failed;

const CHECK_FIELDS = 'Check the fields marked below.';
const SLOW_DOWN = 'That is a lot in one hour. Wait a while and try again.';
const GONE = 'This post is no longer on the board.';
const WRONG_LINK = 'This link does not work any more. Ask for a new one.';

const fail = (message: string, errors?: FieldErrors): Failed => ({ ok: false, message, errors });

/** A form the reader cannot see. People leave it empty; form-filling bots do not. */
const isBot = (form: FormData) => Boolean(form.get('website'));

const entries = (form: FormData) => Object.fromEntries([...form].filter(([, value]) => typeof value === 'string'));

async function readPhoto(form: FormData): Promise<{ url?: string } | Failed> {
  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) return {};
  try {
    return { url: await savePhoto(await cleanPhoto(file)) };
  } catch (error) {
    if (error instanceof PhotoProblem) return fail(CHECK_FIELDS, { photo: error.message });
    console.error('[board] photo could not be saved', error);
    return fail('The photo could not be saved. Try again, or post without it and add it later.');
  }
}

const isFailed = (value: object): value is Failed => 'ok' in value && value.ok === false;

/** No pin chosen: use the best match for the words, if there is one. */
async function locate(place: string): Promise<Point | null> {
  const [best] = (await findPlaces(place)) ?? [];
  return best ? roundPoint(best.at) : null;
}

export async function submitPost(
  form: FormData,
  who: string,
): Promise<Outcome<{ id: string; confirmed: boolean; draft: string }>> {
  if (isBot(form)) return fail('That did not work. Try again.');
  const parsed = postSchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!(await allow('post', who))) return fail(SLOW_DOWN);

  const photo = await readPhoto(form);
  if (isFailed(photo)) return photo;

  // Without a mailer nobody could ever confirm, so the post goes straight up.
  const confirmed = !features().email;
  const post = await createPost(
    { ...parsed.data, at: parsed.data.at ?? (await locate(parsed.data.place)), photoUrl: photo.url ?? null },
    { confirmed },
  );
  if (confirmed) await tellOwnersNearby(post);
  else await mailConfirm(post);
  return { ok: true, id: post.id, confirmed, draft: sign('draft', post.id) };
}

/** Sends the confirmation again, to a corrected address if one is given. */
export async function resendConfirmation(id: string, draft: string, form: FormData): Promise<Outcome<{ email: string }>> {
  if (!verify('draft', id, draft)) return fail(WRONG_LINK);
  const parsed = emailOnlySchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!(await changeUnconfirmedEmail(id, parsed.data.email))) return fail('This post is already on the board.');
  const post = await getOwnedPost(id);
  if (!post || !(await mailConfirm(post))) return fail('The email could not be sent. Try again in a few minutes.');
  return { ok: true, email: post.email };
}

/** A found dog is up: tell the owners of similar dogs lost nearby. */
async function tellOwnersNearby(found: OwnedPost): Promise<void> {
  if (found.kind !== 'found') return;
  for (const match of await possibleMatches(found, 20)) {
    const owner = await getOwnedPost(match.id);
    if (owner) await mailMatch(owner, found, match.miles ?? MATCH_MILES);
  }
}

export type ManageStep = 'confirm' | 'home' | 'not-home' | 'renew' | 'delete';

export async function managePost(id: string, signature: string, step: ManageStep): Promise<Outcome> {
  const post = verify('manage', id, signature) ? await getOwnedPost(id) : null;
  if (!post) return fail(WRONG_LINK);
  switch (step) {
    case 'confirm':
      if (await confirmPost(id)) await tellOwnersNearby(post);
      break;
    case 'home':
      await setHome(id, true);
      break;
    case 'not-home':
      await setHome(id, false);
      break;
    case 'renew':
      await renewPost(id);
      break;
    case 'delete':
      await deletePost(id);
      await deletePhoto(post.photoUrl);
      break;
  }
  return { ok: true };
}

export async function editPost(id: string, signature: string, form: FormData): Promise<Outcome> {
  const post = verify('manage', id, signature) ? await getOwnedPost(id) : null;
  if (!post) return fail(WRONG_LINK);
  const parsed = editSchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  const photo = await readPhoto(form);
  if (isFailed(photo)) return photo;
  await updatePost(id, { ...parsed.data, at: parsed.data.at ?? (await locate(parsed.data.place)) }, photo.url);
  if (photo.url) await deletePhoto(post.photoUrl);
  return { ok: true };
}

/** Always answers the same way, so it cannot be used to learn who has posted. */
export async function sendMyLinks(form: FormData, who: string): Promise<Outcome> {
  const parsed = emailOnlySchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!(await allow('links', who))) return fail(SLOW_DOWN);
  await mailLinks(parsed.data.email, await postsByEmail(parsed.data.email));
  return { ok: true };
}

export async function submitSighting(postId: string, form: FormData, who: string): Promise<Outcome> {
  if (isBot(form)) return fail('That did not work. Try again.');
  const parsed = sightingSchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  const post = (await getPublicPost(postId)) && (await getOwnedPost(postId));
  if (!post || post.home || post.kind !== 'lost') return fail(GONE);
  if (!(await allow('sighting', who))) return fail(SLOW_DOWN);
  const sighting = { ...parsed.data, at: parsed.data.at ?? (await locate(parsed.data.place)) };
  await addSighting(postId, sighting);
  await mailSighting(post, sighting);
  return { ok: true };
}

export async function submitFirstMessage(postId: string, form: FormData, who: string): Promise<Outcome<{ threadId: string }>> {
  if (isBot(form)) return fail('That did not work. Try again.');
  const parsed = firstMessageSchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  const post = (await getPublicPost(postId)) && (await getOwnedPost(postId));
  if (!post || post.home) return fail(GONE);
  if (!(await allow('message', who))) return fail(SLOW_DOWN);
  const thread = await startThread(postId, parsed.data);
  await mailOwnerMessage(post, thread, parsed.data.body);
  return { ok: true, threadId: thread.id };
}

export type Side = 'owner' | 'visitor';

export async function openThread(
  id: string,
  side: Side,
  signature: string,
): Promise<{ thread: Thread; post: OwnedPost } | null> {
  if (!verify(`talk-${side}`, id, signature)) return null;
  const thread = await getThread(id);
  const post = thread && (await getOwnedPost(thread.postId));
  return post ? { thread, post } : null;
}

export async function submitReply(id: string, side: Side, signature: string, form: FormData, who: string): Promise<Outcome> {
  const opened = await openThread(id, side, signature);
  if (!opened) return fail(WRONG_LINK);
  if (opened.thread.closed) return fail('This conversation is closed.');
  const parsed = replySchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!(await allow('message', who))) return fail(SLOW_DOWN);
  await addMessage(id, side === 'owner', parsed.data.body);
  if (side === 'owner') await mailVisitorReply(opened.post, opened.thread, parsed.data.body);
  else await mailOwnerMessage(opened.post, opened.thread, parsed.data.body);
  return { ok: true };
}

export async function endThread(id: string, signature: string): Promise<Outcome> {
  if (!(await openThread(id, 'owner', signature))) return fail(WRONG_LINK);
  await closeThread(id);
  return { ok: true };
}

export async function submitReport(postId: string, form: FormData, who: string): Promise<Outcome> {
  const parsed = reportSchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!(await getPublicPost(postId))) return fail(GONE);
  if (!(await allow('report', who))) return fail(SLOW_DOWN);
  const { total } = await reportPost(postId, { reporter: sign('review', `reporter:${postId}:${who}`), ...parsed.data });
  const post = await getOwnedPost(postId);
  if (post) await mailReport(post, { reason: REPORT_REASONS[parsed.data.reason], note: parsed.data.note, total });
  return { ok: true };
}

export async function decideReport(postId: string, signature: string, decision: 'keep' | 'remove'): Promise<Outcome> {
  if (!verify('review', postId, signature)) return fail(WRONG_LINK);
  if (decision === 'keep') await keepPost(postId);
  else await deletePhoto((await deletePost(postId))?.photoUrl ?? null);
  return { ok: true };
}

export async function submitContact(form: FormData, who: string): Promise<Outcome<{ delivered: boolean }>> {
  if (isBot(form)) return fail('That did not work. Try again.');
  const parsed = contactSchema.safeParse(entries(form));
  if (!parsed.success) return fail(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!(await allow('contact', who))) return fail(SLOW_DOWN);
  const { name, email, body } = parsed.data;
  const delivered = await mailContact(parsed.data);
  await (await db()).query('INSERT INTO contacts (name, email, body, delivered) VALUES ($1, $2, $3, $4)', [
    name,
    email,
    body,
    delivered,
  ]);
  return { ok: true, delivered };
}

/** The daily job: reminders out, old posts and their photos gone. */
export async function runDailyJob(): Promise<{ reminded: number; deleted: number }> {
  const work = await dailyWork();
  for (const post of work.toRemind) await mailReminder(post);
  for (const url of work.photosToDelete) await deletePhoto(url);
  return { reminded: work.toRemind.length, deleted: work.deleted };
}


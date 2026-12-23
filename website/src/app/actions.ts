'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  decideReport,
  editPost,
  endThread,
  type Failed,
  type ManageStep,
  managePost,
  resendConfirmation,
  sendMyLinks,
  type Side,
  submitContact,
  submitFirstMessage,
  submitPost,
  submitReply,
  submitReport,
  submitSighting,
} from '@/lib/board';
import { visitor } from '@/lib/limits';
import { paths } from '@/lib/links';

/** What a form shows after it is sent: nothing yet, a problem, or `done`. */
export type FormState = Failed | { ok: true; done: string } | null;

const who = async () => visitor(await headers());

export async function postAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await submitPost(form, await who());
  if (!result.ok) return result;
  redirect(result.confirmed ? paths.manage(result.id) : `/post/sent/${result.id}/${result.draft}`);
}

export async function resendAction(id: string, draft: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await resendConfirmation(id, draft, form);
  return result.ok ? { ok: true, done: `Sent again to ${result.email}.` } : result;
}

export async function manageAction(id: string, key: string, step: ManageStep): Promise<void> {
  const result = await managePost(id, key, step);
  if (step === 'delete' && result.ok) redirect('/manage?deleted=1');
  revalidatePath(paths.manage(id));
  redirect(paths.manage(id));
}

export async function editAction(id: string, key: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await editPost(id, key, form);
  if (!result.ok) return result;
  revalidatePath(paths.post(id));
  redirect(paths.manage(id));
}

export async function linksAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await sendMyLinks(form, await who());
  return result.ok
    ? { ok: true, done: 'If there are posts under that address, their links are on the way. Check your spam folder too.' }
    : result;
}

export async function sightingAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await submitSighting(id, form, await who());
  return result.ok ? { ok: true, done: 'Sent to the owner.' } : result;
}

export async function messageAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await submitFirstMessage(id, form, await who());
  if (!result.ok) return result;
  redirect(paths.talk(result.threadId, 'visitor'));
}

export async function replyAction(id: string, side: Side, key: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await submitReply(id, side, key, form, await who());
  if (!result.ok) return result;
  revalidatePath(paths.talk(id, side));
  return { ok: true, done: '' };
}

export async function endThreadAction(id: string, key: string): Promise<void> {
  await endThread(id, key);
  revalidatePath(paths.talk(id, 'owner'));
}

export async function reportAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await submitReport(id, form, await who());
  return result.ok ? { ok: true, done: 'Thank you. A person will look at this post.' } : result;
}

export async function reviewAction(id: string, key: string, decision: 'keep' | 'remove'): Promise<void> {
  await decideReport(id, key, decision);
  revalidatePath(paths.review(id));
}

export async function contactAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await submitContact(form, await who());
  if (!result.ok) return result;
  return {
    ok: true,
    done: result.delivered
      ? 'Sent. Any answer comes to your email.'
      : 'Saved. Email is not set up on this copy of the site, so nobody has been told yet.',
  };
}

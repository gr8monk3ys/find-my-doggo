import { z } from 'zod';
import { publicPlace, roundPoint } from './place-text';
import type { FieldErrors } from './types';

export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;

/** Empty form fields mean "not given". */
const optional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `Keep ${label} under ${max} characters.`)
    .optional()
    .transform((value) => value || null);

const required = (min: number, max: number, missing: string) =>
  z.string({ error: missing }).trim().min(min, missing).max(max, `Keep this under ${max} characters.`);

const choice = <const T extends readonly [string, ...string[]]>(values: T) =>
  z
    .enum(values)
    .or(z.literal(''))
    .optional()
    .transform((value) => (value || null) as T[number] | null);

export const emailField = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .max(254, 'That email address is too long.')
  .pipe(z.email('Enter an email address like name@example.com.'));

const optionalEmail = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  emailField.optional().transform((value) => value ?? null),
);

const NO_PLACE = 'Say where: a street, park or town.';

/** Where and when, shared by posts and sightings. */
const whereAndWhen = {
  // A bare house number leaves nothing to show, so it counts as not saying where.
  place: required(2, 120, NO_PLACE).transform(publicPlace).pipe(z.string().min(2, NO_PLACE)),
  lat: z.coerce.number().min(-90).max(90).optional().catch(undefined),
  lng: z.coerce.number().min(-180).max(180).optional().catch(undefined),
  /** From <input type="datetime-local">: the visitor's own clock, with no time zone. */
  seenLocal: z
    .string({ error: 'Say when.' })
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'Pick a date and time.'),
  utcOffset: z.coerce.number().int().min(-840).max(840).catch(0),
};

interface RawWhereAndWhen {
  lat?: number;
  lng?: number;
  seenLocal: string;
  utcOffset: number;
}

function resolveWhereAndWhen<T extends RawWhereAndWhen>(raw: T, ctx: z.RefinementCtx) {
  const { lat, lng, seenLocal, ...rest } = raw;
  const seenAt = new Date(Date.parse(`${seenLocal.slice(0, 16)}Z`) - raw.utcOffset * 60_000);
  const now = Date.now();
  if (Number.isNaN(seenAt.getTime())) {
    ctx.addIssue({ code: 'custom', path: ['seenLocal'], message: 'Pick a date and time.' });
    return z.NEVER;
  }
  // Phones' clocks disagree a little; more than that is a mistake.
  if (seenAt.getTime() > now + 10 * 60_000) {
    ctx.addIssue({ code: 'custom', path: ['seenLocal'], message: 'That time has not happened yet.' });
    return z.NEVER;
  }
  if (seenAt.getTime() < now - 365 * 24 * 60 * 60_000) {
    ctx.addIssue({ code: 'custom', path: ['seenLocal'], message: 'That is more than a year ago.' });
    return z.NEVER;
  }
  return { ...rest, seenAt, at: lat !== undefined && lng !== undefined ? roundPoint({ lat, lng }) : null };
}

const postFields = {
  name: optional(24, 'the name'),
  looks: required(3, 60, 'Say what the dog looks like, for example "small brown terrier".'),
  size: choice(['small', 'medium', 'large']),
  wearing: optional(80, 'this'),
  details: optional(1000, 'this'),
  approach: choice(['friendly', 'shy']),
  secret: optional(200, 'this'),
  ...whereAndWhen,
};

export const postSchema = z
  .object({ kind: z.enum(['lost', 'found'], { error: 'Choose lost or found.' }), email: emailField, ...postFields })
  .transform(resolveWhereAndWhen);
export type PostInput = z.output<typeof postSchema>;

export const editSchema = z.object(postFields).transform(resolveWhereAndWhen);

export const sightingSchema = z.object({ note: optional(500, 'the note'), ...whereAndWhen }).transform(resolveWhereAndWhen);
export type SightingInput = z.output<typeof sightingSchema>;

const body = required(2, 2000, 'Write a message.');

export const firstMessageSchema = z.object({
  name: required(1, 60, 'Enter your name.'),
  email: optionalEmail,
  body,
});

export const replySchema = z.object({ body });

export const REPORT_REASONS = {
  fake: 'It is not a real dog, or not their dog',
  scam: 'They asked for money or a code',
  offensive: 'The photo or words are offensive',
  private: 'It shows somebody’s private details',
  other: 'Something else',
} as const;

export const reportSchema = z.object({
  reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS], { error: 'Choose a reason.' }),
  note: optional(500, 'the note'),
});

export const contactSchema = z.object({
  name: required(1, 60, 'Enter your name.'),
  email: emailField,
  body,
});

export const emailOnlySchema = z.object({ email: emailField });

/** The first problem with each field, to show beside its input. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) out[issue.path.join('.') || 'form'] ??= issue.message;
  return out;
}

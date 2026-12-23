import { z } from 'zod';
import { isHostedDatabase } from './db';

/** What this deployment can really do. Wording that promises something checks here first. */
export function features() {
  return {
    hostedDatabase: isHostedDatabase(),
    durablePhotos: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    email: Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM),
    placeLookup: process.env.DISABLE_GEOCODING !== '1',
    dailyJob: Boolean(process.env.CRON_SECRET),
  };
}

const DEFAULT_SUPPORT_EMAIL = 'support@lscaturchio.xyz';

/** Where the contact form and reports go. A typo throws instead of losing mail. */
export function supportEmail(): string {
  const raw = process.env.SUPPORT_EMAIL?.trim();
  if (!raw) return DEFAULT_SUPPORT_EMAIL;
  if (!z.email().safeParse(raw).success) throw new Error('SUPPORT_EMAIL is set but is not an email address');
  return raw;
}

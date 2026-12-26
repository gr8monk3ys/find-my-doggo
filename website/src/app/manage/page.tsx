import type { Metadata } from 'next';
import { linksAction } from '@/app/actions';
import RememberedLinks, { ForgetPost } from '@/components/RememberedLinks';
import SimpleForm from '@/components/SimpleForm';

export const metadata: Metadata = { title: 'Find my post again' };

export default async function FindMyPost({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  return (
    <div className="page page-slim">
      {deleted && (
        <>
          <ForgetPost post={deleted} />
          <p role="status" className="mb-6 border-3 border-ink p-3 font-bold">
            Your post is deleted, with its photo, messages and sightings.
          </p>
        </>
      )}
      <h1>Find my post again</h1>
      <p className="mt-2 mb-7">
        There are no passwords here. Each post has a private link, and we can email it to you again.
      </p>
      <SimpleForm
        action={linksAction}
        submit="Email me my links"
        sending="Sending…"
        fields={[{ name: 'email', label: 'The email you posted with', type: 'email' }]}
      />
      <RememberedLinks />
    </div>
  );
}

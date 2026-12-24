import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { messageAction } from '@/app/actions';
import SimpleForm from '@/components/SimpleForm';
import { dogName } from '@/lib/mail';
import { getPublicPost } from '@/lib/posts';

export const metadata: Metadata = { title: 'Send a message', robots: { index: false } };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const post = await getPublicPost((await params).id);
  if (!post || post.home) notFound();
  const lost = post.kind === 'lost';
  return (
    <div className="page page-slim">
      <h1>{lost ? `You have ${dogName(post)}?` : `Is ${dogName(post)} yours?`}</h1>
      <p className="mt-2 mb-7">
        {lost
          ? 'Write to the owner. You both talk on a private page here, and neither of you sees the other’s email.'
          : 'Write to the person who found it. Say something that shows it is yours, like a mark that is not in the photo.'}
      </p>
      <SimpleForm
        action={messageAction.bind(null, post.id)}
        submit="Send message"
        sending="Sending…"
        fields={[
          { name: 'name', label: 'Your name', max: 60, autoComplete: 'given-name' },
          {
            name: 'body',
            label: 'Message',
            type: 'long',
            max: 2000,
            hint: lost
              ? 'Is the dog safe? Where can you meet? A public place is best.'
              : 'When and where it went missing, and how to tell it is yours.',
          },
          {
            name: 'email',
            label: 'Your email, if you want to know when they answer',
            type: 'email',
            hint: 'They will not see it. Without it, keep the page you get next.',
          },
        ]}
      />
    </div>
  );
}

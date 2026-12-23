import type { Metadata } from 'next';
import { contactAction } from '@/app/actions';
import SimpleForm from '@/components/SimpleForm';
import { supportEmail } from '@/lib/features';

export const metadata: Metadata = { title: 'Contact' };

export default function Contact() {
  return (
    <div className="page page-slim">
      <h1>Contact</h1>
      <p className="mt-2 mb-7">
        For problems with the site or a post. We cannot help look for a dog, and to reach somebody who posted one, use
        the buttons on their post. You can also write to{' '}
        <a href={`mailto:${supportEmail()}`} className="link font-bold break-all">
          {supportEmail()}
        </a>
        .
      </p>
      <SimpleForm
        action={contactAction}
        submit="Send"
        sending="Sending…"
        fields={[
          { name: 'name', label: 'Your name', max: 60, autoComplete: 'name' },
          { name: 'email', label: 'Your email', type: 'email' },
          { name: 'body', label: 'Message', type: 'long', max: 2000 },
        ]}
      />
    </div>
  );
}

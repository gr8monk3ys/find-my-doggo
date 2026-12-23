import type { Metadata } from 'next';
import Link from 'next/link';
import { DAYS_HOME, DAYS_ON_BOARD, REPORTS_TO_HIDE } from '@/lib/posts';

export const metadata: Metadata = { title: 'Privacy' };

const SECTIONS: [string, string[]][] = [
  [
    'What everyone can see',
    [
      'The post: photo, what the dog looks like, its name, when it was seen, and the area.',
      'Not your email, not the detail you kept to yourself, and not where people have seen the dog.',
      'House numbers are taken out of the place, and the pin is moved to within about 100 metres. A phone photo often holds the exact spot it was taken. We remove that.',
    ],
  ],
  [
    'What we keep, and for how long',
    [
      'Your email address, to send you messages about your post. We do not send anything else.',
      'Messages and sightings, as long as the post exists.',
      `A post leaves the board after ${DAYS_ON_BOARD} days unless you keep it up, and is deleted with everything in it 30 days later.`,
      `Once you say the dog is home, everything is deleted after ${DAYS_HOME} days. You can delete it yourself at any time from your private link.`,
      'What you write on the contact page, for 180 days.',
      'A scrambled form of your internet address, for up to a day, to stop one person flooding the board.',
    ],
  ],
  [
    'Who else handles it',
    [
      'Vercel runs the site and stores the photos, Neon stores the posts, and Resend delivers the emails.',
      'The map pictures come from OpenStreetMap, which sees your internet address and the area you look at. When you search for a place, we send OpenStreetMap the words, not who you are.',
      'There are no ads and no tracking, and we set no cookies. Private links you have opened are remembered on your own device so you can find them again.',
    ],
  ],
  [
    'Bad posts',
    [
      `Every post has a report link. When ${REPORTS_TO_HIDE} people report a post, it is hidden until a person has looked at it.`,
    ],
  ],
];

export default function Privacy() {
  return (
    <div className="page page-slim">
      <h1>Privacy</h1>
      {SECTIONS.map(([title, lines]) => (
        <section key={title} className="mt-8">
          <h2>{title}</h2>
          <ul className="mt-2 grid list-disc gap-2 pl-5">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-8">
        Questions, or want something removed?{' '}
        <Link href="/contact" className="link font-bold">
          Write to us
        </Link>
        .
      </p>
    </div>
  );
}

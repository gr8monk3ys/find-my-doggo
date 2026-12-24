import type { Metadata } from 'next';
import Link from 'next/link';
import Lettering from '@/components/Lettering';

export const metadata: Metadata = {
  title: 'What to do when a dog is lost or found',
  description: 'What to do first, in order, when you have lost your dog or found somebody else’s.',
};

const LOST = [
  ['Look at home first', 'Under decks, in sheds and garages, behind furniture. Leave a gate or door open.'],
  [
    'Go back to where you last saw your dog',
    'Search on foot, close by and then wider. Leave something you have worn at that spot.',
  ],
  [
    'Do not run after it',
    'A scared dog may run even from you. Stop, turn sideways, sit or crouch, look away, drop some food, and wait for it to come.',
  ],
  [
    'Post it here and print the poster',
    'Big letters on neon paper can be read from a car. Put them at the busiest corners near where it went missing.',
  ],
  [
    'Call every shelter and animal control office near you',
    'Give them a photo and the microchip number. Go in person if you can, and check again every day.',
  ],
  ['Check the microchip record', 'Make sure the company has the phone number you use now.'],
  ['Knock on doors', 'Ask neighbors to check yards and door cameras. Ask them to call you, not to chase.'],
  [
    'Search at dawn and dusk',
    'There is less traffic and dogs move about more. Write down every sighting: a pattern shows where to wait.',
  ],
];

const FOUND = [
  ['Go slowly', 'If it seems aggressive or badly hurt, keep back and call animal control.'],
  ['Look for a tag', 'Call the number on it.'],
  ['Get the microchip read', 'A vet, a shelter or animal control can scan it for the owner’s details.'],
  [
    'Tell the local shelter and animal control',
    'That is where the owner will call. Many places have rules about reporting a dog you found, so ask what they are.',
  ],
  ['Post it here', 'You will see who has lost a dog nearby. Keep one detail out of the post.'],
  ['Make sure it is theirs', 'Ask about the detail you left out, or for older photos of the dog.'],
];

function Steps({ steps }: { steps: string[][] }) {
  return (
    <ol className="mt-5 grid gap-5">
      {steps.map(([title, text], index) => (
        <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-3">
          <span className="font-poster text-3xl leading-none font-black" aria-hidden="true">
            {index + 1}
          </span>
          <div>
            <h3>{title}</h3>
            <p className="mt-0.5">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function Help() {
  return (
    <div className="wall">
      <h1 className="fit pt-2 font-normal">
        <Lettering text="What to do" tallest={20} /> <span className="sr-only">in order</span>
      </h1>
      <p className="mt-4 text-xl">
        <a href="#lost" className="link font-bold">
          I lost my dog
        </a>{' '}
        or{' '}
        <a href="#found" className="link font-bold">
          I found a dog
        </a>
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section id="lost" className="pinned [--tilt:-0.4deg]" aria-labelledby="lost-title">
          <div className="board board-lost p-5 sm:p-8">
            <h2 id="lost-title" className="fit mr-5 font-normal">
              <Lettering text="You lost" tallest={40} /> <Lettering text="your dog" tallest={40} />
            </h2>
            <Steps steps={LOST} />
            <Link href="/post?kind=lost" className="button mt-7">
              Post your lost dog
            </Link>
          </div>
        </section>
        <section id="found" className="pinned [--tilt:0.5deg] lg:mt-10" aria-labelledby="found-title">
          <div className="board board-found p-5 sm:p-8">
            <h2 id="found-title" className="fit mr-5 font-normal">
              <Lettering text="You found" tallest={40} /> <Lettering text="a dog" tallest={40} />
            </h2>
            <Steps steps={FOUND} />
            <Link href="/post?kind=found" className="button mt-7">
              Post the dog you found
            </Link>
          </div>
        </section>
      </div>

      <div className="page mt-10 max-w-none">
        <section aria-labelledby="scams">
          <h2 id="scams">People who say they have your dog and do not</h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5">
            <li>
              They want money first, by gift card, wire, crypto or a payment app. Do not pay before you have seen your
              dog.
            </li>
            <li>
              They say they are from a shelter and your dog is hurt. Look up the shelter’s number yourself and call it.
            </li>
            <li>They cannot send a photo, or cannot describe the detail you kept to yourself.</li>
          </ul>
        </section>

        <section className="mt-12 text-base" aria-labelledby="sources">
          <h2 id="sources">Where this advice comes from</h2>
          <ul className="mt-2">
            {[
              [
                'https://www.akc.org/expert-advice/health/dog-lost-48-hours/',
                'American Kennel Club: the first 48 hours',
              ],
              [
                'https://www.humaneworld.org/en/resources/what-do-if-you-lose-your-pet',
                'Humane World for Animals: if you lose your pet',
              ],
              [
                'https://www.maddiesfund.org/what-you-dont-know-about-lost-pets-can-hurt-them.htm',
                'Maddie’s Fund: Kat Albrecht on how lost dogs behave',
              ],
              [
                'https://www.aaha.org/resources/what-to-do-if-you-find-a-lost-pet-a-step-by-step-guide/',
                'American Animal Hospital Association: if you find a lost pet',
              ],
              ['https://consumer.ftc.gov/node/88448', 'Federal Trade Commission: people posing as animal shelters'],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} className="link inline-flex min-h-11 items-center">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

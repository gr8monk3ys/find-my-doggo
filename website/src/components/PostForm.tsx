'use client';

import Image from 'next/image';
import { type ChangeEvent, useEffect, useState } from 'react';
import type { FormState } from '@/lib/types';
import Form, { BotTrap, invalid, Label, Problem } from '@/components/Form';
import Lettering from '@/components/Lettering';
import PlaceField from '@/components/PlaceField';
import WhenField from '@/components/WhenField';
import { PHOTO_MAX_BYTES, PHOTO_TOO_BIG, shrinkPhoto } from '@/lib/shrink';
import type { Kind, OwnedPost } from '@/lib/types';

const SIZES = [
  { value: 'small', label: 'Small', hint: 'under 25 lb' },
  { value: 'medium', label: 'Medium', hint: '25 to 55 lb' },
  { value: 'large', label: 'Large', hint: 'over 55 lb' },
];

const APPROACH = [
  { value: 'friendly', label: 'Comes to people' },
  { value: 'shy', label: 'Shy, will run' },
  { value: '', label: 'Not sure' },
];

/** Writing a post is filling in its poster: the sheet at the top changes as you type. */
export default function PostForm({
  kind,
  action,
  post,
}: {
  kind: Kind;
  action: (state: FormState, form: FormData) => Promise<FormState>;
  post?: OwnedPost;
}) {
  const lost = kind === 'lost';
  const [name, setName] = useState(post?.name ?? '');
  const [looks, setLooks] = useState(post?.looks ?? '');
  const [place, setPlace] = useState(post?.place ?? '');
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState(post?.photoUrl ?? '');

  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const small = await shrinkPhoto(file);
    setPhoto(small);
    setPreview(URL.createObjectURL(small));
  }

  async function prepare(form: FormData): Promise<FormData> {
    form.delete('photo');
    if (photo) form.set('photo', photo);
    return form;
  }

  /** A request this big is refused before our code sees it, which would lose everything typed. */
  async function send(state: FormState, form: FormData): Promise<FormState> {
    if (photo && photo.size > PHOTO_MAX_BYTES) {
      return { ok: false, message: 'Check the fields marked below.', errors: { photo: PHOTO_TOO_BIG } };
    }
    return action(state, form);
  }

  return (
    <Form
      action={send}
      prepare={prepare}
      submit={post ? 'Save changes' : 'Post it'}
      sending={post ? 'Saving…' : 'Posting…'}
      className="grid gap-8"
    >
      {(state) => (
        <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr] lg:gap-14">
          <div className="pinned mx-1 mt-2 [--tilt:-0.8deg] lg:sticky lg:top-8">
            <div className={`board board-${kind} draft p-3 lg:p-4`}>
              <div aria-hidden="true" className="fit mr-5 [grid-area:kind]">
                <Lettering text={lost ? 'Lost' : 'Found'} tallest={52} />
              </div>
              <label className="block cursor-pointer [grid-area:photo] lg:mt-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus">
                {preview ? (
                  <Image
                    src={preview}
                    alt="The photo you chose"
                    width={704}
                    height={704}
                    unoptimized
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <span className="grid aspect-square w-full lg:aspect-[4/3] place-items-center border-3 border-dashed border-ink bg-paper p-4 text-center text-xl font-bold">
                    Add a photo
                  </span>
                )}
                {preview && <span className="mt-2 block text-center font-bold underline">Change the photo</span>}
                <input
                  type="file"
                  name="photo"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={choosePhoto}
                  aria-label={preview ? 'Change the photo' : 'Add a photo'}
                  {...invalid(state, 'photo')}
                />
              </label>
              <div className="[grid-area:problem]">
                <Problem state={state} name="photo" />
              </div>
              <div className="fit mt-2 [grid-area:words] lg:mt-3" aria-hidden="true">
                {name.trim() && <Lettering text={name.trim()} tallest={34} />}
                <p className="mt-2 leading-tight font-bold first-letter:uppercase">
                  {looks || 'What the dog looks like'}
                </p>
                <p className="leading-snug">{place || (lost ? 'Where it was last seen' : 'Where you found it')}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-7">
            <input type="hidden" name="kind" value={kind} />
            <BotTrap />

            <div>
              <Label htmlFor="looks" hint="The few words somebody would shout from a car: small, brown, terrier.">
                What does the dog look like?
              </Label>
              <input
                id="looks"
                name="looks"
                className="field"
                maxLength={60}
                value={looks}
                onChange={(event) => setLooks(event.target.value)}
                {...invalid(state, 'looks')}
              />
              <Problem state={state} name="looks" />
            </div>

            <div>
              <Label htmlFor="name" hint={lost ? undefined : 'Only if there is a tag. Leave it empty otherwise.'}>
                Name
              </Label>
              <input
                id="name"
                name="name"
                className="field"
                maxLength={24}
                autoComplete="off"
                value={name}
                onChange={(event) => setName(event.target.value)}
                {...invalid(state, 'name')}
              />
              <Problem state={state} name="name" />
            </div>

            <PlaceField
              state={state}
              label={lost ? 'Where was it last seen?' : 'Where did you find it?'}
              look={kind}
              start={post}
              onChange={setPlace}
            />

            <WhenField state={state} label={lost ? 'When was it last seen?' : 'When did you find it?'} start={post} />

            <fieldset>
              <legend className="mb-1.5 font-bold">Size</legend>
              <div className="grid grid-cols-3 gap-2">
                {SIZES.map((size) => (
                  <label key={size.value} className="choice flex-col">
                    <input type="radio" name="size" value={size.value} defaultChecked={post?.size === size.value} />
                    {size.label}
                    <span className="text-base font-normal">{size.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {lost && (
              <fieldset>
                <legend className="mb-1.5 font-bold">How is it with strangers?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {APPROACH.map((option) => (
                    <label key={option.value} className="choice">
                      <input
                        type="radio"
                        name="approach"
                        value={option.value}
                        defaultChecked={(post?.approach ?? '') === option.value}
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div>
              <Label htmlFor="wearing">Collar, tag or harness</Label>
              <input id="wearing" name="wearing" className="field" maxLength={80} defaultValue={post?.wearing ?? ''} />
            </div>

            <div>
              <Label
                htmlFor="details"
                hint={
                  lost
                    ? 'Marks, a limp, what it answers to.'
                    : 'Marks, how it is doing, where it is now. Leave out your address.'
                }
              >
                Anything else
              </Label>
              <textarea
                id="details"
                name="details"
                rows={4}
                className="field"
                maxLength={1000}
                defaultValue={post?.details ?? ''}
              />
            </div>

            <div>
              <Label
                htmlFor="secret"
                hint={
                  lost
                    ? 'Never shown to anyone. When somebody says they have your dog, ask them about it.'
                    : 'Never shown to anyone. When somebody says it is theirs, ask them about it.'
                }
              >
                One thing you will keep to yourself
              </Label>
              <input
                id="secret"
                name="secret"
                className="field"
                maxLength={200}
                autoComplete="off"
                placeholder="A scar behind the left ear"
                defaultValue={post?.secret ?? ''}
              />
            </div>

            {!post && (
              <div>
                <Label
                  htmlFor="email"
                  hint="Nobody on the site sees it. We use it to send you messages about this dog."
                >
                  Your email
                </Label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="field"
                  autoComplete="email"
                  inputMode="email"
                  {...invalid(state, 'email')}
                />
                <Problem state={state} name="email" />
              </div>
            )}
          </div>
        </div>
      )}
    </Form>
  );
}

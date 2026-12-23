'use client';

import { type ReactNode, startTransition, useActionState, useEffect, useRef } from 'react';
import type { FormState } from '@/lib/types';

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** aria attributes that tie an input to the problem shown under it. */
export const invalid = (state: FormState, name: string) =>
  state && !state.ok && state.errors?.[name]
    ? ({ 'aria-invalid': true, 'aria-describedby': `${name}-problem` } as const)
    : {};

export function Problem({ state, name }: { state: FormState; name: string }) {
  const text = state && !state.ok ? state.errors?.[name] : undefined;
  return text ? (
    <p id={`${name}-problem`} className="mt-1 font-bold text-alarm">
      {text}
    </p>
  ) : null;
}

export function Label({ htmlFor, children, hint }: { htmlFor: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block font-bold">
      {children}
      {hint && <span className="block text-base font-normal text-quiet">{hint}</span>}
    </label>
  );
}

/** Left empty by people, who never see it. Programs that fill in every box give themselves away. */
export function BotTrap() {
  return (
    <div className="trap" aria-hidden="true">
      <label>
        Leave this empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

/**
 * Sends a form to a server action, keeps what was typed when there is a
 * problem, and moves focus to the first field to fix.
 */
export default function Form({
  action,
  children,
  submit,
  sending,
  prepare,
  className = '',
}: {
  action: Action;
  children: (state: FormState) => ReactNode;
  submit: string;
  sending: string;
  /** Last change to the form before it goes, such as shrinking a photo. */
  prepare?: (form: FormData) => Promise<FormData>;
  className?: string;
}) {
  const [state, send, pending] = useActionState<FormState, FormData>(
    async (previous, form) => {
      try {
        return await action(previous, prepare ? await prepare(form) : form);
      } catch (error) {
        // A redirect travels as an error and must keep going.
        if (error && typeof error === 'object' && 'digest' in error) throw error;
        return { ok: false, message: 'We could not reach the site. Check your connection and try again.' };
      }
    },
    null,
  );
  const ref = useRef<HTMLFormElement>(null);
  // Finished for good: the answer takes the place of the form.
  const done = state?.ok ? state.done : '';

  useEffect(() => {
    if (!state) return;
    const target =
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? ref.current?.querySelector<HTMLElement>('[role]');
    target?.focus();
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form
      ref={ref}
      className={className}
      noValidate
      method="post"
      // Submitting through onSubmit instead of `action` stops React from
      // clearing the form, which would throw away a post over one mistake.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => send(form));
      }}
    >
      {!done && children(state)}
      {state && !state.ok && (
        <p role="alert" tabIndex={-1} className="border-3 border-alarm p-3 font-bold text-alarm">
          {state.message}
        </p>
      )}
      {done ? (
        <p role="status" tabIndex={-1} className="border-3 border-ink p-3 font-bold">
          {done}
        </p>
      ) : (
        <button type="submit" className="button w-full sm:w-auto" disabled={pending}>
          {pending ? sending : submit}
        </button>
      )}
    </form>
  );
}

'use client';

import type { FormState } from '@/app/actions';
import Form, { BotTrap, invalid, Label, Problem } from '@/components/Form';

export interface SimpleField {
  name: string;
  label: string;
  hint?: string;
  type?: 'text' | 'email' | 'long' | 'choices';
  value?: string;
  max?: number;
  autoComplete?: string;
  choices?: [value: string, label: string][];
}

/** A form that is only a list of questions. */
export default function SimpleForm({
  action,
  fields,
  submit,
  sending,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: SimpleField[];
  submit: string;
  sending: string;
}) {
  return (
    <Form action={action} submit={submit} sending={sending} className="grid max-w-2xl gap-6">
      {(state) => (
        <>
          <BotTrap />
          {fields.map(({ name, label, hint, type = 'text', value, max, autoComplete, choices }) => {
            if (type === 'choices') {
              return (
                <fieldset key={name} {...invalid(state, name)}>
                  <legend className="mb-1.5 font-bold">{label}</legend>
                  <div className="grid gap-2">
                    {choices?.map(([option, text]) => (
                      <label key={option} className="choice justify-start text-left">
                        <input type="radio" name={name} value={option} />
                        {text}
                      </label>
                    ))}
                  </div>
                  <Problem state={state} name={name} />
                </fieldset>
              );
            }
            const shared = { id: name, name, className: 'field', defaultValue: value, maxLength: max, ...invalid(state, name) };
            return (
              <div key={name}>
                <Label htmlFor={name} hint={hint}>
                  {label}
                </Label>
                {type === 'long' ? (
                  <textarea rows={4} {...shared} />
                ) : (
                  <input type={type} autoComplete={autoComplete ?? (type === 'email' ? 'email' : undefined)} {...shared} />
                )}
                <Problem state={state} name={name} />
              </div>
            );
          })}
        </>
      )}
    </Form>
  );
}

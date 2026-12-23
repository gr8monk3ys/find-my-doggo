'use client';

import type { FormState } from '@/app/actions';
import Form, { BotTrap, Label } from '@/components/Form';
import PlaceField from '@/components/PlaceField';
import WhenField from '@/components/WhenField';

export default function SightingForm({ action }: { action: (state: FormState, form: FormData) => Promise<FormState> }) {
  return (
    <Form action={action} submit="Tell the owner" sending="Sending…" className="grid max-w-2xl gap-7">
      {(state) =>
        state?.ok ? null : (
          <>
            <BotTrap />
            <PlaceField state={state} label="Where did you see it?" look="seen" />
            <WhenField state={state} label="When?" />
            <div>
              <Label htmlFor="note" hint="Which way it was going, if it was hurt, if it had a lead on.">
                Anything else
              </Label>
              <textarea id="note" name="note" rows={3} className="field" maxLength={500} />
            </div>
          </>
        )
      }
    </Form>
  );
}

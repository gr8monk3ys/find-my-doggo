'use client';

import { useEffect, useState } from 'react';
import type { FormState } from '@/app/actions';
import { invalid, Label, Problem } from '@/components/Form';
import { localInput } from '@/lib/when';

/** When, on the visitor's own clock. Starts at now, which is right for most sightings. */
export default function WhenField({ state, label, start }: { state: FormState; label: string; start?: { seenAt: Date; utcOffset: number } }) {
  const [value, setValue] = useState(start ? localInput(start.seenAt, start.utcOffset) : '');
  const [offset, setOffset] = useState(start?.utcOffset ?? 0);

  useEffect(() => {
    // Only the browser knows the visitor's time zone, so this cannot be in the first render.
    const mine = -new Date().getTimezoneOffset();
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setOffset(mine);
    setValue(localInput(start?.seenAt ?? new Date(), mine));
  }, [start?.seenAt]);

  return (
    <div>
      <Label htmlFor="seenLocal">{label}</Label>
      <input
        id="seenLocal"
        name="seenLocal"
        type="datetime-local"
        className="field"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        {...invalid(state, 'seenLocal')}
      />
      <input type="hidden" name="utcOffset" value={offset} />
      <Problem state={state} name="seenLocal" />
    </div>
  );
}

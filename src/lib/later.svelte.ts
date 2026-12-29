/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

// Deleting with a way back: the row disappears at once, the request waits while you stay.
// Leaving the page, dismissing the bar or deleting something else sends it. If the tab dies first, nothing is lost.
import { invalidateAll } from '$app/navigation';
import { deserialize } from '$app/forms';
import type { SubmitFunction } from '@sveltejs/kit';

export const pending = $state({ message: '', problem: '' });

let job: { send: () => Promise<void>; restore: () => void } | undefined;

export function commitPending(): void {
  if (!job) return;
  const { send } = job;
  job = undefined;
  pending.message = '';
  void send();
}

export function undoPending(): void {
  if (!job) return;
  job.restore();
  job = undefined;
  pending.message = '';
}

export function deleteLater(message: string): SubmitFunction {
  return ({ cancel, action, formData, formElement, submitter }) => {
    cancel();
    commitPending();
    const row = formElement.closest<HTMLElement>('[data-removable]') ?? formElement;
    row.hidden = true;
    pending.problem = '';
    pending.message = message;
    const restore = () => {
      row.hidden = false;
      submitter?.focus();
    };
    const send = async () => {
      let deleted: boolean;
      try {
        const response = await fetch(action, {
          method: 'POST',
          body: formData,
          headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
          keepalive: true
        });
        deleted = deserialize(await response.text()).type === 'success';
      } catch {
        deleted = false;
      }
      if (deleted) await invalidateAll();
      else pending.problem = 'That could not be deleted. Nothing has changed.';
      // The element may be reused for the next row, so it must not stay hidden.
      row.hidden = false;
    };
    job = { send, restore };
  };
}

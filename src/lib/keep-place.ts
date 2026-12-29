/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { tick } from 'svelte';
import type { SubmitFunction } from '@sveltejs/kit';
import { markBusy } from '$lib/busy';

// Submits a form without leaving the spot: scroll position and open panels stay, and a rejected
// request puts focus on its message.
export function keepPlace({
  ask,
  reset = true
}: { ask?: () => string; reset?: boolean } = {}): SubmitFunction {
  return ({ cancel, submitter }) => {
    if (ask && !confirm(ask())) {
      cancel();
      return;
    }
    const near = submitter?.closest<HTMLElement>('details, section');
    const done = markBusy(submitter);
    return async ({ result, update }) => {
      // Released first, so a button whose state depends on the reply ends up as the page says.
      done();
      await update({ reset });
      await tick();
      if (result.type === 'failure') {
        document.querySelector<HTMLElement>('[data-problem]')?.focus();
      } else if (document.activeElement === document.body) {
        refocus(submitter, near);
      }
    };
  };
}

// Disabling the button dropped focus; give it back, or to its section if the button is gone.
function refocus(button: HTMLElement | null, near: HTMLElement | null | undefined) {
  button?.focus({ preventScroll: true });
  if (document.activeElement !== document.body || !near?.isConnected) return;
  near.tabIndex = -1;
  near.focus({ preventScroll: true });
}

// Opens a disclosure once. A bound `open` would snap it shut again whenever the data reloads.
export function openAtStart(node: HTMLDetailsElement, open: boolean) {
  node.open = open;
}

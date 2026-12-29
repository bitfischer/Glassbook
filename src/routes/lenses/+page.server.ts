/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';
import { lensLimits, ownerships, type Ownership } from '$lib/domain';
import { updateLenses } from '$lib/server/lenses';

export const actions = {
  bulk: async ({ request }) => {
    const data = await request.formData();
    const ids = data.getAll('id').map(Number).filter(Number.isSafeInteger);
    const storageLocation = String(data.get('storageLocation') ?? '').trim();
    const tag = String(data.get('tag') ?? '').trim();
    const status = String(data.get('ownership') ?? '');
    const ownership = (ownerships as readonly string[]).includes(status)
      ? (status as Ownership)
      : undefined;
    const problem = !ids.length
      ? 'Tick at least one lens first.'
      : !storageLocation && !tag && !ownership
        ? 'Choose what to change.'
        : storageLocation.length > lensLimits.storageLocation
          ? `Keep “Stored in” under ${lensLimits.storageLocation} characters.`
          : tag.includes(',') || tag.length > lensLimits.tags
            ? 'Add one tag at a time, without commas.'
            : '';
    if (problem) return fail(400, { bulkError: problem });
    try {
      const count = updateLenses(ids, {
        storageLocation: storageLocation || undefined,
        ownership,
        tag: tag || undefined
      });
      return { message: `${count} ${count === 1 ? 'lens' : 'lenses'} updated.` };
    } catch (cause) {
      if (cause instanceof RangeError) return fail(400, { bulkError: cause.message });
      throw cause;
    }
  }
} satisfies Actions;

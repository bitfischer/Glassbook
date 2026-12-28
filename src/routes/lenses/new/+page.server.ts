/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { config } from '$lib/server/config';
import { addPhoto } from '$lib/server/images';
import { catalogueFacets, createLens, parseLensForm } from '$lib/server/lenses';

export const load = () => ({ ...catalogueFacets(), defaultCurrency: config.defaultCurrency });

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = parseLensForm(data);
    if (!result.success) {
      return fail(400, {
        values: Object.fromEntries([...data].filter(([, value]) => typeof value === 'string')),
        errors: result.error.flatten().fieldErrors
      });
    }
    const id = createLens(result.data);
    const files = data
      .getAll('photo')
      .filter((value): value is File => value instanceof File && value.size > 0);
    let failed = false;
    for (const file of files) {
      try {
        await addPhoto(id, file);
      } catch {
        failed = true;
      }
    }
    // The record is saved either way; a rejected image is reported on its page.
    throw redirect(303, `/lenses/${id}?done=added${failed ? '&photoError=1' : ''}`);
  }
} satisfies Actions;

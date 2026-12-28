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
import { lensLimits } from '$lib/domain';
import { catalogueFacets, createLens, getLens, parseLensForm } from '$lib/server/lenses';

// A duplicate starts from what describes the model, not what belongs to the one copy
// (serial number, purchase and value). Nothing is stored until the form is saved.
function copyOf(id: number) {
  const lens = getLens(id);
  if (!lens) return undefined;
  const suffix = ' (copy)';
  return {
    sourceId: id,
    manufacturer: lens.manufacturer,
    model: lens.model.slice(0, lensLimits.model - suffix.length) + suffix,
    mount: lens.mount,
    focalMinMm: lens.focalMinMm,
    focalMaxMm: lens.focalMaxMm,
    apertureMin: lens.apertureMin,
    apertureMax: lens.apertureMax,
    lengthMm: lens.lengthMm,
    diameterMm: lens.diameterMm,
    weightGrams: lens.weightGrams,
    filterThreadMm: lens.filterThreadMm,
    elements: lens.elements,
    groups: lens.groups,
    releaseYear: lens.releaseYear,
    storageLocation: lens.storageLocation,
    tags: lens.tags,
    currency: lens.currency,
    condition: lens.condition,
    ownership: lens.ownership
  };
}

export const load = ({ url }) => ({
  ...catalogueFacets(),
  defaultCurrency: config.defaultCurrency,
  copy: copyOf(Number(url.searchParams.get('from')))
});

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

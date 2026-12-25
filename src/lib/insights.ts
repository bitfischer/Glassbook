/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import type { LensView } from '$lib/catalogue-types';

export const FOCAL_BANDS = [
  { label: 'Ultra wide', range: 'under 24 mm', from: 0, to: 24 },
  { label: 'Wide', range: '24–39 mm', from: 24, to: 40 },
  { label: 'Normal', range: '40–69 mm', from: 40, to: 70 },
  { label: 'Short tele', range: '70–134 mm', from: 70, to: 135 },
  { label: 'Tele', range: '135 mm and up', from: 135, to: Infinity }
];

export type Tally = { label: string; count: number };

function tally(values: string[]): Tally[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

// A zoom counts in every band its range reaches.
export function focalBands(lenses: LensView[]) {
  return FOCAL_BANDS.map((band) => ({
    ...band,
    count: lenses.filter(
      (lens) =>
        lens.focalMinMm !== null &&
        lens.focalMinMm < band.to &&
        (lens.focalMaxMm ?? lens.focalMinMm) >= band.from
    ).length
  }));
}

// Money is never added across currencies.
export function moneyTotals(lenses: LensView[]) {
  const totals = new Map<string, { currency: string; paid: number; value: number }>();
  for (const lens of lenses) {
    const { purchasePriceMinor: paid, estimatedValueMinor: value, currency } = lens;
    if (paid === null && value === null) continue;
    const total = totals.get(currency) ?? { currency, paid: 0, value: 0 };
    total.paid += paid ?? 0;
    total.value += value ?? 0;
    totals.set(currency, total);
  }
  return [...totals.values()];
}

export function collectionInsights(all: LensView[]) {
  const owned = all.filter((lens) => lens.ownership === 'owned');
  return {
    owned: owned.length,
    money: moneyTotals(owned),
    priced: owned.filter((lens) => lens.purchasePriceMinor !== null).length,
    valued: owned.filter((lens) => lens.estimatedValueMinor !== null).length,
    bands: focalBands(owned),
    mounts: tally(owned.map((lens) => lens.mount ?? 'No mount recorded')),
    makers: tally(owned.map((lens) => lens.manufacturer)),
    decades: tally(
      owned.flatMap((lens) =>
        lens.releaseYear === null ? [] : [`${Math.floor(lens.releaseYear / 10) * 10}s`]
      )
    ).sort((a, b) => a.label.localeCompare(b.label)),
    // What an insurer or a future owner would ask for and the record does not yet say.
    gaps: [
      { label: 'No photo', lenses: owned.filter((lens) => !lens.photoIds.length) },
      { label: 'No serial number', lenses: owned.filter((lens) => !lens.serialNumber) },
      { label: 'No storage location', lenses: owned.filter((lens) => !lens.storageLocation) },
      {
        label: 'No current value',
        lenses: owned.filter((lens) => lens.estimatedValueMinor === null)
      }
    ].filter((gap) => gap.lenses.length)
  };
}

/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import type { LensView } from '$lib/catalogue-types';

export const NO_MOUNT = 'No mount recorded';

export type Tally = { label: string; count: number };
export type MakerTally = Tally & { coverId: number | null };
/** `years` counts the lenses of each of its ten years. */
export type Decade = { from: number; count: number; years: number[] };

function tally(values: string[]): Tally[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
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

// What the owned lenses cost and are worth, and how much of that is on record.
export function moneySummary(all: LensView[]) {
  const owned = all.filter((lens) => lens.ownership === 'owned');
  return {
    owned: owned.length,
    totals: moneyTotals(owned),
    priced: owned.filter((lens) => lens.purchasePriceMinor !== null).length,
    valued: owned.filter((lens) => lens.estimatedValueMinor !== null).length
  };
}

// Every decade from the first lens to the last, the empty ones too, so that time keeps its scale.
export function releaseDecades(lenses: Pick<LensView, 'releaseYear'>[]): Decade[] {
  const years = lenses.flatMap((lens) => (lens.releaseYear === null ? [] : [lens.releaseYear]));
  if (!years.length) return [];
  const first = Math.floor(Math.min(...years) / 10);
  const last = Math.floor(Math.max(...years) / 10);
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const from = (first + index) * 10;
    const counts = Array.from(
      { length: 10 },
      (_, year) => years.filter((value) => value === from + year).length
    );
    return { from, count: counts.reduce((sum, count) => sum + count, 0), years: counts };
  });
}

export function collectionInsights(all: LensView[]) {
  const owned = all.filter((lens) => lens.ownership === 'owned');
  return {
    owned: owned.length,
    mounts: tally(owned.map((lens) => lens.mount ?? NO_MOUNT)),
    // A prime usually shows its front, which is what the round frame is cut for.
    makers: tally(owned.map((lens) => lens.manufacturer)).map((maker): MakerTally => {
      const pictured = owned.filter(
        (lens) => lens.manufacturer === maker.label && lens.coverId !== null
      );
      const face = pictured.find((lens) => lens.focalType === 'prime') ?? pictured[0];
      return { ...maker, coverId: face?.coverId ?? null };
    }),
    decades: releaseDecades(owned),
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

/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { describe, expect, it } from 'vitest';
import type { LensView } from '../../src/lib/catalogue-types';
import { collectionInsights, moneySummary, releaseDecades } from '../../src/lib/insights';

const lens = (more: Partial<LensView>) =>
  ({
    ownership: 'owned',
    manufacturer: 'Canon',
    mount: null,
    focalType: 'prime',
    releaseYear: null,
    purchasePriceMinor: null,
    estimatedValueMinor: null,
    currency: 'EUR',
    coverId: null,
    photoIds: [],
    ...more
  }) as LensView;

describe('collection insights', () => {
  it('keeps empty decades between the first lens and the last', () => {
    const decades = releaseDecades([
      { releaseYear: 1979 },
      { releaseYear: 1979 },
      { releaseYear: 1990 },
      { releaseYear: null }
    ]);
    expect(decades.map(({ from, count }) => [from, count])).toEqual([
      [1970, 2],
      [1980, 0],
      [1990, 1]
    ]);
    expect(decades[0].years).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 2]);
    expect(releaseDecades([{ releaseYear: null }])).toEqual([]);
  });

  it('shows each maker by a pictured prime where there is one', () => {
    const { makers } = collectionInsights([
      lens({ focalType: 'zoom', coverId: 1 }),
      lens({ coverId: 2 }),
      lens({ manufacturer: 'Kiron' }),
      lens({ manufacturer: 'Sold', ownership: 'sold' })
    ]);
    expect(makers).toEqual([
      { label: 'Canon', count: 2, coverId: 2 },
      { label: 'Kiron', count: 1, coverId: null }
    ]);
  });

  it('sums money for owned lenses, apart by currency', () => {
    expect(
      moneySummary([
        lens({ purchasePriceMinor: 100, estimatedValueMinor: 150 }),
        lens({ purchasePriceMinor: 50 }),
        lens({ purchasePriceMinor: 70, currency: 'USD' }),
        lens({ purchasePriceMinor: 999, ownership: 'sold' })
      ])
    ).toEqual({
      owned: 3,
      priced: 3,
      valued: 1,
      totals: [
        { currency: 'EUR', paid: 150, value: 150 },
        { currency: 'USD', paid: 70, value: 0 }
      ]
    });
  });
});

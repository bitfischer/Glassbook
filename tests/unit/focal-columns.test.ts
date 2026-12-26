/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { describe, expect, it } from 'vitest';
import {
  columnOf,
  columnRange,
  FOCAL_COLUMNS,
  focalColumns,
  focalPosition
} from '../../src/lib/focal-columns';

const lens = (id: number, focalMinMm: number, focalMaxMm = focalMinMm, crop = 1) => ({
  id,
  name: `Lens ${id}`,
  focalMinMm,
  focalMaxMm,
  crop
});

describe('focal columns', () => {
  it('puts a prime in one column and a zoom in every column it reaches', () => {
    const columns = focalColumns([lens(1, 50), lens(2, 24, 70), lens(3, 7.5)]);
    expect(columns.map((column) => column.primes.map((l) => l.id))).toEqual([
      [3],
      [],
      [],
      [],
      [1],
      [],
      [],
      []
    ]);
    expect(columns.map((column) => column.zooms.length)).toEqual([0, 0, 1, 1, 1, 1, 0, 0]);
  });

  it('places and sorts APS-C lenses by their full-frame equivalent', () => {
    const columns = focalColumns([lens(1, 56, 56, 1.5), lens(2, 80), lens(3, 35, 35, 1.5)]);
    expect(columns[4].primes.map((l) => l.id)).toEqual([3]);
    expect(columns[5].primes.map((l) => l.id)).toEqual([2, 1]);
  });

  it('lines a zoom bar up with the columns', () => {
    expect(focalPosition(43)).toBe(4 / 8);
    expect(focalPosition(50)).toBeGreaterThan(4 / 8);
    expect(focalPosition(50)).toBeLessThan(5 / 8);
    expect([5, 800].map(focalPosition)).toEqual([0, 1]);
  });

  it('covers every focal length without gaps', () => {
    expect(FOCAL_COLUMNS.slice(1).map((c) => c.from)).toEqual(
      FOCAL_COLUMNS.slice(0, -1).map((c) => c.to)
    );
    expect([17.9, 18, 135, 600].map(columnOf)).toEqual([0, 1, 6, 7]);
    expect(columnRange(FOCAL_COLUMNS[4])).toBe('43–69 mm');
  });
});

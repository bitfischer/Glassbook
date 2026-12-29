/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import type { PeerLens } from '$lib/catalogue-types';

// Named after the classic focal length each range is known by.
export const FOCAL_COLUMNS = [
  { label: '≤17', title: 'Ultra wide', from: 0, to: 18 },
  { label: '21', title: 'Very wide', from: 18, to: 24 },
  { label: '28', title: 'Wide', from: 24, to: 31 },
  { label: '35', title: 'Semi wide', from: 31, to: 43 },
  { label: '50', title: 'Normal', from: 43, to: 70 },
  { label: '85', title: 'Portrait', from: 70, to: 106 },
  { label: '135', title: 'Tele', from: 106, to: 176 },
  { label: '200+', title: 'Long tele', from: 176, to: Infinity }
];

export const columnRange = ({ from, to }: { from: number; to: number }) =>
  from === 0 ? `under ${to} mm` : to === Infinity ? `${from} mm and up` : `${from}–${to - 1} mm`;

const inRange = (mm: number, { from, to }: { from: number; to: number }) => mm >= from && mm < to;

export const columnOf = (mm: number) => FOCAL_COLUMNS.findIndex((column) => inRange(mm, column));

// "85 mm", or for the open ends "17 mm and wider" and "200 mm and longer".
export function classicFocal(index: number) {
  const mm = FOCAL_COLUMNS[index].label.replace(/\D/g, '');
  if (index === 0) return `${mm} mm and wider`;
  return index === FOCAL_COLUMNS.length - 1 ? `${mm} mm and longer` : `${mm} mm`;
}

// What a lens frames like on full frame, so that APS-C and full-frame glass compare.
export const equivalent = (lens: Pick<PeerLens, 'focalMinMm' | 'focalMaxMm' | 'crop'>) => ({
  min: Math.round(lens.focalMinMm * lens.crop),
  max: Math.round(lens.focalMaxMm * lens.crop)
});

// The outer ends only bound the drawing; anything beyond them sits on the edge.
const EDGES = [10, ...FOCAL_COLUMNS.slice(1).map((column) => column.from), 400];

/**
 * Where a focal length falls across the equal-width columns, from 0 to 1. Logarithmic within a
 * column, so that a zoom's bar lines up with the columns of the primes.
 */
export function focalPosition(mm: number) {
  const index = columnOf(mm);
  const share = Math.log(mm / EDGES[index]) / Math.log(EDGES[index + 1] / EDGES[index]);
  return (index + Math.min(1, Math.max(0, share))) / FOCAL_COLUMNS.length;
}

// A prime stands in one column; a zoom in every column its range reaches.
export function focalColumns(lenses: PeerLens[]) {
  const sorted = [...lenses].sort(
    (a, b) =>
      equivalent(a).min - equivalent(b).min || equivalent(a).max - equivalent(b).max || a.id - b.id
  );
  return FOCAL_COLUMNS.map((column) => ({
    ...column,
    primes: sorted.filter(
      (lens) => lens.focalMinMm === lens.focalMaxMm && inRange(equivalent(lens).min, column)
    ),
    zooms: sorted.filter(
      (lens) =>
        lens.focalMinMm !== lens.focalMaxMm &&
        equivalent(lens).min < column.to &&
        equivalent(lens).max >= column.from
    )
  }));
}

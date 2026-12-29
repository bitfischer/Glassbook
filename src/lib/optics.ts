/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import type { LensView } from '$lib/catalogue-types';

export const APERTURE_STOPS = [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32];
const FULL_FRAME_DIAGONAL = 43.267;

export function focalLabel(lens: Pick<LensView, 'focalMinMm' | 'focalMaxMm'>): string | null {
  if (!lens.focalMinMm) return null;
  return lens.focalMaxMm && lens.focalMaxMm !== lens.focalMinMm
    ? `${lens.focalMinMm}–${lens.focalMaxMm} mm`
    : `${lens.focalMinMm} mm`;
}

export function money(minor: number, currency: string): string {
  try {
    return (minor / 100).toLocaleString(undefined, { style: 'currency', currency });
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
}

// One f-stop is one equal step; the scale runs from f/0.7 to f/45.
export function apertureScale(fNumber: number): number {
  const stop = (n: number) => 2 * Math.log2(n);
  return Math.min(100, Math.max(0, ((stop(fNumber) - stop(0.7)) / (stop(45) - stop(0.7))) * 100));
}

// The third-stop clicks engraved on aperture rings, from f/0.7 to f/45.
const THIRD_STOPS = [
  0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1,
  8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32, 36, 40, 45
];

// Every click between a lens's own two ends, which need not be third stops themselves.
export function apertureClicks(widest: number, smallest: number): number[] {
  const nearEnd = (n: number, end: number) => Math.abs(Math.log2(n / end)) < 1 / 12;
  return [
    widest,
    ...THIRD_STOPS.filter(
      (n) => n > widest && n < smallest && !nearEnd(n, widest) && !nearEnd(n, smallest)
    ),
    smallest
  ];
}

// Focused here, everything from half this distance to infinity looks sharp. The blur allowed is
// the usual 0.03 mm on full frame, and less on a smaller sensor, which is enlarged more.
export function hyperfocalMetres(focalMm: number, fNumber: number, crop = 1): number {
  const blurMm = 0.03 / crop;
  return ((focalMm * focalMm) / (fNumber * blurMm) + focalMm) / 1000;
}

export function distanceLabel(metres: number): string {
  if (metres < 1) return `${Math.round(metres * 100)}\u00a0cm`;
  return `${metres < 10 ? Math.round(metres * 10) / 10 : Math.round(metres)}\u00a0m`;
}

const CLASSIC_FOCALS = [
  10, 12, 14, 16, 18, 21, 24, 28, 35, 50, 70, 85, 100, 135, 200, 300, 400, 500, 600, 800
];

// The focal lengths engraved on a zoom ring: both ends, and the classics that have room between.
export function zoomMarks(min: number, max: number): number[] {
  const room = (max - min) * 0.12;
  const marks = [min];
  for (const mm of CLASSIC_FOCALS) {
    if (mm - marks[marks.length - 1] >= room && max - mm >= room) marks.push(mm);
  }
  return [...marks, max];
}

const BLADES = 9;
const BARREL = 42;

// Nine blades around an opening, `open` being its diameter as a share of the widest. Wide open the
// blades clear the barrel and the opening is round; closing, they swing as well as slide in.
export function irisPaths(open: number): { opening: string; blades: string } {
  const step = (2 * Math.PI) / BLADES;
  const corner = (BARREL * open) / Math.cos(step / 2);
  const swing = (1 - open) * 0.9;
  const point = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  if (corner >= BARREL && open >= 1) {
    const r = BARREL;
    return { opening: `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`, blades: '' };
  }
  const corners = Array.from({ length: BLADES }, (_, i) => {
    const angle = i * step + swing;
    const r = Math.min(corner, BARREL);
    return [r * Math.cos(angle), r * Math.sin(angle)];
  });
  const blades = corners.map(([x, y], i) => {
    // Each blade's edge runs on past the opening until it meets the barrel.
    const [nextX, nextY] = corners[(i + 1) % BLADES];
    const length = Math.hypot(nextX - x, nextY - y);
    const dx = (nextX - x) / length;
    const dy = (nextY - y) / length;
    const along = x * dx + y * dy;
    const reach = -along + Math.sqrt(Math.max(0, along * along - (x * x + y * y - BARREL ** 2)));
    return `M${point(x, y)}L${point(x + dx * reach, y + dy * reach)}`;
  });
  return {
    opening: `M${corners.map(([x, y]) => point(x, y)).join('L')}Z`,
    blades: blades.join('')
  };
}

export function parseAperture(value: string | null | undefined): number | null {
  const match = value?.replace(',', '.').match(/\d+(\.\d+)?/);
  const number = match ? Number(match[0]) : NaN;
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function diagonalAngle(focalMm: number): number {
  return (2 * Math.atan(FULL_FRAME_DIAGONAL / (2 * focalMm)) * 180) / Math.PI;
}

// Only mounts that exist on a single sensor size.
export function cropFactor(mount: string | null): number | null {
  if (!mount) return null;
  if (/fuji(film)?\s*x\b/i.test(mount)) return 1.5;
  if (/micro\s*(four|4\/3)|\bmft\b|\bm43\b/i.test(mount)) return 2;
  return null;
}

// Keeps a zoom range such as 70-210 from breaking at its hyphen.
export const unbroken = (name: string) => name.replace(/(\d)-(?=\d)/g, '$1\u2011');

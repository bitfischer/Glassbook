/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import type { LensView } from '$lib/catalogue-types';

export const FOCAL_MARKS = [14, 24, 35, 50, 85, 135, 200, 400];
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

// Focal lengths read on a logarithmic scale: 24→35 matters as much as 135→200.
export function focalScale(values: number[]): (mm: number) => number {
  const low = Math.log(Math.min(10, ...values));
  const high = Math.log(Math.max(500, ...values));
  return (mm) => ((Math.log(mm) - low) / (high - low)) * 100;
}

// One f-stop is one equal step; the scale runs from f/0.7 to f/45.
export function apertureScale(fNumber: number): number {
  const stop = (n: number) => 2 * Math.log2(n);
  return Math.min(100, Math.max(0, ((stop(fNumber) - stop(0.7)) / (stop(45) - stop(0.7))) * 100));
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

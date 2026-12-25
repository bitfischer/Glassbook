/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import type { LensView } from '$lib/catalogue-types';
import { priceFromMinor } from '$lib/domain';

const columns: [string, (lens: LensView) => string | number | null][] = [
  ['Manufacturer', (l) => l.manufacturer],
  ['Model', (l) => l.model],
  ['Mount', (l) => l.mount],
  ['Serial number', (l) => l.serialNumber],
  ['Focal min (mm)', (l) => l.focalMinMm],
  ['Focal max (mm)', (l) => l.focalMaxMm],
  ['Maximum aperture', (l) => l.apertureMin],
  ['Minimum aperture', (l) => l.apertureMax],
  ['Elements', (l) => l.elements],
  ['Groups', (l) => l.groups],
  ['Weight (g)', (l) => l.weightGrams],
  ['Length (mm)', (l) => l.lengthMm],
  ['Diameter (mm)', (l) => l.diameterMm],
  ['Filter thread (mm)', (l) => l.filterThreadMm],
  ['Release year', (l) => l.releaseYear],
  ['Status', (l) => l.ownership],
  ['Condition', (l) => l.condition],
  ['Storage location', (l) => l.storageLocation],
  ['Tags', (l) => l.tags],
  ['Purchase date', (l) => l.purchaseDate],
  ['Purchase price', (l) => priceFromMinor(l.purchasePriceMinor)],
  ['Estimated value', (l) => priceFromMinor(l.estimatedValueMinor)],
  ['Currency', (l) => l.currency]
];

function cell(value: string | number | null): string {
  let text = value === null ? '' : String(value);
  // Spreadsheets run cells that start like a formula.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function lensesToCsv(lenses: LensView[]): string {
  const rows = [
    columns.map(([label]) => cell(label)),
    ...lenses.map((lens) => columns.map(([, value]) => cell(value(lens))))
  ];
  return rows.map((row) => row.join(',')).join('\r\n') + '\r\n';
}

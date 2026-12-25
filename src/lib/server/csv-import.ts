/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { conditions, lensSchema, ownerships, type LensInput } from '$lib/domain';
import { config } from '$lib/server/config';
import { sqlite } from '$lib/server/db';
import { createLens } from '$lib/server/lenses';

export const MAX_IMPORT_ROWS = 5000;

// Header spellings accepted for each field; the first is what the export writes.
const headers = {
  manufacturer: ['manufacturer', 'maker', 'brand', 'make'],
  model: ['model', 'lens', 'name'],
  mount: ['mount'],
  serialNumber: ['serial number', 'serial'],
  focalMinMm: ['focal min (mm)', 'focal length (mm)', 'focal length'],
  focalMaxMm: ['focal max (mm)'],
  apertureMin: ['maximum aperture', 'aperture'],
  apertureMax: ['minimum aperture'],
  elements: ['elements'],
  groups: ['groups'],
  weightGrams: ['weight (g)', 'weight'],
  lengthMm: ['length (mm)'],
  diameterMm: ['diameter (mm)'],
  filterThreadMm: ['filter thread (mm)', 'filter thread'],
  releaseYear: ['release year', 'year'],
  ownership: ['status', 'ownership'],
  condition: ['condition'],
  storageLocation: ['storage location', 'stored in', 'location'],
  tags: ['tags'],
  purchaseDate: ['purchase date'],
  purchasePrice: ['purchase price', 'price'],
  estimatedValue: ['estimated value', 'current value'],
  currency: ['currency']
} as const;
type Field = keyof typeof headers;

export type ImportReport = {
  added: number;
  skipped: number;
  errors: { line: number; message: string }[];
  ignoredColumns: string[];
  applied: boolean;
};

// Spreadsheet programs save either UTF-8 or, on Windows, a legacy code page.
export function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function parseCsv(text: string): { delimiter: string; rows: string[][] } {
  const source = text.replace(/^\ufeff/, '');
  const first = source.split(/\r?\n/, 1)[0];
  const delimiter = [';', '\t', ','].reduce((best, candidate) =>
    first.split(candidate).length > first.split(best).length ? candidate : best
  );
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') cell += source[++i];
      else quoted = false;
    } else if (char === '"' && !cell) quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (char !== '\r') cell += char;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return { delimiter, rows };
}

// A semicolon file comes from a locale that writes 1.234,50.
function number(value: string, delimiter: string): string {
  const compact = value.replace(/[\s€$£]/g, '');
  return delimiter === ';' && compact.includes(',')
    ? compact.replaceAll('.', '').replace(',', '.')
    : compact.replace(/,(?=\d{3}(\D|$))/g, '');
}

function isoDate(value: string): string {
  const german = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return german
    ? `${german[3]}-${german[2].padStart(2, '0')}-${german[1].padStart(2, '0')}`
    : value;
}

function toLens(record: Partial<Record<Field, string>>, delimiter: string): LensInput | string {
  const value = { ...record };
  const range = value.focalMinMm?.replace(/mm/i, '').match(/^\s*([\d.,]+)\s*[-–]\s*([\d.,]+)\s*$/);
  if (range) [value.focalMinMm, value.focalMaxMm] = [range[1], range[2]];
  for (const field of [
    'focalMinMm',
    'focalMaxMm',
    'elements',
    'groups',
    'weightGrams',
    'lengthMm',
    'diameterMm',
    'filterThreadMm',
    'releaseYear',
    'purchasePrice',
    'estimatedValue'
  ] as const) {
    if (value[field]) value[field] = number(value[field].replace(/mm$/i, ''), delimiter);
  }
  value.ownership = value.ownership?.toLowerCase() || 'owned';
  value.condition = value.condition?.toLowerCase() || 'good';
  value.currency ||= config.defaultCurrency;
  if (value.purchaseDate) {
    value.purchaseDate = isoDate(value.purchaseDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value.purchaseDate)) {
      return 'Purchase date must look like 2024-05-31 or 31.05.2024';
    }
  }
  if (!ownerships.includes(value.ownership as never)) {
    return `Status must be one of ${ownerships.join(', ')}`;
  }
  if (!conditions.includes(value.condition as never)) {
    return `Condition must be one of ${conditions.join(', ')}`;
  }
  for (const field of ['apertureMin', 'apertureMax'] as const) {
    if (value[field]) value[field] = value[field].replace(',', '.');
  }
  // A missing maximum means a prime.
  value.focalMaxMm ||= value.focalMinMm;
  const parsed = lensSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  return `${headers[issue.path[0] as Field]?.[0] ?? issue.path.join('.')}: ${issue.message}`;
}

const identity = (manufacturer: string, model: string, serial?: string | null) =>
  [manufacturer, model, serial ?? ''].map((part) => part.trim().toLowerCase()).join('\u0000');

// Only ever adds. A file with any faulty row changes nothing, so a fixed file can be re-run.
export function importLenses(text: string, apply: boolean): ImportReport {
  const { delimiter, rows } = parseCsv(text);
  const [head, ...body] = rows;
  if (!head) throw new Error('The file is empty.');
  const ignoredColumns: string[] = [];
  const columns = head.map((title) => {
    const wanted = title.trim().toLowerCase();
    const field = (Object.keys(headers) as Field[]).find((key) =>
      (headers[key] as readonly string[]).includes(wanted)
    );
    if (!field && wanted) ignoredColumns.push(title.trim());
    return field;
  });
  for (const required of ['manufacturer', 'model', 'focalMinMm'] as const) {
    if (!columns.includes(required)) {
      throw new Error(`The first row needs a "${headers[required][0]}" column.`);
    }
  }
  if (body.length > MAX_IMPORT_ROWS) {
    throw new Error(`Import at most ${MAX_IMPORT_ROWS} rows at a time.`);
  }

  const known = new Set(
    (
      sqlite
        .prepare(
          `SELECT m.name AS manufacturer, l.model, l.serial_number AS serial
           FROM lenses l JOIN manufacturers m ON m.id = l.manufacturer_id`
        )
        .all() as { manufacturer: string; model: string; serial: string | null }[]
    ).map((row) => identity(row.manufacturer, row.model, row.serial))
  );
  const report: ImportReport = {
    added: 0,
    skipped: 0,
    errors: [],
    ignoredColumns,
    applied: false
  };
  const lenses: LensInput[] = [];
  body.forEach((cells, index) => {
    if (cells.every((cell) => !cell.trim())) return;
    const record: Partial<Record<Field, string>> = {};
    columns.forEach((field, column) => {
      // The export prefixes an apostrophe to text that looks like a formula.
      const cell = (cells[column] ?? '').trim().replace(/^'(?=[=+\-@])/, '');
      if (field && cell) record[field] = cell;
    });
    const lens = toLens(record, delimiter);
    if (typeof lens === 'string') report.errors.push({ line: index + 2, message: lens });
    else if (known.has(identity(lens.manufacturer, lens.model, lens.serialNumber))) {
      report.skipped += 1;
    } else lenses.push(lens);
  });
  report.added = lenses.length;
  if (apply && !report.errors.length) {
    sqlite.transaction(() => lenses.forEach((lens) => createLens(lens)))();
    report.applied = true;
  }
  return report;
}

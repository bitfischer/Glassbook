/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glassbook-import-'));
process.env.DATA_DIR = dataDir;

let csvImport: typeof import('../../src/lib/server/csv-import');
let csv: typeof import('../../src/lib/server/csv');
let lenses: typeof import('../../src/lib/server/lenses');
let db: typeof import('../../src/lib/server/db');

beforeAll(async () => {
  csvImport = await import('../../src/lib/server/csv-import');
  csv = await import('../../src/lib/server/csv');
  lenses = await import('../../src/lib/server/lenses');
  db = await import('../../src/lib/server/db');
});

afterAll(() => {
  db.closeDatabase();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const all = () => lenses.listLenses(new URLSearchParams({ sort: 'name' }));

describe('spreadsheet import', () => {
  it('reads a German semicolon file with decimal commas and dotted dates', () => {
    const file = [
      'Brand;Model;Focal length;Aperture;Purchase price;Purchase date;Colour',
      'Zeiss;"Planar; T*";50;1,7;1.234,50 €;31.05.2024;black',
      'Canon;Zoom;24-70;2,8;;;'
    ].join('\r\n');
    expect(csvImport.importLenses(file, false)).toMatchObject({ added: 2, applied: false });
    expect(all()).toHaveLength(0);
    expect(csvImport.importLenses(file, true)).toMatchObject({
      added: 2,
      applied: true,
      ignoredColumns: ['Colour']
    });
    expect(all()).toMatchObject([
      { model: 'Zoom', focalMinMm: 24, focalMaxMm: 70, apertureMin: '2.8' },
      { model: 'Planar; T*', purchasePriceMinor: 123450, purchaseDate: '2024-05-31' }
    ]);
  });

  it('changes nothing when any row is faulty', () => {
    const file = 'Manufacturer,Model,Focal min (mm),Status\nA,Fine,35,owned\nA,Broken,35,lost\n';
    const report = csvImport.importLenses(file, true);
    expect(report).toMatchObject({ applied: false, added: 1 });
    expect(report.errors).toEqual([{ line: 3, message: expect.stringContaining('Status') }]);
    expect(all()).toHaveLength(2);
    expect(() => csvImport.importLenses('Model\nx', true)).toThrow('manufacturer');
  });

  it('round-trips the export and skips lenses already catalogued', () => {
    const report = csvImport.importLenses(csv.lensesToCsv(all()), true);
    expect(report).toMatchObject({ added: 0, skipped: 2, errors: [] });
  });

  it('falls back to the Windows code page', () => {
    expect(csvImport.decodeText(new Uint8Array([0x56, 0x6f, 0x69, 0x67, 0x74, 0xe4]))).toBe(
      'Voigtä'
    );
  });
});

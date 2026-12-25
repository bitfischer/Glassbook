/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { describe, expect, it } from 'vitest';
import { sniffDocument } from '../../src/lib/server/documents';
import { lensesToCsv } from '../../src/lib/server/csv';
import type { LensView } from '../../src/lib/catalogue-types';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('document types', () => {
  it('reads the type from the file contents', () => {
    expect(sniffDocument(bytes('%PDF-1.7'))).toBe('application/pdf');
    expect(sniffDocument(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffDocument(bytes('Serviced in May'))).toBe('text/plain');
    expect(sniffDocument(new Uint8Array([0x4d, 0x5a, 0x00, 0x00]))).toBeNull();
  });
});

describe('spreadsheet export', () => {
  it('quotes separators and defuses formulas', () => {
    const lens = {
      manufacturer: '=cmd()',
      model: 'Planar "T*", 50',
      purchasePriceMinor: 12050,
      estimatedValueMinor: null,
      focalMinMm: 50
    } as unknown as LensView;
    const [header, row] = lensesToCsv([lens]).trim().split('\r\n');
    expect(header.startsWith('Manufacturer,Model')).toBe(true);
    expect(row).toContain('\'=cmd(),"Planar ""T*"", 50"');
    expect(row).toContain('120.50');
  });
});

/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  generateInsuranceReport,
  insuranceReportTotals,
  wrapText,
  insuranceReportFieldIds,
  selectedInsuranceReportFields,
  type InsuranceReportLens
} from '../../src/lib/server/insurance-report';

const lens: InsuranceReportLens = {
  model: 'Planar 50mm f/1.4',
  manufacturer: 'Carl Zeiss',
  serialNumber: '1234567',
  purchasePriceMinor: 45999,
  currency: 'EUR'
};

describe('insurance report', () => {
  it('wraps long names without dropping any of them', async () => {
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
    const name = 'XC 50-230mm f/4.5-6.7 OIS II Supercalifragilisticexpialidocious';
    const lines = wrapText(name, font, 8, 80);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('').replace(/ /g, '')).toBe(name.replace(/ /g, ''));
    expect(lines.every((line) => font.widthOfTextAtSize(line, 8) <= 80)).toBe(true);
  });

  it('totals each currency on its own and skips lenses without a price', () => {
    const totals = insuranceReportTotals([
      lens,
      { ...lens, purchasePriceMinor: 1, estimatedValueMinor: 500 },
      { ...lens, currency: 'USD', purchasePriceMinor: null, estimatedValueMinor: 900 },
      { ...lens, currency: 'CHF', purchasePriceMinor: null }
    ]);
    expect(totals.map((t) => [t.currency, t.purchasePriceMinor, t.estimatedValueMinor])).toEqual([
      ['EUR', 46000, 500],
      ['USD', null, 900]
    ]);
  });

  it('selects every field by default and accepts a configured subset', () => {
    expect(selectedInsuranceReportFields(new URLSearchParams())).toEqual(insuranceReportFieldIds);
    expect(
      selectedInsuranceReportFields(
        new URLSearchParams([
          ['fieldsConfigured', 'true'],
          ['field', 'lensName'],
          ['field', 'serialNumber'],
          ['field', 'unknown']
        ])
      )
    ).toEqual(['lensName', 'serialNumber']);
  });

  it('creates a titled PDF report', async () => {
    const bytes = await generateInsuranceReport(
      [lens],
      [...insuranceReportFieldIds],
      new Date('2026-08-02T10:00:00.000Z')
    );
    const report = await PDFDocument.load(bytes);

    expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe('%PDF-');
    expect(report.getTitle()).toBe('Glassbook insurance report');
    expect(report.getPageCount()).toBe(1);
  });

  it('paginates a long catalogue and supports missing values', async () => {
    const lenses = Array.from({ length: 70 }, (_, index) => ({
      ...lens,
      model: `Lens ${index + 1}`,
      serialNumber: null,
      purchasePriceMinor: null
    }));
    const bytes = await generateInsuranceReport(lenses, ['lensName', 'purchasePrice']);
    const report = await PDFDocument.load(bytes);

    expect(report.getPageCount()).toBeGreaterThan(1);
  });

  it('rejects a report without selected fields', async () => {
    await expect(generateInsuranceReport([lens], [])).rejects.toThrow(
      'Select at least one report field.'
    );
  });
});

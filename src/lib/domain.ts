/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { z } from 'zod';

// The content security policy forbids eval, so Zod must not probe for it.
z.config({ jitless: true });

// Shared with the form, so a field cannot take more than the server accepts.
export const lensLimits = {
  manufacturer: 100,
  model: 160,
  mount: 100,
  serialNumber: 100,
  aperture: 20,
  storageLocation: 120,
  tags: 500,
  notes: 20_000
} as const;

const tooLong = (max: number) => `Keep this to ${max} characters or fewer`;
const limited = (max: number) => z.string().trim().max(max, tooLong(max));
const blank = (value: unknown) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

const optionalInt = z.preprocess(
  blank,
  z
    .number('Enter a whole number')
    .int('Enter a whole number')
    .nonnegative('This cannot be negative')
    .optional()
);

const optionalFocalLength = z.preprocess(
  blank,
  z
    .number('Enter a focal length in mm')
    .positive('Focal length must be greater than zero')
    .optional()
);

export const conditions = ['mint', 'excellent', 'good', 'fair', 'poor'] as const;
export const ownerships = ['owned', 'sold', 'wishlist', 'borrowed'] as const;
export type Ownership = (typeof ownerships)[number];
export const focalTypes = ['prime', 'zoom'] as const;
export const lensEntryTypes = ['note', 'memory'] as const;
export const documentKinds = ['receipt', 'manual', 'service', 'other'] as const;
export type DocumentKind = (typeof documentKinds)[number];

const optionalText = (max: number) =>
  limited(max)
    .optional()
    .transform((value) => value || undefined);

// The same rule for the browser, so a typo is caught before chosen photos are sent and lost.
export const aperturePattern =
  '\\s*(1:|[fFƒ]\\/?)?\\s*\\d+([.,]\\d+)?(\\s*[\\-–]\\s*\\d+([.,]\\d+)?)?\\s*';

// Accepts the ways it is engraved and typed (f/1.4, 1:1,4, 4.5–6.7) and stores the bare number.
const optionalAperture = limited(lensLimits.aperture)
  .transform((value) =>
    value
      .replace(/\s+/g, '')
      .replace(/^(1:|[fƒ]\/?)(?=\d)/i, '')
      .replace(/,/g, '.')
      .replace(/–/g, '-')
  )
  .refine(
    (value) => value === '' || /^(?=.*[1-9])\d+(\.\d+)?(-\d+(\.\d+)?)?$/.test(value),
    'Enter an f-number such as 1.4, or a range such as 4.5-6.7'
  )
  .optional()
  .transform((value) => value || undefined);

const optionalMoney = z.preprocess(
  blank,
  z
    .number('Enter an amount')
    .nonnegative('This cannot be negative')
    .max(100_000_000, 'This amount is too large')
    .optional()
);

// Stored values are lowercase; people read them capitalised.
export const titled = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function splitTags(value: string | null | undefined): string[] {
  const seen = new Map<string, string>();
  for (const part of (value ?? '').split(',')) {
    const tag = part.trim().replace(/\s+/g, ' ');
    if (tag && !seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  }
  return [...seen.values()];
}

const optionalEntryDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .refine(
    (value) =>
      value === undefined ||
      (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
        new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value),
    'Enter a valid date'
  );

export const lensEntrySchema = z
  .object({
    type: z.enum(lensEntryTypes),
    eventDate: optionalEntryDate,
    body: z.string().trim().min(1, 'Entry text is required').max(20_000)
  })
  .superRefine((data, context) => {
    if (data.type === 'note' && data.eventDate !== undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Lens notes cannot have a date',
        path: ['eventDate']
      });
    }
  });

export const lensSchema = z
  .object({
    manufacturer: limited(lensLimits.manufacturer).min(1, 'Manufacturer is required'),
    mount: optionalText(lensLimits.mount),
    model: limited(lensLimits.model).min(1, 'Model is required'),
    serialNumber: optionalText(lensLimits.serialNumber),
    focalType: z.enum(focalTypes).optional(),
    focalMinMm: optionalFocalLength,
    focalMaxMm: optionalFocalLength,
    apertureMin: optionalAperture,
    apertureMax: optionalAperture,
    lengthMm: optionalInt,
    diameterMm: optionalInt,
    weightGrams: optionalInt,
    filterThreadMm: optionalInt,
    elements: optionalInt,
    groups: optionalInt,
    releaseYear: z.preprocess(
      blank,
      z
        .number('Enter a year')
        .int('Enter a year')
        .min(1800, 'Enter a year from 1800 on')
        .max(new Date().getFullYear() + 2, 'This year is too far ahead')
        .optional()
    ),
    purchaseDate: z
      .string()
      .optional()
      .transform((v) => v || undefined),
    purchasePrice: optionalMoney,
    estimatedValue: optionalMoney,
    storageLocation: optionalText(lensLimits.storageLocation),
    tags: z
      .string()
      .max(lensLimits.tags, tooLong(lensLimits.tags))
      .optional()
      .transform((value) => splitTags(value).join(', ') || undefined),
    // Only submitted for records that already carry a description; absent leaves it untouched.
    notes: limited(lensLimits.notes).optional(),
    currency: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, 'Use a three-letter code such as EUR')
      .transform((v) => v.toUpperCase()),
    condition: z.enum(conditions),
    ownership: z.enum(ownerships)
  })
  .superRefine((data, context) => {
    if (data.focalMinMm === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Focal length is required',
        path: ['focalMinMm']
      });
    }

    const focalType =
      data.focalType ??
      (data.focalMaxMm !== undefined && data.focalMaxMm !== data.focalMinMm ? 'zoom' : 'prime');

    if (focalType === 'zoom') {
      if (data.focalMaxMm === undefined) {
        context.addIssue({
          code: 'custom',
          message: 'Maximum focal length is required for a zoom lens',
          path: ['focalMaxMm']
        });
      } else if (data.focalMinMm !== undefined && data.focalMaxMm <= data.focalMinMm) {
        context.addIssue({
          code: 'custom',
          message: 'Maximum focal length must be greater than the minimum',
          path: ['focalMaxMm']
        });
      }
    }
  })
  .transform((data) => {
    const focalType =
      data.focalType ??
      (data.focalMaxMm !== undefined && data.focalMaxMm !== data.focalMinMm ? 'zoom' : 'prime');

    return {
      ...data,
      focalType,
      focalMaxMm: focalType === 'prime' ? data.focalMinMm : data.focalMaxMm
    };
  });

export type LensInput = z.infer<typeof lensSchema>;
export type LensEntryInput = z.infer<typeof lensEntrySchema>;

export function priceToMinor(value: number | undefined): number | null {
  return value === undefined ? null : Math.round(value * 100);
}

export function priceFromMinor(value: number | null): string {
  return value === null ? '' : (value / 100).toFixed(2);
}

export function formObject(data: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(data.entries());
}

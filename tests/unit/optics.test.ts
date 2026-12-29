/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { describe, expect, it } from 'vitest';
import { apertureClicks, distanceLabel, hyperfocalMetres, irisPaths } from '../../src/lib/optics';

describe('aperture ring', () => {
  it('clicks in third stops between the ends of the lens', () => {
    expect(apertureClicks(1.8, 4)).toEqual([1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4]);
  });

  it('keeps ends that are not third stops, without a near twin beside them', () => {
    expect(apertureClicks(1.7, 2.8)).toEqual([1.7, 2, 2.2, 2.5, 2.8]);
    expect(apertureClicks(5.6, 5.7)).toEqual([5.6, 5.7]);
  });

  it('finds the hyperfocal distance, further away on a smaller sensor', () => {
    expect(hyperfocalMetres(50, 8)).toBeCloseTo(10.47, 2);
    expect(hyperfocalMetres(50, 8, 1.5)).toBeCloseTo(15.68, 2);
  });

  it('words distances for a focusing scale', () => {
    expect([0.42, 5.23, 10.47].map(distanceLabel)).toEqual([
      '42\u00a0cm',
      '5.2\u00a0m',
      '10\u00a0m'
    ]);
  });

  it('draws a round opening wide open and nine blades once stopped down', () => {
    expect(irisPaths(1).blades).toBe('');
    expect(irisPaths(0.1).blades.match(/M/g)).toHaveLength(9);
    expect(irisPaths(0.1).blades + irisPaths(0.999).blades).not.toContain('NaN');
  });
});

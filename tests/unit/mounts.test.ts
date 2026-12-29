/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { describe, expect, it } from 'vitest';
import { mountFace } from '../../src/lib/mounts';

describe('mount faces', () => {
  it('knows a mount by the ways people write it', () => {
    expect(mountFace('Micro Four Thirds')).toEqual(mountFace('MFT'));
    expect(mountFace('Sony E-mount')).toEqual(mountFace('sony e'));
    expect(mountFace('Contax/Yashica')?.throat).toBe(48);
    expect(mountFace('M42')).toMatchObject({ kind: 'screw', throat: 42 });
  });

  it('keeps similar names apart', () => {
    expect(mountFace('Fujifilm X')?.throat).toBe(44);
    expect(mountFace('Fujica X')?.throat).toBe(49);
    expect(mountFace('Leica L')?.kind).toBe('bayonet');
    expect(mountFace('Leica L39')?.kind).toBe('screw');
  });

  it('claims nothing about a mount it does not know', () => {
    expect(mountFace('Homemade tilt adapter')).toBeNull();
  });
});

/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glassbook-download-'));
process.env.DATA_DIR = dataDir;

describe('backup download', () => {
  let route: typeof import('../../src/routes/backup/+server');

  beforeAll(async () => {
    route = await import('../../src/routes/backup/+server');
    const { paths } = await import('../../src/lib/server/config');
    // Large and incompressible, so the archive is still being written when the reader leaves.
    for (const name of ['a', 'b', 'c']) {
      fs.writeFileSync(path.join(paths.originals, name), crypto.randomBytes(4_000_000));
    }
  });

  afterAll(() => fs.rmSync(dataDir, { recursive: true, force: true }));

  // An unhandled stream error fails the run, which is how the crash shows up here.
  it('survives a download that is cancelled partway', async () => {
    const response = await route.GET();
    const reader = response.body!.getReader();
    // Read well into the first large entry before leaving.
    for (let i = 0; i < 20; i++) await reader.read();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await reader.cancel();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(response.status).toBe(200);
  });
});

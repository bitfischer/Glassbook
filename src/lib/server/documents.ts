/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { LensDocumentView } from '$lib/catalogue-types';
import { documentKinds, type DocumentKind } from '$lib/domain';
import { config, paths } from '$lib/server/config';
import { sqlite } from '$lib/server/db';

export const MAX_DOCUMENTS_PER_LENS = 20;

const columns = `id, lens_id AS lensId, original_name AS originalName, mime_type AS mimeType,
  size_bytes AS sizeBytes, kind, created_at AS createdAt`;

// The type comes from the file's own bytes, never from what the browser claims.
export function sniffDocument(bytes: Uint8Array): string | null {
  const starts = (...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return 'application/pdf';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') {
    return 'image/webp';
  }
  if (bytes.includes(0)) return null;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return 'text/plain';
  } catch {
    return null;
  }
}

export function listDocuments(lensId?: number): LensDocumentView[] {
  const where = lensId === undefined ? '' : 'WHERE lens_id = ?';
  return sqlite
    .prepare(`SELECT ${columns} FROM lens_documents ${where} ORDER BY created_at DESC, id DESC`)
    .all(...(lensId === undefined ? [] : [lensId])) as LensDocumentView[];
}

export function getDocumentFile(id: number) {
  const row = sqlite
    .prepare(
      `SELECT storage_key AS storageKey, original_name AS originalName, mime_type AS mimeType
       FROM lens_documents WHERE id = ?`
    )
    .get(id) as { storageKey: string; originalName: string; mimeType: string } | undefined;
  return row ? { ...row, filename: path.join(paths.documents, row.storageKey) } : undefined;
}

export async function addDocument(lensId: number, file: File, kind: string): Promise<number> {
  if (!file.size) throw new Error('Choose a file to attach.');
  if (file.size > config.maxUploadBytes) {
    throw new Error(
      `Documents must be smaller than ${Math.round(config.maxUploadBytes / 1024 / 1024)} MB.`
    );
  }
  const { count } = sqlite
    .prepare('SELECT COUNT(*) AS count FROM lens_documents WHERE lens_id = ?')
    .get(lensId) as { count: number };
  if (count >= MAX_DOCUMENTS_PER_LENS) {
    throw new Error(`A lens can hold up to ${MAX_DOCUMENTS_PER_LENS} documents.`);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffDocument(bytes);
  if (!mimeType) throw new Error('Attach a PDF, an image (JPEG, PNG, WebP) or a text file.');

  const storageKey = randomUUID();
  const filename = path.join(paths.documents, storageKey);
  await fs.writeFile(filename, bytes, { flag: 'wx', mode: 0o600 });
  try {
    const name = path.basename(file.name.replace(/\\/g, '/')).slice(0, 200) || 'document';
    const result = sqlite
      .prepare(
        `INSERT INTO lens_documents
          (lens_id, storage_key, original_name, mime_type, size_bytes, kind, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        lensId,
        storageKey,
        name,
        mimeType,
        bytes.length,
        documentKinds.includes(kind as DocumentKind) ? kind : 'other',
        Date.now()
      );
    return Number(result.lastInsertRowid);
  } catch (cause) {
    await fs.rm(filename, { force: true });
    throw cause;
  }
}

export async function deleteDocument(id: number, lensId: number): Promise<boolean> {
  const row = sqlite
    .prepare('SELECT storage_key AS storageKey FROM lens_documents WHERE id = ? AND lens_id = ?')
    .get(id, lensId) as { storageKey: string } | undefined;
  if (!row) return false;
  sqlite.prepare('DELETE FROM lens_documents WHERE id = ?').run(id);
  await fs.rm(path.join(paths.documents, row.storageKey), { force: true });
  return true;
}

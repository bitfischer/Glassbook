/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { error } from '@sveltejs/kit';
import fs from 'node:fs/promises';
import { getDocumentFile } from '$lib/server/documents';

export const GET = async ({ params }) => {
  const document = getDocumentFile(Number(params.id));
  if (!document) throw error(404, 'Document not found');
  const bytes = await fs.readFile(document.filename).catch(() => {
    throw error(404, 'The file for this document is missing');
  });
  const type = document.mimeType === 'text/plain' ? 'text/plain; charset=utf-8' : document.mimeType;
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': type,
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
      'Cache-Control': 'private, no-store'
    }
  });
};

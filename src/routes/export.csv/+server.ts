/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

import { lensesToCsv } from '$lib/server/csv';
import { listLenses } from '$lib/server/lenses';

export const GET = ({ url }) => {
  const date = new Date().toISOString().slice(0, 10);
  // The byte-order mark makes spreadsheet programs read the file as UTF-8.
  return new Response(
    '\ufeff' +
      lensesToCsv(
        url.searchParams.has('template') ? [] : listLenses(new URLSearchParams({ sort: 'name' }))
      ),
    {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="glassbook-lenses-${date}.csv"`,
        'Cache-Control': 'no-store'
      }
    }
  );
};

/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

// Shared by the server and the offline mirror so both answer a search identically.

export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

// Every word has to appear somewhere in the record, in any order. "Quoted words" stay together.
export function matchesSearch(searchText: string, query: string): boolean {
  const haystack = foldText(searchText);
  const terms = foldText(query).match(/"[^"]*"?|[^\s"]+/g) ?? [];
  return terms.every((term) => haystack.includes(term.replaceAll('"', '').trim()));
}

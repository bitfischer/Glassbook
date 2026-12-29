/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

// Pure, browser-safe counterparts of the SQL in `$lib/server/lenses`. They let the offline mirror
// answer the same questions as the server; tests/unit/offline.test.ts keeps both in step.

import type {
  CollectionSummary,
  Facets,
  LensEntryView,
  LensView,
  PeerLens
} from '$lib/catalogue-types';
import { classicFocal, columnOf, equivalent } from '$lib/focal-columns';
import { cropFactor } from '$lib/optics';
import type { MatchingLens } from '$lib/challenges';
import { splitTags } from '$lib/domain';
import { matchesSearch } from '$lib/search';

const STORY_LENGTH = 280;

// SQLite's NOCASE only folds ASCII letters.
function fold(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
}

function compareText(a: string, b: string): number {
  const left = fold(a);
  const right = fold(b);
  return left < right ? -1 : left > right ? 1 : 0;
}

// SQLite sorts NULL below every value, so DESC puts it last.
function compareNumberDesc(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

function eraGroup(lens: LensView): number {
  if (lens.releaseYear === null) return 2;
  return lens.releaseYear < 2000 ? 0 : 1;
}

function byName(a: LensView, b: LensView): number {
  return compareText(a.manufacturer, b.manufacturer) || compareText(a.model, b.model);
}

const sorters: Record<string, (a: LensView, b: LensView, direction: 1 | -1) => number> = {
  name: (a, b) => byName(a, b),
  year: (a, b) =>
    compareNumberDesc(a.releaseYear, b.releaseYear) || compareText(a.manufacturer, b.manufacturer),
  era: (a, b) =>
    eraGroup(a) - eraGroup(b) || compareNumberDesc(a.releaseYear, b.releaseYear) || byName(a, b),
  added: (a, b, direction) => direction * (a.createdAt - b.createdAt || a.id - b.id),
  weight: (a, b) => compareNumberDesc(a.weightGrams, b.weightGrams),
  price: (a, b) => compareNumberDesc(a.purchasePriceMinor, b.purchasePriceMinor)
};

export function filterLenses(all: LensView[], params: URLSearchParams): LensView[] {
  const q = params.get('q')?.trim();
  const tag = params.get('tag')?.toLowerCase();
  const manufacturer = params.get('manufacturer');
  const mount = params.get('mount');
  const condition = params.get('condition');
  const ownership = params.get('ownership');
  const focalType = params.get('focalType');
  const era = params.get('era');
  const photo = params.get('photo');
  const focalLength = Number(params.get('focal'));
  const year = Number(params.get('year'));
  const decade = Number(params.get('decade'));

  const matches = all.filter((lens) => {
    if (q && !matchesSearch(lens.searchText, q)) return false;
    if (tag && !splitTags(lens.tags).some((item) => item.toLowerCase() === tag)) return false;
    if (manufacturer && lens.manufacturer !== manufacturer) return false;
    if (mount && lens.mount !== mount) return false;
    if (condition && lens.condition !== condition) return false;
    if (ownership && lens.ownership !== ownership) return false;
    if (focalType === 'prime') {
      if (lens.focalMinMm === null || lens.focalMaxMm !== lens.focalMinMm) return false;
    } else if (focalType === 'zoom') {
      if (
        lens.focalMinMm === null ||
        lens.focalMaxMm === null ||
        lens.focalMaxMm <= lens.focalMinMm
      )
        return false;
    }
    if (era === 'vintage' && !(lens.releaseYear !== null && lens.releaseYear < 2000)) return false;
    if (era === 'modern' && !(lens.releaseYear !== null && lens.releaseYear >= 2000)) return false;
    if (photo === 'none' && lens.photoIds.length) return false;
    if (photo === 'has' && !lens.photoIds.length) return false;
    if (Number.isFinite(focalLength) && focalLength > 0) {
      if (
        lens.focalMinMm === null ||
        lens.focalMaxMm === null ||
        lens.focalMinMm > focalLength ||
        lens.focalMaxMm < focalLength
      )
        return false;
    }
    if (Number.isInteger(year) && year >= 1800 && year <= 2200 && lens.releaseYear !== year)
      return false;
    if (Number.isInteger(decade) && decade >= 1800 && decade <= 2200) {
      if (lens.releaseYear === null || lens.releaseYear < decade || lens.releaseYear > decade + 9)
        return false;
    }
    return true;
  });

  const sorter = sorters[params.get('sort') ?? 'added'] ?? sorters.added;
  const direction = params.get('order') === 'asc' ? 1 : -1;
  // Ties keep insertion order, which is what SQLite's scan gives the server.
  return matches.sort((a, b) => sorter(a, b, direction) || a.id - b.id);
}

export function summarize(lenses: LensView[]): CollectionSummary {
  const owned = lenses.filter((lens) => lens.ownership === 'owned');
  return {
    total: lenses.length,
    owned: owned.length,
    manufacturers: new Set(lenses.map((lens) => lens.manufacturerId)).size,
    ownedManufacturers: new Set(owned.map((lens) => lens.manufacturerId)).size,
    valueMinor: owned.reduce((sum, lens) => sum + (lens.purchasePriceMinor ?? 0), 0)
  };
}

export function collectTags(lenses: Pick<LensView, 'tags'>[]): string[] {
  return splitTags(lenses.map((lens) => lens.tags ?? '').join(',')).sort((a, b) =>
    a.localeCompare(b)
  );
}

const HOME_RECENT = 4;
const HOME_SIMILAR = 7;
const HOME_MEMORIES = 3;

// The lenses either side of one, in name order.
export function neighboursOf(lenses: LensView[], id: number) {
  const ordered = [...lenses].sort((a, b) => byName(a, b) || a.id - b.id);
  const at = ordered.findIndex((lens) => lens.id === id);
  const link = (lens: LensView | undefined) =>
    lens && { id: lens.id, name: `${lens.manufacturer} ${lens.model}` };
  return {
    previous: at > 0 ? link(ordered[at - 1]) : undefined,
    next: at >= 0 ? link(ordered[at + 1]) : undefined
  };
}

export function peersOf(lenses: LensView[]): PeerLens[] {
  return lenses
    .filter((lens) => lens.ownership === 'owned' && lens.focalMinMm !== null)
    .map((lens) => ({
      id: lens.id,
      name: `${lens.manufacturer} ${lens.model}`,
      focalMinMm: lens.focalMinMm as number,
      focalMaxMm: lens.focalMaxMm ?? (lens.focalMinMm as number),
      crop: cropFactor(lens.mount) ?? 1
    }))
    .sort((a, b) => a.focalMinMm * a.crop - b.focalMinMm * b.crop || a.id - b.id);
}

// The owned lenses closest to one, nearest first: for a prime those of its classic focal length,
// for a zoom those that share a good part of its range. Null when it stands alone.
export function similarTo(
  lens: LensView | null | undefined,
  lenses: LensView[]
): { title: string; lenses: LensView[] } | null {
  if (!lens?.focalMinMm) return null;
  const peers = peersOf(lenses).filter((peer) => peer.id !== lens.id);
  const own = equivalent({
    focalMinMm: lens.focalMinMm,
    focalMaxMm: lens.focalMaxMm ?? lens.focalMinMm,
    crop: cropFactor(lens.mount) ?? 1
  });
  const isZoom = own.min !== own.max;
  // How much of the two ranges together both can frame, in stops of magnification.
  const shared = ({ min, max }: { min: number; max: number }) =>
    Math.log(Math.min(max, own.max) / Math.max(min, own.min)) /
    Math.log(Math.max(max, own.max) / Math.min(min, own.min));
  const away = ({ min }: { min: number }) => Math.abs(Math.log(min / own.min));
  const column = columnOf(own.min);
  const near = peers
    .map((peer) => ({ id: peer.id, range: equivalent(peer) }))
    .filter(({ range }) =>
      isZoom
        ? range.min !== range.max && shared(range) >= 0.4
        : range.min === range.max && columnOf(range.min) === column
    )
    .sort(
      (a, b) =>
        (isZoom ? shared(b.range) - shared(a.range) : away(a.range) - away(b.range)) || a.id - b.id
    )
    .slice(0, HOME_SIMILAR);
  if (!near.length) return null;
  const byId = new Map(lenses.map((candidate) => [candidate.id, candidate]));
  return {
    title: isZoom ? 'Similar zooms' : `Also around ${classicFocal(column)}`,
    lenses: near.map(({ id }) => byId.get(id)!)
  };
}

// What happened on this calendar day in an earlier year: a memory first, else a lens bought. The
// oldest wins, since the longest-ago one is the least likely to be fresh in mind.
export function onThisDay(
  lenses: LensView[],
  entries: Pick<LensEntryView, 'lensId' | 'type' | 'body' | 'eventDate'>[],
  today: string
): { lensId: number; lensName: string; years: number; memory: string | null } | null {
  const isAnniversary = (date: string | null): date is string =>
    date !== null && date.slice(4) === today.slice(4) && date < today;
  const found = [
    ...entries
      .filter((entry) => entry.type === 'memory')
      .map(({ lensId, eventDate, body }) => ({ lensId, date: eventDate, memory: clip(body) })),
    ...lenses
      .filter((lens) => lens.ownership === 'owned')
      .map((lens) => ({ lensId: lens.id, date: lens.purchaseDate, memory: null }))
  ]
    .filter((event) => isAnniversary(event.date))
    .sort(
      (a, b) =>
        Number(a.memory === null) - Number(b.memory === null) || a.date!.localeCompare(b.date!)
    );
  for (const { lensId, date, memory } of found) {
    const lens = lenses.find((candidate) => candidate.id === lensId);
    if (!lens) continue;
    return {
      lensId,
      lensName: `${lens.manufacturer} ${lens.model}`,
      years: Number(today.slice(0, 4)) - Number(date!.slice(0, 4)),
      memory
    };
  }
  return null;
}

// Everything the home page shows besides the lens of the day.
export function homeArchive(
  lenses: LensView[],
  entries: Pick<LensEntryView, 'id' | 'lensId' | 'type' | 'body' | 'eventDate' | 'createdAt'>[],
  today: string,
  lensOfTheDay: LensView | null = null
) {
  const byId = new Map(lenses.map((lens) => [lens.id, lens]));
  const when = (entry: (typeof entries)[number]) =>
    entry.eventDate ?? new Date(entry.createdAt).toISOString().slice(0, 10);
  return {
    similar: similarTo(lensOfTheDay, lenses),
    anniversary: onThisDay(lenses, entries, today),
    recent: lenses
      .filter((lens) => lens.ownership === 'owned')
      .sort((a, b) => b.createdAt - a.createdAt || b.id - a.id)
      .slice(0, HOME_RECENT),
    memories: entries
      .filter((entry) => entry.type === 'memory' && byId.has(entry.lensId))
      .sort((a, b) => when(b).localeCompare(when(a)) || b.id - a.id)
      .slice(0, HOME_MEMORIES)
      .map((entry) => {
        const lens = byId.get(entry.lensId)!;
        return {
          id: entry.id,
          lensId: lens.id,
          lensName: `${lens.manufacturer} ${lens.model}`,
          date: entry.eventDate,
          text: clip(entry.body)
        };
      })
  };
}

export function buildFacets(manufacturers: string[], mounts: string[], lenses: LensView[]): Facets {
  const years = [
    ...new Set(lenses.flatMap((lens) => (lens.releaseYear === null ? [] : [lens.releaseYear])))
  ];
  return {
    manufacturers: manufacturers.map((name) => ({ name })),
    mounts: mounts.map((name) => ({ name })),
    years: years.sort((a, b) => b - a).map((year) => ({ year })),
    tags: collectTags(lenses)
  };
}

export function ownedChallengeLenses(lenses: LensView[]): (MatchingLens & { crop: number })[] {
  return lenses
    .filter((lens) => lens.ownership === 'owned' && lens.focalMinMm !== null)
    .sort(byName)
    .map((lens) => ({
      id: lens.id,
      name: `${lens.manufacturer} ${lens.model}`,
      focalMinMm: lens.focalMinMm as number,
      focalMaxMm: lens.focalMaxMm ?? (lens.focalMinMm as number),
      crop: cropFactor(lens.mount) ?? 1
    }));
}

function clip(text: string) {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  return trimmed.length > STORY_LENGTH
    ? trimmed.slice(0, STORY_LENGTH).replace(/\s+\S*$/, '') + '…'
    : trimmed;
}

// The latest dated memory, or else the lens's own notes: the reason to open its page.
export function pickStory(
  lens: Pick<LensView, 'notes'>,
  entries: Pick<LensEntryView, 'type' | 'body' | 'eventDate' | 'createdAt'>[]
): { text: string; date: string | null } | null {
  const latest = entries
    .filter((entry) => entry.type === 'memory')
    .sort((a, b) => {
      const left = a.eventDate ?? '';
      const right = b.eventDate ?? '';
      return left === right ? b.createdAt - a.createdAt : left < right ? 1 : -1;
    })[0];
  if (latest?.body.trim()) return { text: clip(latest.body), date: latest.eventDate };
  if (lens.notes?.trim()) return { text: clip(lens.notes), date: null };
  return null;
}

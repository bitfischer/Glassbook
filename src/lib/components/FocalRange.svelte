<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { PeerLens } from '$lib/catalogue-types';
  import { columnOf, columnRange, focalColumns } from '$lib/focal-columns';

  let {
    lenses,
    current,
    highlight = [],
    target
  }: {
    lenses: PeerLens[];
    current?: number;
    highlight?: number[];
    /** A focal length whose column is marked and opened first. */
    target?: number;
  } = $props();

  const columns = $derived(focalColumns(lenses));
  const totals = $derived(columns.map((column) => column.primes.length + column.zooms.length));
  const top = $derived(Math.max(1, ...totals));
  const marked = (id: number) => id === current || highlight.includes(id);

  // Open on what the page is about: today's focal length, the lens in view, else the fullest column.
  const initial = $derived.by(() => {
    if (target) return columnOf(target);
    const own = lenses.find((lens) => lens.id === current);
    return own ? columnOf(own.focalMinMm) : totals.indexOf(Math.max(...totals));
  });
  // Long columns would bury the rest of the page, so the list starts short.
  const SHORT = 6;
  let picked = $state<number>();
  let all = $state(false);
  const selected = $derived(picked ?? initial);
  const open = $derived(columns[selected]);
  const listed = $derived([...open.primes, ...open.zooms]);
  // The lens in view and today's matches are never folded away.
  const shown = $derived(
    all || listed.length <= SHORT + 2
      ? listed
      : listed.filter((lens, index) => index < SHORT || marked(lens.id))
  );
  $effect(() => {
    void current;
    void target;
    picked = undefined;
    all = false;
  });

  const range = (lens: PeerLens) =>
    lens.focalMinMm === lens.focalMaxMm
      ? `${lens.focalMinMm} mm`
      : `${lens.focalMinMm}–${lens.focalMaxMm} mm`;
  const holds = (index: number) =>
    target
      ? columnOf(target) === index
      : [...columns[index].primes, ...columns[index].zooms].some((lens) => lens.id === current);
</script>

<div class="focal-range" data-swipe-navigation-exempt>
  <p class="focal-legend">
    <span><i class="prime"></i>Primes</span>
    <span><i class="zoom"></i>Zooms, counted in each range they cover</span>
  </p>
  <div class="focal-columns" role="group" aria-label="Lenses by focal length">
    {#each columns as column, index (column.label)}
      <button
        type="button"
        class:marked={holds(index)}
        aria-pressed={index === selected}
        aria-label={`${columnRange(column)}: ${column.primes.length} primes, ${column.zooms.length} zooms`}
        onclick={() => {
          picked = index;
          all = false;
        }}
      >
        <span class="focal-plot">
          <strong>{totals[index]}</strong>
          {#if column.zooms.length}
            <i class="zoom" style:height={`${(column.zooms.length / top) * 100}%`}></i>
          {/if}
          {#if column.primes.length}
            <i class="prime" style:height={`${(column.primes.length / top) * 100}%`}></i>
          {/if}
        </span>
        <span class="focal-label">{column.label}</span>
      </button>
    {/each}
  </div>
  <p class="focal-axis">Focal length in mm. Choose a column to see its lenses.</p>

  <div class="focal-detail" aria-live="polite">
    <h3>{open.title} <span>{columnRange(open)}</span></h3>
    {#if totals[selected]}
      <ul>
        {#each shown as lens (lens.id)}
          <li>
            <a
              href={`/lenses/${lens.id}`}
              class:marked={marked(lens.id)}
              aria-current={lens.id === current ? 'true' : undefined}
              ><strong>{range(lens)}</strong><span>{lens.name}</span></a
            >
          </li>
        {/each}
      </ul>
      {#if shown.length < listed.length}
        <button type="button" class="ghost small" onclick={() => (all = true)}
          >Show all {listed.length}</button
        >
      {/if}
    {:else}
      <p class="muted">No lens here yet.</p>
    {/if}
  </div>
</div>

<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PeerLens } from '$lib/catalogue-types';
  import {
    columnOf,
    columnRange,
    equivalent,
    focalColumns,
    focalPosition
  } from '$lib/focal-columns';

  let {
    lenses,
    current,
    highlight = [],
    target,
    compact = false,
    shelf
  }: {
    lenses: PeerLens[];
    current?: number;
    highlight?: number[];
    /** A focal length whose column is marked and opened first. */
    target?: number;
    /** Primes only until a column is chosen, with the zooms summed up in one line. */
    compact?: boolean;
    /** Draws the chosen column's primes, straight under their chart. */
    shelf?: Snippet<[PeerLens[]]>;
  } = $props();

  const columns = $derived(focalColumns(lenses));
  const totals = $derived(columns.map((column) => column.primes.length + column.zooms.length));
  const top = $derived(Math.max(1, ...columns.map((column) => column.primes.length)));
  const primes = $derived(columns.reduce((sum, column) => sum + column.primes.length, 0));
  const zooms = $derived(
    lenses
      .filter((lens) => lens.focalMinMm !== lens.focalMaxMm)
      .sort(
        (a, b) =>
          equivalent(a).min - equivalent(b).min ||
          equivalent(a).max - equivalent(b).max ||
          a.id - b.id
      )
  );
  const marked = (id: number) => id === current || highlight.includes(id);

  // Open on what the page is about: today's focal length, the lens in view, else the fullest column.
  const initial = $derived.by(() => {
    if (target) return columnOf(target);
    const own = lenses.find((lens) => lens.id === current);
    if (own) return columnOf(equivalent(own).min);
    // A shelf is there for its primes, so it opens on the most of those.
    const fullest = shelf && primes ? columns.map((column) => column.primes.length) : totals;
    return fullest.indexOf(Math.max(...fullest));
  });
  // Long columns would bury the rest of the page, so the list starts short.
  const SHORT = 6;
  let picked = $state<number>();
  let all = $state(false);
  const selected = $derived(picked ?? initial);
  const open = $derived(columns[selected]);
  // The lens in view and today's matches are never folded away.
  const shown = $derived(
    all || open.primes.length <= SHORT + 2
      ? open.primes
      : open.primes.filter((lens, index) => index < SHORT || marked(lens.id))
  );
  const reaching = $derived(new Set(open.zooms.map((lens) => lens.id)));
  const select = (index: number) => {
    picked = index;
    all = false;
  };
  $effect(() => {
    void current;
    void target;
    picked = undefined;
    all = false;
  });

  const range = (min: number, max: number) => (min === max ? `${min} mm` : `${min}–${max} mm`);
  // Beyond this many the blocks would be slivers, so the column is drawn whole.
  const blocks = $derived(Boolean(shelf) && top <= 24);
  const holds = (index: number) =>
    shelf
      ? index === selected
      : target
        ? columnOf(target) === index
        : columns[index].primes.some((lens) => lens.id === current);
  const percent = (share: number) => `${share * 100}%`;
</script>

<div class="focal-range" data-swipe-navigation-exempt>
  {#if primes}
    <section class="focal-chart">
      <h3>
        Primes <span>{primes}</span>
        {#if blocks}<small>each block is one lens</small>{/if}
      </h3>
      <div class="focal-columns" role="group" aria-label="Primes by focal length">
        {#each columns as column, index (column.label)}
          {@const count = column.primes.length}
          <button
            type="button"
            class:marked={holds(index)}
            aria-pressed={index === selected}
            aria-label={`${columnRange(column)}: ${count} ${count === 1 ? 'prime' : 'primes'}`}
            onclick={() => select(index)}
          >
            <span class="focal-plot">
              <strong>{count}</strong>
              {#if blocks}
                {#each column.primes as lens (lens.id)}
                  <i class="prime block" style:height={`calc((100% - ${(top - 1) * 2}px) / ${top})`}
                  ></i>
                {/each}
              {:else if count}
                <i class="prime" style:height={percent(count / top)}></i>
              {/if}
            </span>
            <span class="focal-label">{column.label}</span>
          </button>
        {/each}
      </div>
      {#if shelf}
        <h4 class="shelf-title" aria-live="polite">
          {open.title} <span>{columnRange(open)}</span>
        </h4>
        {#key selected}
          <div class="prime-shelf" class:turned={picked !== undefined}>
            {#if open.primes.length}{@render shelf(open.primes)}{:else}
              <p>No prime here yet.</p>
            {/if}
          </div>
        {/key}
      {/if}
    </section>
  {/if}
  {#if zooms.length && compact}
    <p class="muted">
      {zooms.length === 1 ? '1 zoom is' : `${zooms.length} zooms are`} charted in the
      <a href="/lenses?view=overview">collection overview</a>.
    </p>
  {:else if zooms.length}
    <section class="focal-chart">
      <h3>Zooms <span>{zooms.length}</span> <small>each bar is one lens</small></h3>
      <div class="focal-columns focal-scale" role="group" aria-label="Zooms by focal length">
        {#each columns as column, index (column.label)}
          <button
            type="button"
            aria-pressed={index === selected}
            aria-label={`${columnRange(column)}: ${column.zooms.length} ${column.zooms.length === 1 ? 'zoom' : 'zooms'}`}
            onclick={() => select(index)}><span class="focal-label">{column.label}</span></button
          >
        {/each}
      </div>
      <div class="focal-spans">
        <span class="focal-band" style:left={percent(selected / columns.length)}></span>
        {#if target}
          <span class="focal-target" style:left={percent(focalPosition(target))}></span>
        {/if}
        <ul>
          {#each zooms as lens (lens.id)}
            {@const { min, max } = equivalent(lens)}
            <li>
              <a
                href={`/lenses/${lens.id}`}
                class:marked={marked(lens.id)}
                class:outside={!reaching.has(lens.id) && !marked(lens.id)}
                aria-current={lens.id === current ? 'true' : undefined}
              >
                <span class="focal-name"
                  ><strong>{range(min, max)}</strong>
                  {lens.name}{#if lens.crop !== 1}<small
                      >APS-C, {range(lens.focalMinMm, lens.focalMaxMm)}</small
                    >{/if}</span
                >
                <span class="focal-track" aria-hidden="true"
                  ><i
                    style:left={percent(focalPosition(min))}
                    style:width={percent(focalPosition(max) - focalPosition(min))}
                  ></i></span
                >
              </a>
            </li>
          {/each}
        </ul>
      </div>
    </section>
  {/if}
  <p class="focal-axis">
    Full-frame equivalent in mm: APS-C lenses count at 1.5×. Each column covers the focal lengths
    around its number; choose one to see which lenses those are.
  </p>

  {#if shelf && open.zooms.length}
    <p class="muted">
      {open.zooms.length === 1 ? '1 zoom reaches' : `${open.zooms.length} zooms reach`} the {open.label}&nbsp;mm
      column, shown in full colour above.
    </p>
  {/if}
  {#if !shelf}
    <div class="focal-detail" hidden={compact && picked === undefined}>
      <h3 aria-live="polite">{open.title} <span>{columnRange(open)}</span></h3>
      {#if shown.length}
        <h4>Primes</h4>
        <ul>
          {#each shown as lens (lens.id)}
            <li>
              <a
                href={`/lenses/${lens.id}`}
                class:marked={marked(lens.id)}
                aria-current={lens.id === current ? 'true' : undefined}
                ><strong>{range(equivalent(lens).min, equivalent(lens).max)}</strong><span
                  >{lens.name}{#if lens.crop !== 1}<small
                      >APS-C, {range(lens.focalMinMm, lens.focalMaxMm)}</small
                    >{/if}</span
                ></a
              >
            </li>
          {/each}
        </ul>
        {#if shown.length < open.primes.length}
          <button type="button" class="ghost small" onclick={() => (all = true)}
            >Show all {open.primes.length}</button
          >
        {/if}
      {/if}
      {#if open.zooms.length}
        <p class="muted">
          {open.zooms.length === 1 ? '1 zoom reaches' : `${open.zooms.length} zooms reach`} this range,
          shown in full colour above.
        </p>
      {:else if !shown.length}
        <p class="muted">No lens here yet.</p>
      {/if}
    </div>
  {/if}
</div>

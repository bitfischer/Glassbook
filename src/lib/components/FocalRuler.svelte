<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { PeerLens } from '$lib/catalogue-types';
  import { FOCAL_MARKS, focalScale } from '$lib/optics';

  let {
    lenses,
    current,
    highlight = [],
    target,
    label = 'Focal lengths in your collection'
  }: {
    lenses: PeerLens[];
    current?: number;
    highlight?: number[];
    /** A focal length to point out on the scale. */
    target?: number;
    label?: string;
  } = $props();

  // Marks closer than a target move to their own lane. A large collection would make 44px lanes
  // taller than the screen, so it gets 24px targets, the accessibility minimum.
  const ROOMY = 44;
  const COMPACT = 24;
  const MAX_ROOMY_LANES = 6;

  let width = $state(960);
  let pointed = $state<number>();
  const position = $derived(
    focalScale([
      ...lenses.flatMap((l) => [l.focalMinMm, l.focalMaxMm]),
      ...(target ? [target] : [])
    ])
  );
  function arrange(size: number) {
    const gap = (size / Math.max(width, 1)) * 100;
    const lanes: number[] = [];
    const marks = [...lenses]
      .sort((a, b) => a.focalMinMm - b.focalMinMm || a.id - b.id)
      .map((lens) => {
        const start = position(lens.focalMinMm);
        const end = position(lens.focalMaxMm);
        let lane = lanes.findIndex((edge) => start - edge >= gap);
        if (lane < 0) lane = lanes.length;
        lanes[lane] = end;
        return { ...lens, start, size: end - start, lane };
      });
    return { marks, lanes: Math.max(lanes.length, 1), size };
  }
  const placed = $derived.by(() => {
    const roomy = arrange(ROOMY);
    return roomy.lanes > MAX_ROOMY_LANES ? arrange(COMPACT) : roomy;
  });
  const shown = $derived(
    lenses.find((l) => l.id === pointed) ?? lenses.find((l) => l.id === current)
  );
  const range = (lens: PeerLens) =>
    lens.focalMinMm === lens.focalMaxMm
      ? `${lens.focalMinMm} mm`
      : `${lens.focalMinMm}–${lens.focalMaxMm} mm`;
</script>

<div class="ruler" data-swipe-navigation-exempt>
  <div class="ruler-track" bind:clientWidth={width}>
    {#if target}
      <span class="ruler-target" style:left={`${position(target)}%`} aria-hidden="true"></span>
    {/if}
    <ul
      class="ruler-marks"
      style:--lanes={placed.lanes}
      style:--lane={`${placed.size}px`}
      aria-label={label}
    >
      {#each placed.marks as mark (mark.id)}
        <li
          style:left={`${mark.start}%`}
          style:width={`${mark.size}%`}
          style:bottom={`calc(${mark.lane} * var(--lane))`}
        >
          <a
            class:current={mark.id === current || highlight.includes(mark.id)}
            class:zoom={mark.size > 0}
            href={`/lenses/${mark.id}`}
            aria-label={`${mark.name}, ${range(mark)}`}
            aria-current={mark.id === current ? 'true' : undefined}
            onpointerenter={() => (pointed = mark.id)}
            onpointerleave={() => (pointed = undefined)}
            onfocus={() => (pointed = mark.id)}
            onblur={() => (pointed = undefined)}
          ></a>
        </li>
      {/each}
    </ul>
    <div class="ruler-scale" aria-hidden="true">
      {#each FOCAL_MARKS as mm}
        <span style:left={`${position(mm)}%`}>{mm}</span>
      {/each}
    </div>
  </div>
  <p class="ruler-readout">
    {#if shown}<strong>{range(shown)}</strong> {shown.name}{:else}Focal length in mm. Point at a
      mark to name the lens.{/if}
  </p>
</div>

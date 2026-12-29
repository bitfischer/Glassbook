<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { zoomMarks } from '$lib/optics';

  let {
    min,
    max,
    focalMm = $bindable()
  }: { min: number; max: number; focalMm: number | null } = $props();

  // Whole millimetres, unless the lens itself starts or ends between two.
  const step = $derived(Number.isInteger(min) && Number.isInteger(max) ? 1 : 0.1);
  const share = (mm: number) => ((mm - min) / (max - min)) * 100;
</script>

<div class="aperture-dial focal-dial">
  <div class="aperture-scale" aria-hidden="true">
    <div class="aperture-track">
      <span style:left="0" style:width="100%"></span>
      <i style:left={`${share(focalMm ?? min)}%`}></i>
    </div>
    <div class="aperture-stops">
      {#each zoomMarks(min, max) as mark (mark)}
        <span style:left={`${share(mark)}%`}>{mark}</span>
      {/each}
    </div>
  </div>
  <input
    type="range"
    {min}
    {max}
    {step}
    bind:value={focalMm}
    aria-label="Zoom ring"
    aria-describedby="angle-of-view"
    aria-valuetext={`${focalMm} mm`}
    style:--from-share={0}
    style:--span-share={1}
  />
</div>

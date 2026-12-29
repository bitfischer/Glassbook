<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { APERTURE_STOPS, apertureScale } from '$lib/optics';

  // `at` places the marker while a ring is turned; the ring then speaks for the drawing.
  let { widest, smallest, at }: { widest: number; smallest: number | null; at?: number } = $props();
  const from = $derived(apertureScale(widest));
  const to = $derived(smallest ? apertureScale(smallest) : from);
</script>

<div
  class="aperture-scale"
  role="img"
  aria-hidden={at ? 'true' : undefined}
  aria-label={smallest
    ? `Aperture range f/${widest} to f/${smallest}`
    : `Maximum aperture f/${widest}`}
>
  <div class="aperture-track">
    <span style:left={`${from}%`} style:width={`${Math.max(to - from, 0)}%`}></span>
    <i style:left={`${at ? apertureScale(at) : from}%`}></i>
  </div>
  <div class="aperture-stops" aria-hidden="true">
    {#each APERTURE_STOPS as stop}
      <span style:left={`${apertureScale(stop)}%`}>{stop}</span>
    {/each}
  </div>
</div>

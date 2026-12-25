<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { cropFactor, diagonalAngle } from '$lib/optics';

  let { min, max, mount }: { min: number; max: number; mount: string | null } = $props();

  const wide = $derived(diagonalAngle(min));
  const tight = $derived(diagonalAngle(max));
  const crop = $derived(cropFactor(mount));
  const zoom = $derived(max !== min);

  function wedge(angle: number) {
    const half = (angle / 2) * (Math.PI / 180);
    const r = 92;
    const x = 8 + r * Math.cos(half);
    const dy = r * Math.sin(half);
    return `M8 80 L${x} ${80 - dy} A${r} ${r} 0 0 1 ${x} ${80 + dy} Z`;
  }
  const round = (n: number) => Math.round(n * (n < 10 ? 10 : 1)) / (n < 10 ? 10 : 1);
</script>

<figure class="angle">
  <svg viewBox="0 0 108 160" aria-hidden="true">
    <path class="angle-wide" d={wedge(wide)} />
    {#if zoom}<path class="angle-tight" d={wedge(tight)} />{/if}
    <circle cx="8" cy="80" r="4" />
  </svg>
  <figcaption>
    <strong>{zoom ? `${round(wide)}°–${round(tight)}°` : `${round(wide)}°`}</strong>
    angle of view, diagonal on full frame
    {#if crop}
      <span>
        On this mount it frames like {Math.round(min * crop)}{zoom
          ? `–${Math.round(max * crop)}`
          : ''} mm.
      </span>
    {/if}
  </figcaption>
</figure>

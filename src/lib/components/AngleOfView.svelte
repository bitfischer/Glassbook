<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { cropFactor, diagonalAngle } from '$lib/optics';

  // `at` is where the zoom ring stands; a prime only ever has the one angle.
  let {
    min,
    max,
    at = min,
    mount
  }: { min: number; max: number; at?: number; mount: string | null } = $props();

  // A smaller sensor sees less of the image, so the mount decides the real angle.
  const crop = $derived(cropFactor(mount));
  const wide = $derived(diagonalAngle(min * (crop ?? 1)));
  const tight = $derived(diagonalAngle(max * (crop ?? 1)));
  const now = $derived(diagonalAngle(at * (crop ?? 1)));
  const zoom = $derived(max !== min);

  function wedge(angle: number) {
    const half = (angle / 2) * (Math.PI / 180);
    const r = 92;
    const x = 8 + r * Math.cos(half);
    const dy = r * Math.sin(half);
    return `M8 80 L${x} ${80 - dy} A${r} ${r} 0 0 1 ${x} ${80 + dy} Z`;
  }
  // Only as tall as the widest wedge, so a long lens leaves no empty room around it.
  const halfHeight = $derived(Math.max(92 * Math.sin((wide / 2) * (Math.PI / 180)), 6) + 2);
  const round = (n: number) => Math.round(n * (n < 10 ? 10 : 1)) / (n < 10 ? 10 : 1);
</script>

<figure class="angle">
  <svg viewBox={`0 ${80 - halfHeight} 108 ${2 * halfHeight}`} aria-hidden="true">
    <path class="angle-wide" d={wedge(wide)} />
    {#if zoom}<path class="angle-tight" d={wedge(now)} />{/if}
    <circle cx="8" cy="80" r="4" />
  </svg>
  <figcaption id="angle-of-view">
    <strong>{round(now)}°{zoom ? ` at ${at}\u00a0mm` : ''}</strong>
    angle of view, diagonal {crop ? 'on this mount’s smaller sensor' : 'on full frame'}
    {#if crop}
      <span>
        Frames like {Math.round(at * crop)}&nbsp;mm on full frame.
      </span>
    {/if}
    {#if zoom}<span>The whole zoom covers {round(wide)}° to {round(tight)}°.</span>{/if}
  </figcaption>
</figure>

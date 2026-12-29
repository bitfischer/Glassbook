<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { onMount } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import ApertureScale from '$lib/components/ApertureScale.svelte';
  import {
    apertureClicks,
    apertureScale,
    cropFactor,
    distanceLabel,
    hyperfocalMetres,
    irisPaths
  } from '$lib/optics';

  let {
    widest,
    smallest,
    focalMm,
    zoom,
    mount
  }: {
    widest: number;
    smallest: number;
    focalMm: number | null;
    zoom: boolean;
    mount: string | null;
  } = $props();

  const clicks = $derived(apertureClicks(widest, smallest));
  // The ring rests wide open, as a lens does on the shelf.
  let click = $state(0);
  const fNumber = $derived(clicks[click] ?? widest);
  const from = $derived(apertureScale(widest));
  const to = $derived(apertureScale(smallest));

  let still = false;
  onMount(() => {
    still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  // The opening's diameter follows the f-number, so each full stop halves its area.
  const opening = new Tween(1, { duration: 180, easing: cubicOut });
  $effect(() => {
    void opening.set(widest / fNumber, still ? { duration: 0 } : undefined);
  });
  const iris = $derived(irisPaths(opening.current));

  const focus = $derived(
    focalMm ? hyperfocalMetres(focalMm, fNumber, cropFactor(mount) ?? 1) : null
  );
  const advice = $derived(
    focus &&
      `${zoom ? `At ${focalMm}\u00a0mm, focus` : 'Focus'} at ${distanceLabel(focus)} and everything from ${distanceLabel(focus / 2)} to infinity looks sharp.`
  );
</script>

<div class="aperture-ring">
  <div class="aperture-dial">
    <ApertureScale {widest} {smallest} at={fNumber} />
    <input
      type="range"
      min="0"
      max={clicks.length - 1}
      step="1"
      bind:value={click}
      aria-label="Aperture ring"
      aria-describedby="ring-advice"
      aria-valuetext={`f/${fNumber}`}
      style:--from-share={from / 100}
      style:--span-share={(to - from) / 100}
    />
  </div>
  <div class="iris">
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <circle class="iris-barrel" r="47" />
      <path class="iris-opening" d={iris.opening} />
      <path class="iris-blades" d={iris.blades} />
    </svg>
    <p id="ring-advice">
      <strong>ƒ/{fNumber}</strong>
      {advice ?? 'Turn the ring to stop the lens down.'}
    </p>
  </div>
</div>

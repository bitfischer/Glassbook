<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { LensView } from '$lib/catalogue-types';
  import { cropFactor, focalLabel, unbroken } from '$lib/optics';

  // The lenses on a `.prime-shelf`: a grid, or on phones a strip to push sideways.
  let { lenses }: { lenses: LensView[] } = $props();

  const framesLike = (lens: LensView) => {
    const crop = cropFactor(lens.mount);
    if (!crop || !lens.focalMinMm) return null;
    const [min, max] = [lens.focalMinMm, lens.focalMaxMm ?? lens.focalMinMm].map((mm) =>
      Math.round(mm * crop)
    );
    return min === max ? `${min}` : `${min}–${max}`;
  };
</script>

<ul>
  {#each lenses as lens (lens.id)}
    <li>
      <a href={`/lenses/${lens.id}`}>
        <span class="shelf-photo">
          {#if lens.coverId}
            <img src={`/images/${lens.coverId}/thumbnail`} alt="" loading="lazy" />
          {:else}
            <span class="focal-stand-in" aria-hidden="true">{focalLabel(lens)}</span>
          {/if}
        </span>
        <span class="shelf-figures"
          >{focalLabel(lens)}{#if lens.apertureMin}&ensp;ƒ/{lens.apertureMin}{/if}</span
        >
        <span class="shelf-name">{lens.manufacturer} {unbroken(lens.model)}</span>
        {#if framesLike(lens)}<small>Frames like {framesLike(lens)}&nbsp;mm</small>{/if}
      </a>
    </li>
  {/each}
</ul>

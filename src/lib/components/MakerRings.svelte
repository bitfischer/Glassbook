<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { MakerTally } from '$lib/insights';

  let {
    makers,
    top,
    href
  }: { makers: MakerTally[]; top: number; href: (maker: string) => string } = $props();

  // The ring has a notch for every lens of the biggest maker; each maker fills in its own.
  const NOTCH = 0.84;
  const filled = (count: number) =>
    `${`${NOTCH} ${1 - NOTCH} `.repeat(count - 1)}${NOTCH} ${top - count + 1 - NOTCH}`;
</script>

<ul class="maker-rings">
  {#each makers as maker (maker.label)}
    <li>
      <a
        href={href(maker.label)}
        aria-label={`${maker.label}, ${maker.count} ${maker.count === 1 ? 'lens' : 'lenses'}`}
      >
        <span class="maker-ring" style:--notch={`${360 / top}deg`}>
          <span class="maker-glass">
            {#if maker.coverId}
              <img src={`/images/${maker.coverId}/thumbnail`} alt="" loading="lazy" />
            {:else}{maker.label.slice(0, 1)}{/if}
          </span>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r="47"
              pathLength={top}
              stroke-dasharray={`${NOTCH} ${1 - NOTCH}`}
            ></circle>
            <circle
              class="filled"
              cx="50"
              cy="50"
              r="47"
              pathLength={top}
              stroke-dasharray={filled(maker.count)}
            ></circle>
          </svg>
        </span>
        <span class="maker-label"
          ><span class="maker-name">{maker.label}</span>
          <span class="maker-count">{maker.count}</span></span
        >
      </a>
    </li>
  {/each}
</ul>

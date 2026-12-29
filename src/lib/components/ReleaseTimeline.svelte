<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { Decade } from '$lib/insights';

  let { decades, href }: { decades: Decade[]; href: (decade: number) => string } = $props();

  const peak = $derived(Math.max(1, ...decades.flatMap((decade) => decade.years)));
  // Beyond this many the blocks would be slivers, so a year is drawn whole.
  const blocks = $derived(peak <= 24);
  const height = (count: number) =>
    blocks ? `calc((100% - ${(peak - 1) * 2}px) / ${peak})` : `${(count / peak) * 100}%`;
</script>

{#snippet skyline(decade: Decade)}
  <span class="release-years" aria-hidden="true">
    {#each decade.years as count}
      <span>
        {#each { length: blocks ? count : Math.min(count, 1) }}
          <i style:height={height(count)}></i>
        {/each}
      </span>
    {/each}
  </span>
  <span class="release-label">{decade.from}s</span>
  <strong>{decade.count || '–'}</strong>
{/snippet}

<ul class="release-timeline">
  {#each decades as decade (decade.from)}
    <li>
      {#if decade.count}
        <a
          href={href(decade.from)}
          aria-label={`${decade.from}s, ${decade.count} ${decade.count === 1 ? 'lens' : 'lenses'}`}
          >{@render skyline(decade)}</a
        >
      {:else}
        <span class="release-empty">{@render skyline(decade)}</span>
      {/if}
    </li>
  {/each}
</ul>

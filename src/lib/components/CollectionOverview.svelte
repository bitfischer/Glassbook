<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { LensView, PeerLens } from '$lib/catalogue-types';
  import LensShelf from '$lib/components/LensShelf.svelte';
  import FocalRange from '$lib/components/FocalRange.svelte';
  import MakerRings from '$lib/components/MakerRings.svelte';
  import ReleaseTimeline from '$lib/components/ReleaseTimeline.svelte';
  import { collectionInsights, NO_MOUNT } from '$lib/insights';
  import { peersOf } from '$lib/offline/catalogue';
  import { equivalent } from '$lib/focal-columns';
  import { parseAperture } from '$lib/optics';

  let {
    lenses,
    filterHref
  }: {
    lenses: LensView[];
    /** Where the collection shows only the lenses with these attributes. */
    filterHref: (filter: Record<string, string>) => string;
  } = $props();
  const insights = $derived(collectionInsights(lenses));
  const peers = $derived(peersOf(lenses));
  const byId = $derived(new Map(lenses.map((lens) => [lens.id, lens])));
  // By focal length, and the fastest first among equals: a row of fifties differs by its aperture.
  const speed = (lens: LensView) => parseAperture(lens.apertureMin) ?? Infinity;
  const shelved = (primes: PeerLens[]) =>
    primes
      .map((peer) => ({ mm: equivalent(peer).min, lens: byId.get(peer.id)! }))
      .sort((a, b) => a.mm - b.mm || speed(a.lens) - speed(b.lens) || a.lens.id - b.lens.id)
      .map(({ lens }) => lens);
  // Folding away a single row would save nothing.
  const shownMakers = $derived(insights.makers.length === 10 ? 10 : 9);
  const topMaker = $derived(insights.makers[0]?.count ?? 1);
  const topMount = $derived(insights.mounts[0]?.count ?? 1);
  // The charts count owned lenses, so a filter from them must find the same ones.
  const linkTo = (filter: Record<string, string>) =>
    filterHref(insights.owned < lenses.length ? { ...filter, ownership: 'owned' } : filter);
</script>

{#snippet shelf(primes: PeerLens[])}
  <LensShelf lenses={shelved(primes)} />
{/snippet}

<div class="overview">
  {#if insights.owned < lenses.length}
    <p class="muted overview-wide">
      Charts count your {insights.owned} owned
      {insights.owned === 1 ? 'lens' : 'lenses'}. Sold, wishlist and borrowed lenses are left out.
    </p>
  {/if}
  <section class="overview-wide">
    <h2>Focal range</h2>
    {#if peers.length}
      <FocalRange lenses={peers} {shelf} />
    {:else}
      <p class="muted">No owned lens here has a focal length.</p>
    {/if}
  </section>

  {#if insights.makers.length}
    <section class="overview-wide">
      <h2>Makers</h2>
      {#if topMaker > 1}<p class="chart-note">Each notch on a ring is one lens.</p>{/if}
      <MakerRings
        makers={insights.makers.slice(0, shownMakers)}
        top={topMaker}
        href={(manufacturer) => linkTo({ manufacturer })}
      />
      {#if insights.makers.length > shownMakers}
        <details class="gap">
          <summary><span>{insights.makers.length - shownMakers} more makers</span></summary>
          <MakerRings
            makers={insights.makers.slice(shownMakers)}
            top={topMaker}
            href={(manufacturer) => linkTo({ manufacturer })}
          />
        </details>
      {/if}
    </section>
  {/if}

  {#if insights.decades.length}
    <section class="overview-wide">
      <h2>Released</h2>
      <p class="chart-note">Each block is one lens, in its year.</p>
      <ReleaseTimeline
        decades={insights.decades}
        href={(decade) => linkTo({ decade: String(decade) })}
      />
    </section>
  {/if}

  <section>
    <h2>Mounts</h2>
    <ul class="bars">
      {#each insights.mounts as { label, count } (label)}
        <li>
          <svelte:element
            this={label === NO_MOUNT ? 'span' : 'a'}
            class="bar-row"
            href={label === NO_MOUNT ? undefined : linkTo({ mount: label })}
          >
            <span>{label}</span>
            <span class="bar" aria-hidden="true"
              ><i style:width={`${(count / topMount) * 100}%`}></i></span
            >
            <strong>{count}</strong>
          </svelte:element>
        </li>
      {/each}
    </ul>
  </section>

  {#if insights.gaps.length}
    <section>
      <h2>Still to record</h2>
      {#each insights.gaps as gap}
        <details class="gap">
          <summary><span>{gap.label}</span><strong>{gap.lenses.length}</strong></summary>
          <ul>
            {#each gap.lenses as lens}
              <li><a href={`/lenses/${lens.id}`}>{lens.manufacturer} {lens.model}</a></li>
            {/each}
          </ul>
        </details>
      {/each}
    </section>
  {/if}
</div>

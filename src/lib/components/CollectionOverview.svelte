<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import type { LensView, PeerLens } from '$lib/catalogue-types';
  import FocalRange from '$lib/components/FocalRange.svelte';
  import { collectionInsights, type Tally } from '$lib/insights';
  import { peersOf } from '$lib/offline/catalogue';
  import { equivalent } from '$lib/focal-columns';
  import { focalLabel, money, parseAperture, unbroken } from '$lib/optics';

  let { lenses }: { lenses: LensView[] } = $props();
  const insights = $derived(collectionInsights(lenses));
  const peers = $derived(peersOf(lenses));
  const byId = $derived(new Map(lenses.map((lens) => [lens.id, lens])));
  // By focal length, and the fastest first among equals: a row of fifties differs by its aperture.
  const speed = (lens: LensView) => parseAperture(lens.apertureMin) ?? Infinity;
  const shelved = (primes: PeerLens[]) =>
    primes
      .map((peer) => ({ mm: equivalent(peer).min, lens: byId.get(peer.id)! }))
      .sort((a, b) => a.mm - b.mm || speed(a.lens) - speed(b.lens) || a.lens.id - b.lens.id);
  // Folding away a single row would save nothing.
  const shownMakers = $derived(insights.makers.length === 9 ? 9 : 8);
</script>

{#snippet bars(rows: Tally[], top = Math.max(1, ...rows.map((row) => row.count)))}
  <ul class="bars">
    {#each rows as row}
      <li class:empty-row={!row.count}>
        <span>{row.label}</span>
        <span class="bar" aria-hidden="true"
          ><i style:width={`${(row.count / top) * 100}%`}></i></span
        >
        <strong>{row.count}</strong>
      </li>
    {/each}
  </ul>
{/snippet}

{#snippet shelf(primes: PeerLens[])}
  <ul>
    {#each shelved(primes) as { lens, mm } (lens.id)}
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
          {#if mm !== lens.focalMinMm}<small>Frames like {mm}&nbsp;mm</small>{/if}
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="overview">
  {#if insights.owned < lenses.length}
    <p class="muted overview-wide">
      Charts and totals count your {insights.owned} owned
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

  <section>
    <h2>Money</h2>
    {#if insights.money.length}
      {#each insights.money as total}
        <dl class="totals">
          <div>
            <dt>Paid</dt>
            <dd>{money(total.paid, total.currency)}</dd>
          </div>
          <div>
            <dt>Current value</dt>
            <dd>{total.value ? money(total.value, total.currency) : 'Not recorded'}</dd>
          </div>
        </dl>
      {/each}
      <p class="muted">
        Owned lenses only: {insights.priced} of {insights.owned} have a price, {insights.valued} a current
        value.
      </p>
    {:else}
      <p class="muted">No prices or values recorded yet.</p>
    {/if}
  </section>

  <section>
    <h2>Mounts</h2>
    {@render bars(insights.mounts)}
  </section>

  <section>
    <h2>Makers</h2>
    {@render bars(insights.makers.slice(0, shownMakers))}
    {#if insights.makers.length > shownMakers}
      <details class="gap">
        <summary
          ><span
            >{insights.makers.length - shownMakers} more {insights.makers.length - shownMakers === 1
              ? 'maker'
              : 'makers'}</span
          ></summary
        >
        {@render bars(insights.makers.slice(shownMakers), insights.makers[0].count)}
      </details>
    {/if}
  </section>

  {#if insights.decades.length}
    <section>
      <h2>Released</h2>
      {@render bars(insights.decades)}
    </section>
  {/if}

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

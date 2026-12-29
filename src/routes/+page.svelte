<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { onMount } from 'svelte';
  import FocalRange from '$lib/components/FocalRange.svelte';
  import { focalLabel, unbroken } from '$lib/optics';

  let { data } = $props();
  let active = $state(0);
  let manualPaused = $state(false);
  let timer: ReturnType<typeof setTimeout>;
  let progressKey = $state(0);
  const lens = $derived(data.lensOfTheDay);
  const carouselCount = $derived(lens ? Math.max(lens.photoIds.length, 1) : 0);
  const animationPaused = $derived(manualPaused);

  const sinceLabel = $derived.by(() => {
    if (!lens) return '';
    if (lens.ownership === 'sold') return 'No longer in the collection';
    if (lens.ownership === 'wishlist') return 'On your wishlist';
    if (lens.ownership === 'borrowed') return 'Borrowed';
    if (lens.purchaseDate) return `In the collection since ${lens.purchaseDate.slice(0, 4)}`;
    return `Added ${new Date(lens.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}`;
  });

  const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const day = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

  function scheduleNext() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!animationPaused && carouselCount > 1) {
        active = (active + 1) % carouselCount;
        progressKey += 1;
      }
      scheduleNext();
    }, 10000);
  }

  function goTo(index: number) {
    active = (index + carouselCount) % carouselCount;
    progressKey += 1;
    manualPaused = true;
    scheduleNext();
  }

  function togglePause() {
    manualPaused = !manualPaused;
    if (!manualPaused) progressKey += 1;
    scheduleNext();
  }

  onMount(() => {
    // Asked for less motion: start paused, with Resume still offered.
    manualPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scheduleNext();
    return () => clearTimeout(timer);
  });
</script>

<svelte:head><title>Home · Glassbook</title></svelte:head>

<section class="home-feature" aria-labelledby="lens-of-the-day">
  <div class="home-heading">
    <h1 id="lens-of-the-day">Lens of the day</h1>
    {#if lens}
      <p>
        {count(data.summary.owned, 'owned lens', 'owned lenses')} from {count(
          data.summary.ownedManufacturers,
          'maker'
        )}
      </p>
    {/if}
  </div>

  {#if lens}
    <article class="home-feature-card card">
      <div
        class="home-stage"
        data-swipe-navigation-exempt
        role="region"
        aria-label="Lens of the day photos"
        class:is-paused={animationPaused}
      >
        <div class="home-slides">
          {#each lens.photoIds.length ? lens.photoIds : [null] as photoId, index}
            <a
              class="home-slide"
              class:active={index === active}
              href={'/lenses/' + lens.id}
              aria-label={photoId ? undefined : `${lens.manufacturer} ${lens.model}`}
              tabindex={index === active ? undefined : -1}
              aria-hidden={index === active ? undefined : 'true'}
            >
              {#if photoId}
                <img
                  src={'/images/' + photoId + '/gallery'}
                  srcset={`/images/${photoId}/medium 1100w, /images/${photoId}/gallery 1800w`}
                  sizes="(max-width: 1080px) 100vw, 60vw"
                  alt={lens.manufacturer + ' ' + lens.model}
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              {:else}
                <span class="lens-placeholder aperture-mark" aria-hidden="true"></span>
              {/if}
            </a>
          {/each}
        </div>
        {#if carouselCount > 1}
          <div class="home-progress" aria-hidden="true">
            {#key progressKey}<span class:is-paused={animationPaused}></span>{/key}
          </div>
          <button
            class="home-arrow previous"
            type="button"
            onclick={() => goTo(active - 1)}
            aria-label="Previous photo">‹</button
          >
          <button
            class="home-arrow next"
            type="button"
            onclick={() => goTo(active + 1)}
            aria-label="Next photo">›</button
          >
          <div class="home-dots" role="group" aria-label="Choose photo">
            {#each lens.photoIds, index}
              <button
                class:active={index === active}
                type="button"
                aria-label={'Show photo ' + (index + 1)}
                aria-current={index === active ? 'true' : undefined}
                onclick={() => goTo(index)}
              ></button>
            {/each}
            <button
              class="home-pause"
              type="button"
              aria-pressed={manualPaused}
              aria-label={manualPaused ? 'Resume carousel animation' : 'Pause carousel animation'}
              onclick={togglePause}>{manualPaused ? 'Resume' : 'Pause'}</button
            >
          </div>
        {/if}
      </div>
      <div class="home-body">
        <p class="maker">{lens.manufacturer}</p>
        <h2>{unbroken(lens.model)}</h2>
        {#if lens.ownership !== 'owned'}<p><span class="badge">{lens.ownership}</span></p>{/if}
        <p class="engraving">
          {#if focalLabel(lens)}<span>{focalLabel(lens)}</span>{/if}
          {#if lens.apertureMin}<span>ƒ/{lens.apertureMin}</span>{/if}
          {#if lens.mount}<span>{lens.mount}</span>{/if}
        </p>
        {#if data.story}
          <figure class="home-story">
            <blockquote>{data.story.text}</blockquote>
            {#if data.story.date}<figcaption>{day(data.story.date)}</figcaption>{/if}
          </figure>
        {:else}
          <p class="home-prompt">
            Nothing written about this lens yet.
            <a href={'/lenses/' + lens.id + '#journal-heading'}>Add a memory</a>
          </p>
        {/if}
        <a class="button quiet-on-phone" href={'/lenses/' + lens.id}>Open lens</a>
        <p class="home-since">{sinceLabel}</p>
      </div>
    </article>
  {:else}
    <div class="empty card">
      <h2>Your archive is waiting.</h2>
      <p class="muted">Add your first lens to start the collection.</p>
      <a class="button" href="/lenses/new" data-online-only>Add a lens</a>
    </div>
  {/if}
</section>

{#if data.peers.length > 1}
  <section class="home-band" aria-labelledby="range-heading">
    <div class="band-heading">
      <h2 id="range-heading">Your range</h2>
      <a href="/lenses?view=overview">Collection overview</a>
    </div>
    <FocalRange lenses={data.peers} current={lens?.id} compact />
  </section>
{/if}

{#if data.recent.length > 1}
  <section class="home-band" aria-labelledby="recent-heading">
    <div class="band-heading">
      <h2 id="recent-heading">Recently added</h2>
      <a href="/lenses">All lenses</a>
    </div>
    <ul class="recent-row">
      {#each data.recent as item (item.id)}
        <li>
          <a href={`/lenses/${item.id}`}>
            <span class="recent-photo">
              {#if item.coverId}
                <img src={`/images/${item.coverId}/thumbnail`} alt="" loading="lazy" />
              {:else}
                <span class="focal-stand-in" aria-hidden="true"
                  >{item.focalMinMm ? focalLabel(item) : ''}</span
                >
              {/if}
            </span>
            <strong>{item.model}</strong>
            <span class="recent-maker">{item.manufacturer}</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if data.memories.length}
  <section class="home-band" aria-labelledby="memories-home-heading">
    <div class="band-heading">
      <h2 id="memories-home-heading">Latest memories</h2>
    </div>
    <ul class="memory-row">
      {#each data.memories as memory (memory.id)}
        <li>
          <a href={`/lenses/${memory.lensId}#journal-heading`}>
            <p>{memory.text}</p>
            <span>{memory.date ? `${day(memory.date)} · ` : ''}{memory.lensName}</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

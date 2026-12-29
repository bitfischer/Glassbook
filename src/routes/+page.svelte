<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { onMount } from 'svelte';
  import LensShelf from '$lib/components/LensShelf.svelte';
  import { focalLabel, unbroken } from '$lib/optics';

  let { data } = $props();
  let active = $state(0);
  let manualPaused = $state(false);
  let timer: ReturnType<typeof setTimeout>;
  const lens = $derived(data.lensOfTheDay);
  const carouselCount = $derived(lens ? Math.max(lens.photoIds.length, 1) : 0);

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

  const NUMBERS = 'One Two Three Four Five Six Seven Eight Nine Ten'.split(' ');
  const yearsAgo = (n: number) => `${NUMBERS[n - 1] ?? n} ${n === 1 ? 'year' : 'years'} ago today`;

  // The card may already be telling the memory; then its own date line says how long ago it was.
  const storyIsToday = $derived(
    data.anniversary !== null &&
      data.anniversary.memory !== null &&
      data.anniversary.lensId === lens?.id &&
      data.anniversary.memory === data.story?.text
  );

  function scheduleNext() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!manualPaused && carouselCount > 1) {
        active = (active + 1) % carouselCount;
      }
      scheduleNext();
    }, 10000);
  }

  function goTo(index: number) {
    active = index;
    manualPaused = true;
    scheduleNext();
  }

  onMount(() => {
    // Asked for less motion: the photos stay put; the dots still change them.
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
            {#if data.story.date}<figcaption>
                {storyIsToday && data.anniversary
                  ? `${yearsAgo(data.anniversary.years)}, `
                  : ''}{day(data.story.date)}
              </figcaption>{/if}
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

{#if data.anniversary && !storyIsToday}
  {@const { lensId, lensName, years, memory } = data.anniversary}
  <section class="home-band anniversary" aria-labelledby="anniversary-heading">
    <div class="band-heading">
      <h2 id="anniversary-heading">{yearsAgo(years)}</h2>
    </div>
    {#if memory}<p>{memory}</p>{/if}
    <a href={`/lenses/${lensId}${memory ? '#memories-heading' : ''}`}
      >{memory ? lensName : `You bought the ${lensName}`}</a
    >
  </section>
{/if}

{#if data.similar}
  <section class="home-band" aria-labelledby="similar-heading" data-swipe-navigation-exempt>
    <div class="band-heading">
      <h2 id="similar-heading">{data.similar.title}</h2>
      <a href="/lenses?view=overview">See your whole range</a>
    </div>
    <div class="prime-shelf"><LensShelf lenses={data.similar.lenses} /></div>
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

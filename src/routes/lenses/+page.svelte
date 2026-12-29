<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { page } from '$app/state';
  import { titled } from '$lib/domain';
  import { afterNavigate, goto } from '$app/navigation';
  import BulkEdit from '$lib/components/BulkEdit.svelte';
  import CollectionOverview from '$lib/components/CollectionOverview.svelte';
  import LensCardPhotos from '$lib/components/LensCardPhotos.svelte';
  import { focalLabel, money, unbroken } from '$lib/optics';
  import { onDestroy } from 'svelte';

  let { data } = $props();

  let filtersOpen = $state(false);
  let quickSearch = $derived(data.query.q ?? '');
  let searchTimer: ReturnType<typeof setTimeout>;
  const currentView = $derived(
    data.query.view === 'list' || data.query.view === 'overview' ? data.query.view : 'grid'
  );
  let selecting = $state(false);
  // A column nobody has filled in only costs width.
  const recorded = $derived({
    serial: data.lenses.some((lens) => lens.serialNumber),
    stored: data.lenses.some((lens) => lens.storageLocation),
    paid: data.lenses.some((lens) => lens.purchasePriceMinor !== null),
    value: data.lenses.some((lens) => lens.estimatedValueMinor !== null)
  });
  const dateSortActive = $derived(!data.query.sort || data.query.sort === 'added');
  const dateOrder = $derived(data.query.order === 'asc' ? 'asc' : 'desc');
  const sortNames: Record<string, string> = {
    name: 'Name',
    era: 'Era',
    year: 'Year',
    weight: 'Weight',
    price: 'Price'
  };
  const filterChips = $derived(
    (
      [
        ['q', data.query.q ? `Search: ${data.query.q}` : ''],
        ['manufacturer', data.query.manufacturer ?? ''],
        ['mount', data.query.mount ?? ''],
        ['ownership', data.query.ownership ? `Status: ${titled(data.query.ownership)}` : ''],
        ['condition', data.query.condition ? `Condition: ${titled(data.query.condition)}` : ''],
        ['tag', data.query.tag ? `Tag: ${data.query.tag}` : ''],
        [
          'focalType',
          data.query.focalType === 'zoom' ? 'Zoom' : data.query.focalType ? 'Prime' : ''
        ],
        ['focal', data.query.focal ? `${data.query.focal} mm` : ''],
        ['era', data.query.era === 'vintage' ? 'Vintage' : data.query.era ? 'Modern' : ''],
        ['decade', data.query.decade ? `${data.query.decade}s` : ''],
        ['photo', data.query.photo === 'none' ? 'No photo' : data.query.photo ? 'With photo' : '']
      ] as [string, string][]
    ).filter(([, label]) => label)
  );
  const moreActive = $derived(
    ['ownership', 'condition', 'tag', 'era', 'decade', 'photo'].some((key) => data.query[key]) ||
      (data.query.sort ?? 'added') !== 'added'
  );
  const decades = $derived([
    ...new Set(data.facets.years.map(({ year }) => Math.floor(year / 10) * 10))
  ]);
  const activeFilterCount = $derived(filterChips.filter(([key]) => key !== 'q').length);
  const queryHref = (updates: Record<string, string>) => {
    // Local, non-reactive throwaway used only to serialise the query string.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const params = new URLSearchParams(
      Object.entries(data.query).flatMap(([key, value]) => (value ? [[key, value]] : []))
    );
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    return `?${params.toString()}`;
  };
  const viewHref = (view: 'grid' | 'list' | 'overview') => queryHref({ view });
  const dateSortHref = () =>
    queryHref({
      sort: 'added',
      order: dateSortActive && dateOrder === 'desc' ? 'asc' : 'desc'
    });

  function commitSearch() {
    clearTimeout(searchTimer);
    void goto(queryHref({ q: quickSearch.trim() }), {
      keepFocus: true,
      noScroll: true,
      replaceState: true
    });
  }

  function applyFilters(event: Event) {
    const fields = new FormData(event.currentTarget as HTMLFormElement);
    const chosen = [...fields].filter((entry): entry is [string, string] => Boolean(entry[1]));
    void goto(`?${new URLSearchParams(chosen)}`, {
      keepFocus: true,
      noScroll: true,
      replaceState: true
    });
  }

  function scheduleSearch(event: Event) {
    quickSearch = (event.currentTarget as HTMLInputElement).value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      commitSearch();
    }, 250);
  }

  onDestroy(() => clearTimeout(searchTimer));

  const VIEW = 'glassbook-collection-view';
  afterNavigate(() => {
    sessionStorage.setItem('glassbook-collection-search', page.url.search);
    if (data.query.view) localStorage.setItem(VIEW, data.query.view);
    else if (!page.url.searchParams.has('done')) {
      // (A redirect with a notice stays put, or the notice would be cleared at once.)
      const view = localStorage.getItem(VIEW);
      if (view === 'list' || view === 'overview') {
        void goto(queryHref({ view }), { replaceState: true });
      }
    }
  });
</script>

<svelte:head><title>Collection · Glassbook</title></svelte:head>

<h1 class="sr-only">Collection</h1>
<div class="filter-panel">
  <div class="collection-actions" data-swipe-navigation-exempt>
    <input
      id="quick-search"
      class="quick-search"
      type="search"
      aria-label="Search the archive"
      placeholder="Search lenses"
      value={quickSearch}
      oninput={scheduleSearch}
      onkeydown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commitSearch();
        }
      }}
    />
    <button
      class="filter-toggle ghost"
      type="button"
      aria-expanded={filtersOpen}
      aria-controls="collection-filters"
      onclick={() => (filtersOpen = !filtersOpen)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h16M7 12h10M10 18h4" />
      </svg>
      <span class="filter-label">Filters</span>
      {#if activeFilterCount}<span class="filter-count">{activeFilterCount}</span>{/if}
      <span class="filter-chevron" aria-hidden="true">⌄</span>
    </button>
    <div class="view-toggle" role="group" aria-label="Collection view">
      <a class:active={currentView === 'grid'} href={viewHref('grid')}>Grid</a>
      <a class:active={currentView === 'list'} href={viewHref('list')}>List</a>
      <a class:active={currentView === 'overview'} href={viewHref('overview')}>Overview</a>
    </div>
    <a
      hidden={currentView === 'overview'}
      class="sort-toggle button ghost"
      href={dateSortHref()}
      aria-label={dateSortActive
        ? `Date added: ${dateOrder === 'desc' ? 'newest first; show oldest first' : 'oldest first; show newest first'}`
        : `Sorted by ${sortNames[data.query.sort]}; sort by date added, newest first`}
      title={dateSortActive
        ? `Date added: ${dateOrder === 'desc' ? 'newest first' : 'oldest first'}`
        : `Sorted by ${sortNames[data.query.sort]}; sort by date added`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {#if !dateSortActive || dateOrder === 'desc'}
          <path d="M8 5v14m0 0-3-3m3 3 3-3M14 7h5m-5 5h4m-4 5h3" />
        {:else}
          <path d="M8 19V5m0 0L5 8m3-3 3 3M14 7h3m-3 5h4m-4 5h5" />
        {/if}
      </svg>
      <span class="sort-label">
        {dateSortActive
          ? dateOrder === 'desc'
            ? 'Last added'
            : 'First added'
          : sortNames[data.query.sort]}
      </span>
    </a>
  </div>
  {#if filterChips.length}
    <ul class="filter-chips" aria-label="Active filters">
      {#each filterChips as [key, label]}
        <li>
          <a href={queryHref({ [key]: '' })} aria-label={`Remove filter ${label}`}>
            {label}<span aria-hidden="true">×</span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
  {#if filtersOpen}
    <form
      id="collection-filters"
      class="filters card"
      method="GET"
      aria-label="Collection filters"
      onsubmit={() => (filtersOpen = false)}
      onchange={applyFilters}
    >
      <input type="hidden" name="view" value={currentView} />
      <input type="hidden" name="order" value={dateOrder} />
      <input type="hidden" name="q" value={data.query.q ?? ''} />
      <label>
        <span class="muted">Manufacturer</span>
        <select name="manufacturer">
          <option value="">All</option>
          {#each data.facets.manufacturers as item}
            <option value={item.name} selected={data.query.manufacturer === item.name}
              >{item.name}</option
            >
          {/each}
        </select>
      </label>
      <label>
        <span class="muted">Mount</span>
        <select name="mount">
          <option value="">All</option>
          {#each data.facets.mounts as item}
            <option value={item.name} selected={data.query.mount === item.name}>{item.name}</option>
          {/each}
        </select>
      </label>
      <label>
        <span class="muted">Lens type</span>
        <select name="focalType">
          <option value="">All</option>
          <option value="prime" selected={data.query.focalType === 'prime'}>Prime</option>
          <option value="zoom" selected={data.query.focalType === 'zoom'}>Zoom</option>
        </select>
      </label>
      <label>
        <span class="muted">Focal length</span>
        <input
          name="focal"
          type="number"
          min="0.1"
          step="0.1"
          placeholder="e.g. 50"
          value={data.query.focal ?? ''}
        />
      </label>
      <details class="filters-more" open={moreActive}>
        <summary>More filters and sorting</summary>
        <div>
          <label>
            <span class="muted">Status</span>
            <select name="ownership">
              <option value="">All</option>
              {#each ['owned', 'sold', 'wishlist', 'borrowed'] as value}
                <option {value} selected={data.query.ownership === value}>{titled(value)}</option>
              {/each}
            </select>
          </label>
          <label>
            <span class="muted">Condition</span>
            <select name="condition">
              <option value="">All</option>
              {#each ['mint', 'excellent', 'good', 'fair', 'poor'] as value}
                <option {value} selected={data.query.condition === value}>{titled(value)}</option>
              {/each}
            </select>
          </label>
          <label>
            <span class="muted">Tag</span>
            <select name="tag">
              <option value="">All</option>
              {#each data.facets.tags as value}
                <option {value} selected={data.query.tag?.toLowerCase() === value.toLowerCase()}
                  >{value}</option
                >
              {/each}
            </select>
          </label>
          <label>
            <span class="muted">Era</span>
            <select name="era">
              <option value="">All</option>
              <option value="vintage" selected={data.query.era === 'vintage'}>Vintage</option>
              <option value="modern" selected={data.query.era === 'modern'}>Modern</option>
            </select>
          </label>
          <label>
            <span class="muted">Released</span>
            <select name="decade">
              <option value="">All</option>
              {#each decades as value}
                <option {value} selected={data.query.decade === String(value)}>{value}s</option>
              {/each}
            </select>
          </label>
          <label>
            <span class="muted">Photos</span>
            <select name="photo">
              <option value="">All</option>
              <option value="has" selected={data.query.photo === 'has'}>With photo</option>
              <option value="none" selected={data.query.photo === 'none'}>No photo yet</option>
            </select>
          </label>
          <label>
            <span class="muted">Sort by</span>
            <select name="sort">
              <option value="added" selected={data.query.sort === 'added'}>Date added</option>
              <option value="name" selected={data.query.sort === 'name'}>Name</option>
              <option value="era" selected={data.query.sort === 'era'}>Vintage vs Modern</option>
              <option value="year" selected={data.query.sort === 'year'}>Release year</option>
              <option value="weight" selected={data.query.sort === 'weight'}>Weight</option>
              <option value="price" selected={data.query.sort === 'price'}>Purchase price</option>
            </select>
          </label>
        </div>
      </details>
      <button class="ghost" type="submit">Done</button>
    </form>
  {/if}
</div>

<!-- Always on the page, so that a new count is announced while searching and filtering. -->
<p class="sr-only" role="status">
  {data.lenses.length
    ? `${data.lenses.length} ${data.lenses.length === 1 ? 'lens' : 'lenses'} shown`
    : 'No lenses found'}
</p>

{#if data.lenses.length}
  <div class="results-bar">
    <span
      ><strong>{data.lenses.length}</strong>
      {data.lenses.length === 1 ? 'lens' : 'lenses'} shown</span
    >
    {#if currentView === 'list' && data.lenses.length}
      <button
        class="ghost small"
        type="button"
        data-online-only
        aria-pressed={selecting}
        onclick={() => (selecting = !selecting)}
        >{selecting ? 'Finish editing' : 'Edit several'}</button
      >
    {/if}
    {#if !selecting || currentView !== 'list'}
      <a href="/export.csv" data-sveltekit-reload data-online-only
        >Export all<span class="results-format">&nbsp;as spreadsheet</span></a
      >
    {/if}
    {#if data.lenses.length !== data.summary.total}<span>{data.summary.total} in archive</span>{/if}
  </div>
  {#if selecting && currentView === 'list'}
    <BulkEdit error={page.form?.bulkError} total={data.lenses.length} />
  {/if}
  {#if currentView === 'overview'}
    <CollectionOverview
      lenses={data.lenses}
      filterHref={(filter) => queryHref({ ...filter, view: 'grid' })}
    />
  {:else if currentView === 'grid'}
    <section class="lens-grid" aria-label="Lenses">
      {#each data.lenses as lens}
        <a class="lens-card card" href={`/lenses/${lens.id}`}>
          <div class="lens-cover">
            {#if lens.photoIds.length}
              <LensCardPhotos photoIds={lens.photoIds} />
            {:else}
              <span class="lens-plate" aria-hidden="true">
                <span class="lens-plate-focal">{focalLabel(lens) || lens.manufacturer}</span>
                {#if lens.apertureMin}<span class="lens-plate-aperture">ƒ/{lens.apertureMin}</span
                  >{/if}
                <span class="lens-plate-note">No photo yet</span>
              </span>
            {/if}
          </div>
          <div class="lens-content">
            <span class="maker">{lens.manufacturer}</span>
            <h2>{unbroken(lens.model)}</h2>
            <div class="engraving">
              {#if focalLabel(lens)}<span>{focalLabel(lens)}</span>{/if}
              {#if lens.apertureMin}<span>ƒ/{lens.apertureMin}</span>{/if}
              {#if lens.mount}<span>{lens.mount}</span>{/if}
            </div>
            {#if lens.ownership !== 'owned'}<span class="badge">{lens.ownership}</span>{/if}
          </div>
        </a>
      {/each}
    </section>
  {:else}
    <div class="ledger-wrap" data-swipe-navigation-exempt>
      <table class="ledger" class:selecting>
        <thead>
          <tr>
            <th scope="col">Lens</th>
            <th scope="col">Focal length</th>
            <th scope="col">Aperture</th>
            <th scope="col">Mount</th>
            {#if recorded.serial}<th scope="col">Serial number</th>{/if}
            {#if recorded.stored}<th scope="col">Stored in</th>{/if}
            <th scope="col">Condition</th>
            {#if recorded.paid}<th scope="col" class="amount">Paid</th>{/if}
            {#if recorded.value}<th scope="col" class="amount">Value</th>{/if}
          </tr>
        </thead>
        <tbody>
          {#each data.lenses as lens (lens.id)}
            <tr>
              <th scope="row">
                {#if selecting}
                  <label class="bulk-pick">
                    <input type="checkbox" name="id" value={lens.id} form="bulk-edit" />
                    <span class="sr-only">Tick {lens.manufacturer} {lens.model}</span>
                  </label>
                {/if}
                <a href={`/lenses/${lens.id}`}>
                  <span class="ledger-thumb">
                    {#if lens.coverId}
                      <img src={`/images/${lens.coverId}/thumbnail`} alt="" loading="lazy" />
                    {:else}
                      <span class="focal-stand-in" aria-hidden="true">{focalLabel(lens)}</span>
                    {/if}
                  </span>
                  <span
                    ><strong>{lens.model}</strong><small>{lens.manufacturer}</small>
                    {#if lens.ownership !== 'owned'}<span class="badge">{lens.ownership}</span
                      >{/if}</span
                  >
                </a>
              </th>
              <td data-label="Focal length">{focalLabel(lens) ?? ''}</td>
              <td data-label="Aperture">{lens.apertureMin ? `ƒ/${lens.apertureMin}` : ''}</td>
              <td data-label="Mount">{lens.mount ?? ''}</td>
              {#if recorded.serial}<td data-label="Serial number">{lens.serialNumber ?? ''}</td
                >{/if}
              {#if recorded.stored}<td data-label="Stored in">{lens.storageLocation ?? ''}</td>{/if}
              <td data-label="Condition"
                >{lens.ownership === 'wishlist' ? '' : titled(lens.condition)}</td
              >
              {#if recorded.paid}
                <td data-label="Paid" class="amount"
                  >{lens.purchasePriceMinor === null
                    ? ''
                    : money(lens.purchasePriceMinor, lens.currency)}</td
                >
              {/if}
              {#if recorded.value}
                <td data-label="Value" class="amount"
                  >{lens.estimatedValueMinor === null
                    ? ''
                    : money(lens.estimatedValueMinor, lens.currency)}</td
                >
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{:else}
  <section class="empty card">
    <h2>No lenses found</h2>
    <p class="muted">
      {data.summary.total
        ? 'Nothing matches this search and these filters.'
        : 'Start by recording your first lens.'}
    </p>
    {#if data.summary.total}
      <p><a class="button ghost" href="/lenses">Clear search and filters</a></p>
    {/if}
  </section>
{/if}

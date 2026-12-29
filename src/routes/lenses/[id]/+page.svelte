<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { enhance } from '$app/forms';
  import { beforeNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import { deleteLater } from '$lib/later.svelte';
  import { keepPlace, openAtStart } from '$lib/keep-place';
  import FocalRing from '$lib/components/FocalRing.svelte';
  import AngleOfView from '$lib/components/AngleOfView.svelte';
  import ApertureRing from '$lib/components/ApertureRing.svelte';
  import ApertureScale from '$lib/components/ApertureScale.svelte';
  import FocalRange from '$lib/components/FocalRange.svelte';
  import Gallery from '$lib/components/Gallery.svelte';
  import LensDocuments from '$lib/components/LensDocuments.svelte';
  import { splitTags, titled } from '$lib/domain';
  import { focalLabel, money, parseAperture, unbroken } from '$lib/optics';

  let { data, form } = $props();
  function formatDate(value: string) {
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
  const display = (value: unknown, suffix = '') =>
    value === null || value === '' ? '—' : `${value}${suffix}`;

  // Where the zoom ring stands. It rests at the wide end and starts over with each lens.
  let focalMm = $derived(data.lens.focalMinMm);
  const zoom = $derived(
    data.lens.focalMaxMm !== null && data.lens.focalMaxMm !== data.lens.focalMinMm
  );
  const focal = $derived(focalLabel(data.lens) ?? '—');
  const widest = $derived(parseAperture(data.lens.apertureMin));
  const smallest = $derived(parseAperture(data.lens.apertureMax));
  const amount = (minor: number | null) =>
    minor === null ? '—' : money(minor, data.lens.currency);
  const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const deleteQuestion = $derived.by(() => {
    const also = [
      data.photos.length ? 'photos' : '',
      data.entries.length ? counted(data.entries.length, 'journal entry', 'journal entries') : '',
      data.documents.length ? counted(data.documents.length, 'document', 'documents') : ''
    ].filter(Boolean);
    const lost = also.length ? ` This also removes its ${also.join(', ')}.` : '';
    return `Delete ${data.lens.manufacturer} ${data.lens.model}?${lost} It cannot be undone.`;
  });
  let copied = $state(false);
  async function copySerial() {
    await navigator.clipboard?.writeText(data.lens.serialNumber ?? '');
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
  const opticalFormula = $derived(
    data.lens.elements && data.lens.groups
      ? `${data.lens.elements} elements / ${data.lens.groups} groups`
      : '—'
  );
  const specGroups = $derived([
    {
      title: 'Optical',
      rows: [
        ['Focal length', focal],
        ['Maximum aperture', data.lens.apertureMin ? `ƒ/${data.lens.apertureMin}` : '—'],
        ['Minimum aperture', data.lens.apertureMax ? `ƒ/${data.lens.apertureMax}` : '—'],
        ['Optical formula', opticalFormula],
        ['Mount', display(data.lens.mount)]
      ]
    },
    {
      title: 'Physical',
      rows: [
        ['Weight', display(data.lens.weightGrams, ' g')],
        ['Length', display(data.lens.lengthMm, ' mm')],
        ['Diameter', display(data.lens.diameterMm, ' mm')],
        ['Filter thread', display(data.lens.filterThreadMm, ' mm')]
      ]
    },
    {
      title: 'Provenance',
      rows: (
        [
          ['Release year', display(data.lens.releaseYear)],
          ['Condition', titled(data.lens.condition)],
          ['Purchase date', data.lens.purchaseDate ? formatDate(data.lens.purchaseDate) : '—'],
          ['Purchase price', amount(data.lens.purchasePriceMinor)]
        ] as [string, string][]
      ).filter(([label]) => data.lens.ownership !== 'wishlist' || label === 'Release year')
    }
  ] satisfies { title: string; rows: [string, string][] }[]);
  const lensNotes = $derived(data.entries.filter((entry) => entry.type === 'note'));
  const memories = $derived(data.entries.filter((entry) => entry.type === 'memory'));
  let newEntryType = $state('memory');
  // A half-written entry lives only in this page, so leaving asks first.
  let composing = false;
  beforeNavigate((navigation) => {
    if (!composing) return;
    if (navigation.type === 'leave' || !confirm('Discard what you have written?')) {
      navigation.cancel();
    } else composing = false;
  });
  function addPhotos() {
    const panel = document.querySelector<HTMLDetailsElement>('.manage-photos');
    if (!panel) return;
    panel.open = true;
    panel.querySelector<HTMLInputElement>('input[type=file]')?.focus();
  }
  let missing = $state(false);
  // Arrow keys step through the collection, unless something on the page is using them.
  function step(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const at = event.target as HTMLElement;
    if (at !== document.body && at.id !== 'content') return;
    const to =
      event.key === 'ArrowLeft'
        ? data.neighbours.previous
        : event.key === 'ArrowRight'
          ? data.neighbours.next
          : undefined;
    if (to) void goto(`/lenses/${to.id}`);
  }
  $effect(() => {
    if (form?.entryAction === 'create') newEntryType = String(form.entryValues?.type ?? 'memory');
  });
  const entryError = (name: 'type' | 'eventDate' | 'body') => form?.entryErrors?.[name]?.[0];
</script>

<svelte:window onkeydown={step} />

<svelte:head><title>{data.lens.manufacturer} {data.lens.model} · Glassbook</title></svelte:head>

{#key data.lens.id}
  {#if page.url.searchParams.has('photoError')}
    <p class="error-banner" role="alert">
      The lens is saved, but at least one photo could not be added. Try it again under Manage
      photos.
    </p>
  {/if}

  <nav class="lens-pager" aria-label="Other lenses">
    {#if data.neighbours.previous}
      <a href={`/lenses/${data.neighbours.previous.id}`} rel="prev"
        ><span aria-hidden="true">←</span>
        <span class="sr-only">Previous lens: </span>{data.neighbours.previous.name}</a
      >
    {/if}
    {#if data.neighbours.next}
      <a href={`/lenses/${data.neighbours.next.id}`} rel="next"
        ><span class="sr-only">Next lens: </span>{data.neighbours.next.name}
        <span aria-hidden="true">→</span></a
      >
    {/if}
  </nav>

  <header class="lens-head">
    <div>
      <p class="maker">{data.lens.manufacturer}</p>
      <h1>{unbroken(data.lens.model)}</h1>
      <ul class="lens-marks" aria-label="Status and tags">
        {#if data.lens.ownership !== 'owned'}
          <li><span class="badge">{data.lens.ownership}</span></li>
          <li><a class="uncounted" href="/settings#help">Not counted in totals or charts</a></li>
        {/if}
        {#each splitTags(data.lens.tags) as tag}
          <li><a class="tag" href={`/lenses?tag=${encodeURIComponent(tag)}`}>{tag}</a></li>
        {/each}
      </ul>
    </div>
    <div class="form-actions">
      <a class="button ghost" href={`/lenses/new?from=${data.lens.id}`} data-online-only
        >Duplicate</a
      >
      <a class="button quiet-on-phone" href={`/lenses/${data.lens.id}/edit`} data-online-only
        >Edit lens</a
      >
    </div>
  </header>

  <div class="lens-hero">
    <Gallery
      photos={data.photos}
      alt={`${data.lens.manufacturer} ${data.lens.model}`}
      onadd={addPhotos}
    />

    <aside class="plate" aria-label="At a glance">
      <p class="plate-figures">
        <strong>{focal}</strong>
        {#if data.lens.apertureMin}<strong>ƒ/{data.lens.apertureMin}</strong>{/if}
      </p>
      {#if widest && smallest && smallest > widest}
        <ApertureRing {widest} {smallest} {focalMm} {zoom} mount={data.lens.mount} />
      {:else if widest}<ApertureScale {widest} {smallest} />{/if}
      {#if data.lens.focalMinMm}
        {#if zoom && data.lens.focalMaxMm}
          <FocalRing min={data.lens.focalMinMm} max={data.lens.focalMaxMm} bind:focalMm />
        {/if}
        <AngleOfView
          min={data.lens.focalMinMm}
          max={data.lens.focalMaxMm ?? data.lens.focalMinMm}
          at={focalMm ?? undefined}
          mount={data.lens.mount}
        />
      {/if}
      <dl class="plate-facts">
        <div>
          <dt>Serial number</dt>
          <dd>
            {#if data.lens.serialNumber}
              <span>{data.lens.serialNumber}</span>
              <button class="ghost small" type="button" onclick={copySerial}
                >{copied ? 'Copied' : 'Copy'}</button
              >
            {:else}<span class="unset">Not recorded</span>{/if}
          </dd>
        </div>
        <div>
          <dt>Stored in</dt>
          <dd>
            {#if data.lens.storageLocation}{data.lens.storageLocation}{:else}<span class="unset"
                >Not recorded</span
              >{/if}
          </dd>
        </div>
        <div>
          <dt>Current value</dt>
          <dd>
            {#if data.lens.estimatedValueMinor !== null}{amount(
                data.lens.estimatedValueMinor
              )}{:else}<span class="unset">Not recorded</span>{/if}
          </dd>
        </div>
      </dl>
    </aside>
  </div>

  <section class="lens-section" aria-labelledby="specs-heading">
    {#if data.lens.notes}
      <p class="lens-description">{data.lens.notes}</p>
    {/if}
    <h2 id="specs-heading">Specifications</h2>
    <div class="spec-columns">
      {#each specGroups as group}
        {@const filled = group.rows.filter(([, value]) => value !== '—')}
        {@const missing = group.rows.filter(([, value]) => value === '—')}
        <div class="spec-group">
          <h3 class="spec-group-title">{group.title}</h3>
          {#if filled.length}
            <dl class="spec-list">
              {#each filled as [label, value]}
                <div>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              {/each}
            </dl>
          {/if}
          {#if missing.length}
            <p class="spec-missing">
              Not recorded: {missing.map(([label]) => label.toLowerCase()).join(', ')}
            </p>
          {/if}
        </div>
      {/each}
    </div>
  </section>

  <section class="journal-section" aria-labelledby="journal-heading">
    <h2 id="journal-heading">Memories & lens notes</h2>

    {#if form?.entryMessage}<p class="error-banner" role="alert" tabindex="-1" data-problem>
        {form.entryMessage}
      </p>{/if}

    <div class="journal-columns">
      <section aria-labelledby="memories-heading">
        <h3 id="memories-heading">Memories</h3>
        {#if memories.length}
          <div class="entry-list memory-timeline">
            {#each memories as entry (entry.id)}
              <article data-removable class="journal-entry card">
                <p class="entry-date">
                  {entry.eventDate ? formatDate(entry.eventDate) : 'Undated memory'}
                </p>
                <p class="entry-body">{entry.body}</p>
                {#if entry.photoIds.length}
                  <div class="memory-images" aria-label="Memory images">
                    {#each entry.photoIds as photoId}
                      <figure>
                        <a href={`/images/${photoId}/gallery`} target="_blank">
                          <img src={`/images/${photoId}/thumbnail`} alt="" loading="lazy" />
                        </a>
                        <form
                          data-online-only
                          method="POST"
                          action="?/detachEntryImage"
                          use:enhance={keepPlace()}
                        >
                          <input type="hidden" name="entryId" value={entry.id} />
                          <input type="hidden" name="photoId" value={photoId} />
                          <button class="ghost small" type="submit">Detach</button>
                        </form>
                      </figure>
                    {/each}
                  </div>
                {/if}
                <details
                  data-online-only
                  open={form?.entryAction === 'update' && form.entryId === entry.id}
                >
                  <summary>Edit</summary>
                  <form
                    data-online-only
                    method="POST"
                    action="?/updateEntry"
                    use:enhance={keepPlace({ reset: false })}
                    class="stack entry-edit-form"
                  >
                    <input type="hidden" name="entryId" value={entry.id} />
                    <label>
                      Entry type
                      <select name="type">
                        <option
                          value="note"
                          selected={form?.entryAction === 'update' &&
                            form.entryId === entry.id &&
                            form.entryValues?.type === 'note'}>Lens note</option
                        >
                        <option
                          value="memory"
                          selected={form?.entryAction === 'update' && form.entryId === entry.id
                            ? form.entryValues?.type === 'memory'
                            : true}>Memory</option
                        >
                      </select>
                    </label>
                    <label>
                      Date (only for memories)
                      <input
                        name="eventDate"
                        type="date"
                        value={form?.entryAction === 'update' && form.entryId === entry.id
                          ? (form.entryValues?.eventDate ?? '')
                          : (entry.eventDate ?? '')}
                      />
                      {#if form?.entryAction === 'update' && form.entryId === entry.id && entryError('eventDate')}<span
                          class="field-error">{entryError('eventDate')}</span
                        >{/if}
                    </label>
                    <label>
                      Memory
                      <textarea name="body" required
                        >{form?.entryAction === 'update' && form.entryId === entry.id
                          ? (form.entryValues?.body ?? entry.body)
                          : entry.body}</textarea
                      >
                      {#if form?.entryAction === 'update' && form.entryId === entry.id && entryError('body')}<span
                          class="field-error">{entryError('body')}</span
                        >{/if}
                    </label>
                    <div class="entry-actions">
                      <button class="ghost small" type="submit">Save</button>
                    </div>
                  </form>
                </details>
                <details
                  data-online-only
                  class="memory-image-manager"
                  open={form?.entryAction === 'images' && form.entryId === entry.id}
                >
                  <summary>Add images</summary>
                  <form
                    data-online-only
                    method="POST"
                    action="?/attachEntryImages"
                    use:enhance={keepPlace()}
                    enctype="multipart/form-data"
                    class="stack entry-edit-form"
                  >
                    <input type="hidden" name="entryId" value={entry.id} />
                    <label>
                      Images
                      <input
                        name="images"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        required
                      />
                      <span class="field-hint"
                        >Images are stored in this lens's existing gallery.</span
                      >
                    </label>
                    <button class="ghost small" type="submit">Upload and attach</button>
                  </form>
                </details>
                <form
                  data-online-only
                  method="POST"
                  action="?/deleteEntry"
                  class="entry-delete"
                  use:enhance={deleteLater('Memory deleted')}
                >
                  <input type="hidden" name="entryId" value={entry.id} />
                  <button class="danger small" type="submit">Delete</button>
                </form>
              </article>
            {/each}
          </div>
        {:else}
          <p class="empty-copy">No memories yet.</p>
        {/if}
      </section>

      <section aria-labelledby="lens-notes-heading">
        <h3 id="lens-notes-heading">Lens notes</h3>
        {#if lensNotes.length}
          <div class="entry-list">
            {#each lensNotes as entry (entry.id)}
              <article data-removable class="journal-entry card">
                <p class="entry-body">{entry.body}</p>
                <details
                  data-online-only
                  open={form?.entryAction === 'update' && form.entryId === entry.id}
                >
                  <summary>Edit</summary>
                  <form
                    data-online-only
                    method="POST"
                    action="?/updateEntry"
                    use:enhance={keepPlace({ reset: false })}
                    class="stack entry-edit-form"
                  >
                    <input type="hidden" name="entryId" value={entry.id} />
                    <label>
                      Entry type
                      <select name="type">
                        <option
                          value="note"
                          selected={form?.entryAction === 'update' && form.entryId === entry.id
                            ? form.entryValues?.type === 'note'
                            : true}>Lens note</option
                        >
                        <option
                          value="memory"
                          selected={form?.entryAction === 'update' &&
                            form.entryId === entry.id &&
                            form.entryValues?.type === 'memory'}>Memory</option
                        >
                      </select>
                    </label>
                    <label>
                      Date (only for memories)
                      <input
                        name="eventDate"
                        type="date"
                        value={form?.entryAction === 'update' && form.entryId === entry.id
                          ? (form.entryValues?.eventDate ?? '')
                          : ''}
                      />
                    </label>
                    <label>
                      Entry text
                      <textarea name="body" required
                        >{form?.entryAction === 'update' && form.entryId === entry.id
                          ? (form.entryValues?.body ?? entry.body)
                          : entry.body}</textarea
                      >
                      {#if form?.entryAction === 'update' && form.entryId === entry.id && entryError('body')}<span
                          class="field-error">{entryError('body')}</span
                        >{/if}
                    </label>
                    <div class="entry-actions">
                      <button class="ghost small" type="submit">Save</button>
                    </div>
                  </form>
                </details>
                <form
                  data-online-only
                  method="POST"
                  action="?/deleteEntry"
                  class="entry-delete"
                  use:enhance={deleteLater('Lens note deleted')}
                >
                  <input type="hidden" name="entryId" value={entry.id} />
                  <button class="danger small" type="submit">Delete</button>
                </form>
              </article>
            {/each}
          </div>
        {:else}
          <p class="empty-copy">No lens notes yet.</p>
        {/if}
      </section>
    </div>

    <details
      data-online-only
      class="entry-add"
      use:openAtStart={page.url.hash === '#journal-heading' ||
        (form?.entryAction === 'create' &&
          Boolean(form.entryMessage || entryError('body') || entryError('eventDate')))}
    >
      <summary class="button ghost">Add a memory or note</summary>
      <form
        data-online-only
        method="POST"
        action="?/createEntry"
        enctype="multipart/form-data"
        class="entry-form card"
        use:enhance={keepPlace()}
        oninput={() => (composing = true)}
        onreset={() => (composing = false)}
      >
        <div class="entry-form-row">
          <label>
            Entry type
            <select name="type" bind:value={newEntryType}>
              <option value="memory">Memory</option>
              <option value="note">Lens note</option>
            </select>
          </label>
          {#if newEntryType === 'memory'}
            <label>
              Date (optional)
              <input
                name="eventDate"
                type="date"
                value={form?.entryAction === 'create' ? (form.entryValues?.eventDate ?? '') : ''}
              />
              {#if entryError('eventDate')}<span class="field-error">{entryError('eventDate')}</span
                >{/if}
            </label>
          {/if}
        </div>
        <label>
          {newEntryType === 'memory'
            ? 'What happened?'
            : 'What should you remember about this lens?'}
          <textarea
            name="body"
            required
            aria-invalid={missing ? true : undefined}
            oninvalid={(event) => {
              event.preventDefault();
              missing = true;
              event.currentTarget.focus();
            }}
            oninput={() => (missing = false)}
            >{form?.entryAction === 'create' ? (form.entryValues?.body ?? '') : ''}</textarea
          >
          {#if missing}<span class="field-error">Write a few words first.</span>{/if}
          {#if form?.entryAction === 'create' && entryError('body')}<span class="field-error"
              >{entryError('body')}</span
            >{/if}
        </label>
        {#if newEntryType === 'memory'}
          <label>
            Images (optional)
            <input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple />
            <span class="field-hint"
              >Uploaded images are also added to this lens's photo gallery.</span
            >
          </label>
        {/if}
        <button class="ghost" type="submit"
          >Add {newEntryType === 'memory' ? 'memory' : 'lens note'}</button
        >
      </form>
    </details>
  </section>

  <section>
    <details data-online-only class="manage-photos card" use:openAtStart={false}>
      <summary>Manage photos</summary>

      {#if data.photos.length}
        <ul class="manage-list">
          {#each data.photos as photo (photo.id)}
            <li data-removable>
              <img src={`/images/${photo.id}/thumbnail`} alt={photo.originalName} />
              <div class="manage-actions">
                {#if photo.isCover}<span class="badge">cover</span>{/if}
                <form data-online-only method="POST" action="?/movePhoto" use:enhance={keepPlace()}>
                  <input type="hidden" name="photoId" value={photo.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button
                    class="ghost small"
                    type="submit"
                    disabled={photo.position === 0}
                    aria-label="Move photo earlier">←</button
                  >
                </form>
                <form data-online-only method="POST" action="?/movePhoto" use:enhance={keepPlace()}>
                  <input type="hidden" name="photoId" value={photo.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button
                    class="ghost small"
                    type="submit"
                    disabled={photo.position === data.photos.length - 1}
                    aria-label="Move photo later">→</button
                  >
                </form>
                {#if !photo.isCover}
                  <form data-online-only method="POST" action="?/cover" use:enhance={keepPlace()}>
                    <input type="hidden" name="photoId" value={photo.id} />
                    <button class="ghost small" type="submit">Make cover</button>
                  </form>
                {/if}
                <form
                  data-online-only
                  method="POST"
                  action="?/deletePhoto"
                  use:enhance={deleteLater('Photo removed')}
                >
                  <input type="hidden" name="photoId" value={photo.id} />
                  <button class="danger small" type="submit">Remove</button>
                </form>
              </div>
            </li>
          {/each}
        </ul>
      {/if}

      <form
        data-online-only
        method="POST"
        action="?/upload"
        use:enhance={keepPlace()}
        enctype="multipart/form-data"
        class="upload-form stack"
      >
        <label>
          Add photo (JPEG, PNG, or WebP)
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
        </label>
        {#if form?.uploadError}<p class="field-error" role="alert" tabindex="-1" data-problem>
            {form.uploadError}
          </p>{/if}
        <button class="ghost" type="submit" data-busy="Uploading…">Upload photo</button>
      </form>
    </details>
  </section>

  <LensDocuments documents={data.documents} error={form?.documentError} />

  {#if data.peers.some((peer) => peer.id === data.lens.id) && data.peers.length > 1}
    <section class="lens-section" aria-labelledby="place-heading">
      <h2 id="place-heading">Where it sits in your range</h2>
      <FocalRange lenses={data.peers} current={data.lens.id} />
    </section>
  {/if}

  <details data-online-only class="danger-zone">
    <summary>Delete this lens</summary>
    <p class="muted">
      This removes the lens with its photos, journal and documents. It cannot be undone.
    </p>
    <form
      data-online-only
      method="POST"
      action="?/delete"
      use:enhance={keepPlace({ ask: () => deleteQuestion })}
    >
      <button class="danger" type="submit">Delete lens</button>
    </form>
  </details>
{/key}

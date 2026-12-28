<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { page } from '$app/state';
  import AngleOfView from '$lib/components/AngleOfView.svelte';
  import ApertureScale from '$lib/components/ApertureScale.svelte';
  import FocalRange from '$lib/components/FocalRange.svelte';
  import Gallery from '$lib/components/Gallery.svelte';
  import LensDocuments from '$lib/components/LensDocuments.svelte';
  import { splitTags } from '$lib/domain';
  import { focalLabel, money, parseAperture } from '$lib/optics';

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

  const focal = $derived(focalLabel(data.lens) ?? '—');
  const widest = $derived(parseAperture(data.lens.apertureMin));
  const smallest = $derived(parseAperture(data.lens.apertureMax));
  const amount = (minor: number | null) =>
    minor === null ? '—' : money(minor, data.lens.currency);
  const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const deleteQuestion = $derived(
    `Delete ${data.lens.manufacturer} ${data.lens.model}? This also removes its photos, ` +
      `${counted(data.entries.length, 'journal entry', 'journal entries')} and ` +
      `${counted(data.documents.length, 'document', 'documents')}. It cannot be undone.`
  );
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
      rows: [
        ['Release year', display(data.lens.releaseYear)],
        ['Condition', display(data.lens.condition)],
        ['Purchase date', data.lens.purchaseDate ? formatDate(data.lens.purchaseDate) : '—'],
        ['Purchase price', amount(data.lens.purchasePriceMinor)]
      ]
    }
  ] satisfies { title: string; rows: [string, string][] }[]);
  const lensNotes = $derived(data.entries.filter((entry) => entry.type === 'note'));
  const memories = $derived(data.entries.filter((entry) => entry.type === 'memory'));
  let newEntryType = $state('note');
  $effect(() => {
    if (form?.entryAction === 'create') newEntryType = String(form.entryValues?.type ?? 'note');
  });
  const entryError = (name: 'type' | 'eventDate' | 'body') => form?.entryErrors?.[name]?.[0];
</script>

<svelte:head><title>{data.lens.manufacturer} {data.lens.model} · Glassbook</title></svelte:head>

{#if page.url.searchParams.has('photoError')}
  <p class="error-banner" role="alert">
    The lens is saved, but at least one photo could not be added. Try it again under Manage photos.
  </p>
{/if}

<header class="lens-head">
  <div>
    <p class="maker">{data.lens.manufacturer}</p>
    <h1>{data.lens.model.replace(/(\d)-(?=\d)/g, '$1\u2011')}</h1>
    <ul class="lens-marks" aria-label="Status and tags">
      <li><span class="badge">{data.lens.ownership}</span></li>
      {#each splitTags(data.lens.tags) as tag}
        <li><a class="tag" href={`/lenses?tag=${encodeURIComponent(tag)}`}>{tag}</a></li>
      {/each}
    </ul>
  </div>
  <div class="form-actions">
    <a class="button ghost" href={`/lenses/new?from=${data.lens.id}`} data-online-only>Duplicate</a>
    <a class="button quiet-on-phone" href={`/lenses/${data.lens.id}/edit`} data-online-only
      >Edit lens</a
    >
  </div>
</header>

<div class="lens-hero">
  <Gallery photos={data.photos} alt={`${data.lens.manufacturer} ${data.lens.model}`} />

  <aside class="plate" aria-label="At a glance">
    <p class="plate-figures">
      <strong>{focal}</strong>
      {#if data.lens.apertureMin}<strong>ƒ/{data.lens.apertureMin}</strong>{/if}
    </p>
    {#if widest}<ApertureScale {widest} {smallest} />{/if}
    {#if data.lens.focalMinMm}
      <AngleOfView
        min={data.lens.focalMinMm}
        max={data.lens.focalMaxMm ?? data.lens.focalMinMm}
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

{#if data.peers.some((peer) => peer.id === data.lens.id) && data.peers.length > 1}
  <section class="lens-section" aria-labelledby="place-heading">
    <h2 id="place-heading">Where it sits in your range</h2>
    <FocalRange lenses={data.peers} current={data.lens.id} />
  </section>
{/if}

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

<section>
  <details data-online-only class="manage-photos card" open={!data.photos.length}>
    <summary>Manage photos</summary>

    {#if data.photos.length}
      <ul class="manage-list">
        {#each data.photos as photo (photo.id)}
          <li>
            <img src={`/images/${photo.id}/thumbnail`} alt={photo.originalName} />
            <div class="manage-actions">
              {#if photo.isCover}<span class="badge">cover</span>{/if}
              <form data-online-only method="POST" action="?/movePhoto">
                <input type="hidden" name="photoId" value={photo.id} />
                <input type="hidden" name="direction" value="up" />
                <button
                  class="ghost small"
                  type="submit"
                  disabled={photo.position === 0}
                  aria-label="Move photo earlier">←</button
                >
              </form>
              <form data-online-only method="POST" action="?/movePhoto">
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
                <form data-online-only method="POST" action="?/cover">
                  <input type="hidden" name="photoId" value={photo.id} />
                  <button class="ghost small" type="submit">Make cover</button>
                </form>
              {/if}
              <form
                data-online-only
                method="POST"
                action="?/deletePhoto"
                onsubmit={(event) => {
                  if (!confirm('Remove this photo?')) event.preventDefault();
                }}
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
      enctype="multipart/form-data"
      class="upload-form stack"
    >
      <label>
        Add photo (JPEG, PNG, or WebP)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
      </label>
      {#if form?.uploadError}<p class="field-error" role="alert">{form.uploadError}</p>{/if}
      <button class="ghost" type="submit">Upload photo</button>
    </form>
  </details>
</section>

<section class="journal-section" aria-labelledby="journal-heading">
  <h2 id="journal-heading">Memories & lens notes</h2>

  {#if form?.entryMessage}<p class="error-banner" role="alert">{form.entryMessage}</p>{/if}

  <div class="journal-columns">
    <section aria-labelledby="memories-heading">
      <h3 id="memories-heading">Memories</h3>
      {#if memories.length}
        <div class="entry-list memory-timeline">
          {#each memories as entry (entry.id)}
            <article class="journal-entry card">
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
                      <form data-online-only method="POST" action="?/detachEntryImage">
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
                onsubmit={(event) => {
                  if (!confirm('Delete this memory?')) event.preventDefault();
                }}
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
            <article class="journal-entry card">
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
                onsubmit={(event) => {
                  if (!confirm('Delete this lens note?')) event.preventDefault();
                }}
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
    open={!data.entries.length ||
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
    >
      <div class="entry-form-row">
        <label>
          Entry type
          <select name="type" bind:value={newEntryType}>
            <option value="note">Lens note</option>
            <option value="memory">Memory</option>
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
        {newEntryType === 'memory' ? 'What happened?' : 'What should you remember about this lens?'}
        <textarea name="body" required
          >{form?.entryAction === 'create' ? (form.entryValues?.body ?? '') : ''}</textarea
        >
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

<LensDocuments documents={data.documents} error={form?.documentError} />

<details data-online-only class="danger-zone">
  <summary>Delete this lens</summary>
  <p class="muted">
    This removes the lens with its photos, journal and documents. It cannot be undone.
  </p>
  <form
    data-online-only
    method="POST"
    action="?/delete"
    onsubmit={(event) => {
      if (!confirm(deleteQuestion)) event.preventDefault();
    }}
  >
    <button class="danger" type="submit">Delete lens</button>
  </form>
</details>

<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import { onMount, tick } from 'svelte';
  import {
    conditions,
    focalTypes,
    lensLimits,
    ownerships,
    priceFromMinor,
    titled,
    aperturePattern
  } from '$lib/domain';

  let {
    value = {},
    form,
    manufacturers = [],
    mounts = [],
    submitLabel = 'Save lens',
    cancelHref = '/'
  }: {
    value?: Record<string, unknown>;
    form?: {
      values?: Record<string, unknown>;
      errors?: Record<string, string[] | undefined>;
      message?: string;
    } | null;
    manufacturers?: { name: string }[];
    mounts?: { name: string }[];
    submitLabel?: string;
    cancelHref?: string;
  } = $props();

  const field = (name: string, fallback: unknown = '') =>
    form?.values?.[name] ?? value[name] ?? fallback;
  // What the browser rejects is shown the same way as what the server rejects.
  let caught = $state<Record<string, string | undefined>>({});
  const error = (name: string) => caught[name] ?? form?.errors?.[name]?.[0];
  const inferredFocalType = () =>
    value.focalMaxMm !== undefined &&
    value.focalMaxMm !== null &&
    value.focalMaxMm !== value.focalMinMm
      ? 'zoom'
      : 'prime';

  const groups: Record<string, string[]> = {
    physical: ['elements', 'groups', 'weightGrams', 'lengthMm', 'diameterMm', 'filterThreadMm'],
    storage: ['condition', 'storageLocation', 'serialNumber', 'tags'],
    money: ['purchaseDate', 'purchasePrice', 'estimatedValue', 'currency']
  };
  const hasError = (group: string) => groups[group].some((name) => error(name));
  // Folded groups say how complete they are, so nothing has to be opened to check.
  const filled = (group: string) => {
    // Prices are stored under another name than the field that edits them.
    const stored = (name: string) =>
      name === 'purchasePrice' || name === 'estimatedValue' ? `${name}Minor` : name;
    const done = groups[group].filter((name) => (value[stored(name)] ?? '') !== '').length;
    return `${done} of ${groups[group].length} filled`;
  };
  // A field inside a folded group cannot be focused until the group opens.
  function revealInvalid(event: Event) {
    (event.target as Element).closest('details')?.setAttribute('open', '');
  }
  // Typed input only lives in this page, so leaving it asks first.
  let edited = false;
  let submitting = false;
  beforeNavigate((navigation) => {
    const rejected = Boolean(form?.errors || form?.message);
    if (submitting || !(edited || rejected)) return;
    // Closing or reloading the tab gets the browser's own prompt.
    if (navigation.type === 'leave' || !confirm('Discard your unsaved changes?')) {
      navigation.cancel();
    }
  });
  const labels: Record<string, string> = {
    manufacturer: 'Manufacturer',
    model: 'Model',
    mount: 'Mount',
    releaseYear: 'Release year',
    focalMinMm: 'Focal length',
    focalMaxMm: 'Maximum focal length',
    apertureMin: 'Maximum aperture',
    apertureMax: 'Minimum aperture',
    elements: 'Elements',
    groups: 'Groups',
    weightGrams: 'Weight',
    lengthMm: 'Length',
    diameterMm: 'Diameter',
    filterThreadMm: 'Filter thread',
    ownership: 'Status',
    condition: 'Condition',
    storageLocation: 'Stored in',
    serialNumber: 'Serial number',
    tags: 'Tags',
    purchaseDate: 'Purchase date',
    purchasePrice: 'Purchase price',
    estimatedValue: 'Current value',
    currency: 'Currency',
    notes: 'About this lens'
  };
  const problems = $derived(
    Object.keys({ ...form?.errors, ...caught }).flatMap((name) => {
      const message = error(name);
      return message ? [{ name, message }] : [];
    })
  );
  function plain(input: HTMLInputElement) {
    const { validity, min, max } = input;
    if (validity.patternMismatch)
      return 'Enter an f-number such as 1.4, or a range such as 4.5-6.7';
    if (validity.valueMissing) return 'This is required';
    if (validity.badInput) return 'Enter a number';
    if (validity.rangeUnderflow) return `Enter ${min} or more`;
    if (validity.rangeOverflow) return `Enter ${max} or less`;
    if (validity.stepMismatch) return 'Use fewer decimal places';
    return input.validationMessage;
  }
  async function reject(event: Event) {
    event.preventDefault();
    revealInvalid(event);
    const input = event.target as HTMLInputElement;
    // Every invalid field fires in turn; focus moves once they are all listed.
    const first = !Object.values(caught).some(Boolean);
    caught[input.name] = plain(input);
    if (!first) return;
    await tick();
    summary?.focus();
    summary?.scrollIntoView({ block: 'center' });
  }
  // Ties a control to its message, and gives the summary something to jump to.
  const control = (name: string) => ({
    id: `field-${name}`,
    'aria-invalid': error(name) ? true : undefined,
    'aria-describedby': error(name) ? `error-${name}` : undefined
  });
  function jump(event: Event, name: string) {
    event.preventDefault();
    const target = document.getElementById(`field-${name}`);
    target?.closest('details')?.setAttribute('open', '');
    target?.focus();
  }
  let summary = $state<HTMLElement>();
  // A rejected save reloads the page at the top; say so where the reader lands.
  onMount(() => summary?.focus());
  let focalType = $state(String(field('focalType', inferredFocalType())));
</script>

<svelte:window onpageshow={() => (submitting = false)} />

{#snippet problem(name: string)}
  {#if error(name)}<span class="field-error" id={`error-${name}`}>{error(name)}</span>{/if}
{/snippet}

{#if form?.message}<p class="error-banner" role="alert">{form.message}</p>{/if}
{#if problems.length}
  <div class="error-banner error-summary" role="alert" tabindex="-1" bind:this={summary}>
    <strong>Nothing was saved yet.</strong>
    <ul>
      {#each problems as { name, message } (name)}
        <li>
          <a href={`#field-${name}`} onclick={(event) => jump(event, name)}
            >{labels[name] ?? name}: {message}</a
          >
        </li>
      {/each}
    </ul>
    {#if !value.id && (form?.errors || form?.message)}<p>
        If you had picked photos, choose them again.
      </p>{/if}
  </div>
{/if}
<form
  method="POST"
  enctype="multipart/form-data"
  class="lens-form card"
  oninvalidcapture={reject}
  oninput={(event) => {
    edited = true;
    const { name } = event.target as HTMLInputElement;
    if (caught[name]) caught[name] = undefined;
  }}
  onsubmit={() => (submitting = true)}
>
  <section class="form-section">
    <h2>Identity</h2>
    <div class="form-fields">
      <label>
        Manufacturer *
        <input
          name="manufacturer"
          {...control('manufacturer')}
          maxlength={lensLimits.manufacturer}
          list="manufacturers"
          required
          value={field('manufacturer')}
        />
        <datalist id="manufacturers">
          {#each manufacturers as item}<option value={item.name}></option>{/each}
        </datalist>
        {@render problem('manufacturer')}
      </label>
      <label>
        Model *
        <input
          name="model"
          {...control('model')}
          maxlength={lensLimits.model}
          required
          value={field('model')}
        />
        {@render problem('model')}
      </label>
      <label>
        Mount
        <input
          name="mount"
          {...control('mount')}
          maxlength={lensLimits.mount}
          list="mounts"
          value={field('mount')}
        />
        <datalist id="mounts">
          {#each mounts as item}<option value={item.name}></option>{/each}
        </datalist>
        {@render problem('mount')}
      </label>
      <label>
        Release year
        <input
          name="releaseYear"
          {...control('releaseYear')}
          type="number"
          min="1800"
          max="2200"
          value={field('releaseYear')}
        />
        {@render problem('releaseYear')}
      </label>
      <label>
        Status
        <select name="ownership" {...control('ownership')}>
          {#each ownerships as option}
            <option value={option} selected={field('ownership', 'owned') === option}
              >{titled(option)}</option
            >
          {/each}
        </select>
        {@render problem('ownership')}
      </label>
    </div>
  </section>

  <section class="form-section">
    <h2>Optics</h2>
    <div class="form-fields">
      <label>
        Lens type *
        <select name="focalType" {...control('focalType')} bind:value={focalType}>
          {#each focalTypes as option}
            <option value={option}>
              {option === 'prime'
                ? 'Prime lens — fixed focal length'
                : 'Zoom lens — variable focal length'}
            </option>
          {/each}
        </select>
        {@render problem('focalType')}
      </label>
      {#if focalType === 'prime'}
        <label>
          Focal length (mm) *
          <input
            name="focalMinMm"
            {...control('focalMinMm')}
            type="number"
            min="0.1"
            step="0.1"
            required
            value={field('focalMinMm')}
          />
          {@render problem('focalMinMm')}
        </label>
      {:else}
        <label>
          Minimum focal length (mm) *
          <input
            name="focalMinMm"
            {...control('focalMinMm')}
            type="number"
            min="0.1"
            step="0.1"
            required
            value={field('focalMinMm')}
          />
          {@render problem('focalMinMm')}
        </label>
        <label>
          Maximum focal length (mm) *
          <input
            name="focalMaxMm"
            {...control('focalMaxMm')}
            type="number"
            min="0.1"
            step="0.1"
            required
            value={field('focalMaxMm')}
          />
          {@render problem('focalMaxMm')}
        </label>
      {/if}
      <label>
        Maximum aperture
        <input
          name="apertureMin"
          {...control('apertureMin')}
          maxlength={lensLimits.aperture}
          pattern={aperturePattern}
          placeholder="e.g. 1.4"
          value={field('apertureMin')}
        />
        {@render problem('apertureMin')}
      </label>
      <label>
        Minimum aperture
        <input
          name="apertureMax"
          {...control('apertureMax')}
          maxlength={lensLimits.aperture}
          pattern={aperturePattern}
          placeholder="e.g. 16"
          value={field('apertureMax')}
        />
        {@render problem('apertureMax')}
      </label>
    </div>
  </section>

  {#if !value.id}
    <section class="form-section">
      <h2>Photos</h2>
      <div class="form-fields">
        <label class="wide">
          Add photos now, or later on the lens page
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" multiple />
          <span class="field-hint">JPEG, PNG or WebP. The first one becomes the cover.</span>
        </label>
      </div>
    </section>
  {/if}

  <details class="form-section form-more" open={hasError('physical')}>
    <summary>
      <span>Physical details</span>
      {#if value.manufacturer}<span class="form-filled">{filled('physical')}</span>{/if}
    </summary>
    <div class="form-fields">
      <label>
        Elements
        <input
          name="elements"
          {...control('elements')}
          type="number"
          min="0"
          value={field('elements')}
        />
        {@render problem('elements')}
      </label>
      <label>
        Groups
        <input name="groups" {...control('groups')} type="number" min="0" value={field('groups')} />
        {@render problem('groups')}
      </label>
      <label>
        Weight (g)
        <input
          name="weightGrams"
          {...control('weightGrams')}
          type="number"
          min="0"
          value={field('weightGrams')}
        />
        {@render problem('weightGrams')}
      </label>
      <label>
        Length (mm)
        <input
          name="lengthMm"
          {...control('lengthMm')}
          type="number"
          min="0"
          value={field('lengthMm')}
        />
        {@render problem('lengthMm')}
      </label>
      <label>
        Diameter (mm)
        <input
          name="diameterMm"
          {...control('diameterMm')}
          type="number"
          min="0"
          value={field('diameterMm')}
        />
        {@render problem('diameterMm')}
      </label>
      <label>
        Filter thread (mm)
        <input
          name="filterThreadMm"
          {...control('filterThreadMm')}
          type="number"
          min="0"
          value={field('filterThreadMm')}
        />
        {@render problem('filterThreadMm')}
      </label>
    </div>
  </details>

  <details class="form-section form-more" open={hasError('storage')}>
    <summary>
      <span>Condition and storage</span>
      {#if value.manufacturer}<span class="form-filled">{filled('storage')}</span>{/if}
    </summary>
    <div class="form-fields">
      <label>
        Condition
        <select name="condition" {...control('condition')}>
          {#each conditions as option}
            <option value={option} selected={field('condition', 'good') === option}
              >{titled(option)}</option
            >
          {/each}
        </select>
        {@render problem('condition')}
      </label>
      <label>
        Stored in
        <input
          name="storageLocation"
          {...control('storageLocation')}
          maxlength={lensLimits.storageLocation}
          placeholder="e.g. Dry cabinet, shelf 2"
          value={field('storageLocation')}
        />
        {@render problem('storageLocation')}
      </label>
      <label>
        Serial number
        <input
          name="serialNumber"
          {...control('serialNumber')}
          maxlength={lensLimits.serialNumber}
          value={field('serialNumber')}
        />
        {@render problem('serialNumber')}
      </label>
      <label>
        Tags
        <input
          name="tags"
          {...control('tags')}
          maxlength={lensLimits.tags}
          placeholder="e.g. portrait, adapted"
          value={field('tags')}
        />
        {@render problem('tags')}
      </label>
    </div>
  </details>

  <details class="form-section form-more" open={hasError('money')}>
    <summary>
      <span>Purchase and value</span>
      {#if value.manufacturer}<span class="form-filled">{filled('money')}</span>{/if}
    </summary>
    <div class="form-fields">
      <label>
        Purchase date
        <input
          name="purchaseDate"
          {...control('purchaseDate')}
          type="date"
          value={field('purchaseDate')}
        />
        {@render problem('purchaseDate')}
      </label>
      <label>
        Purchase price
        <input
          name="purchasePrice"
          {...control('purchasePrice')}
          type="number"
          min="0"
          step="0.01"
          value={form?.values?.purchasePrice ??
            priceFromMinor((value.purchasePriceMinor as number | null) ?? null)}
        />
        {@render problem('purchasePrice')}
      </label>
      <label>
        Current value
        <input
          name="estimatedValue"
          {...control('estimatedValue')}
          type="number"
          min="0"
          step="0.01"
          value={form?.values?.estimatedValue ??
            priceFromMinor((value.estimatedValueMinor as number | null) ?? null)}
        />
        {@render problem('estimatedValue')}
      </label>
      <label>
        Currency
        <input
          name="currency"
          {...control('currency')}
          maxlength="3"
          required
          value={field('currency', 'EUR')}
        />
        {@render problem('currency')}
      </label>
    </div>
  </details>

  {#if value.notes}
    <section class="form-section">
      <h2>Description</h2>
      <div class="form-fields">
        <label class="wide">
          About this lens
          <textarea name="notes" {...control('notes')} maxlength={lensLimits.notes}
            >{field('notes')}</textarea
          >
          {@render problem('notes')}
        </label>
      </div>
    </section>
  {/if}

  <div class="form-actions">
    <button type="submit" data-busy="Saving…">{submitLabel}</button>
    <a class="button ghost" href={value.id ? `/lenses/${value.id}` : cancelHref}>Cancel</a>
  </div>
</form>

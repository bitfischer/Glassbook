<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import { conditions, focalTypes, ownerships, priceFromMinor } from '$lib/domain';

  let {
    value = {},
    form,
    manufacturers = [],
    mounts = [],
    submitLabel = 'Save lens'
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
  } = $props();

  const field = (name: string, fallback: unknown = '') =>
    form?.values?.[name] ?? value[name] ?? fallback;
  const error = (name: string) => form?.errors?.[name]?.[0];
  const inferredFocalType = () =>
    value.focalMaxMm !== undefined &&
    value.focalMaxMm !== null &&
    value.focalMaxMm !== value.focalMinMm
      ? 'zoom'
      : 'prime';

  const groups: Record<string, string[]> = {
    physical: ['elements', 'groups', 'weightGrams', 'lengthMm', 'diameterMm', 'filterThreadMm'],
    storage: ['ownership', 'condition', 'storageLocation', 'serialNumber', 'tags'],
    money: ['purchaseDate', 'purchasePriceMinor', 'estimatedValueMinor', 'currency']
  };
  const hasError = (group: string) => groups[group].some((name) => error(name));
  // Folded groups say how complete they are, so nothing has to be opened to check.
  const filled = (group: string) => {
    const done = groups[group].filter((name) => (value[name] ?? '') !== '').length;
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
  let focalType = $state(String(field('focalType', inferredFocalType())));
</script>

<svelte:window onpageshow={() => (submitting = false)} />

{#if form?.message}<p class="error-banner" role="alert">{form.message}</p>{/if}
<form
  method="POST"
  enctype="multipart/form-data"
  class="lens-form card"
  oninvalidcapture={revealInvalid}
  oninput={() => (edited = true)}
  onsubmit={() => (submitting = true)}
>
  <section class="form-section">
    <h2>Identity</h2>
    <div class="form-fields">
      <label>
        Manufacturer *
        <input name="manufacturer" list="manufacturers" required value={field('manufacturer')} />
        <datalist id="manufacturers">
          {#each manufacturers as item}<option value={item.name}></option>{/each}
        </datalist>
        {#if error('manufacturer')}<span class="field-error">{error('manufacturer')}</span>{/if}
      </label>
      <label>
        Model *
        <input name="model" required value={field('model')} />
        {#if error('model')}<span class="field-error">{error('model')}</span>{/if}
      </label>
      <label>
        Mount
        <input name="mount" list="mounts" value={field('mount')} />
        <datalist id="mounts">
          {#each mounts as item}<option value={item.name}></option>{/each}
        </datalist>
      </label>
      <label>
        Release year
        <input
          name="releaseYear"
          type="number"
          min="1800"
          max="2200"
          value={field('releaseYear')}
        />
        {#if error('releaseYear')}<span class="field-error">{error('releaseYear')}</span>{/if}
      </label>
    </div>
  </section>

  <section class="form-section">
    <h2>Optics</h2>
    <div class="form-fields">
      <label>
        Lens type *
        <select name="focalType" bind:value={focalType}>
          {#each focalTypes as option}
            <option value={option}>
              {option === 'prime'
                ? 'Prime lens — fixed focal length'
                : 'Zoom lens — variable focal length'}
            </option>
          {/each}
        </select>
      </label>
      {#if focalType === 'prime'}
        <label>
          Focal length (mm) *
          <input
            name="focalMinMm"
            type="number"
            min="0.1"
            step="0.1"
            required
            value={field('focalMinMm')}
          />
          {#if error('focalMinMm')}<span class="field-error">{error('focalMinMm')}</span>{/if}
        </label>
      {:else}
        <label>
          Minimum focal length (mm) *
          <input
            name="focalMinMm"
            type="number"
            min="0.1"
            step="0.1"
            required
            value={field('focalMinMm')}
          />
          {#if error('focalMinMm')}<span class="field-error">{error('focalMinMm')}</span>{/if}
        </label>
        <label>
          Maximum focal length (mm) *
          <input
            name="focalMaxMm"
            type="number"
            min="0.1"
            step="0.1"
            required
            value={field('focalMaxMm')}
          />
          {#if error('focalMaxMm')}<span class="field-error">{error('focalMaxMm')}</span>{/if}
        </label>
      {/if}
      <label>
        Maximum aperture
        <input name="apertureMin" placeholder="e.g. 1.4" value={field('apertureMin')} />
      </label>
      <label>
        Minimum aperture
        <input name="apertureMax" placeholder="e.g. 16" value={field('apertureMax')} />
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
      {#if value.id}<span class="form-filled">{filled('physical')}</span>{/if}
    </summary>
    <div class="form-fields">
      <label>
        Elements
        <input name="elements" type="number" min="0" value={field('elements')} />
      </label>
      <label>
        Groups
        <input name="groups" type="number" min="0" value={field('groups')} />
      </label>
      <label>
        Weight (g)
        <input name="weightGrams" type="number" min="0" value={field('weightGrams')} />
      </label>
      <label>
        Length (mm)
        <input name="lengthMm" type="number" min="0" value={field('lengthMm')} />
      </label>
      <label>
        Diameter (mm)
        <input name="diameterMm" type="number" min="0" value={field('diameterMm')} />
      </label>
      <label>
        Filter thread (mm)
        <input name="filterThreadMm" type="number" min="0" value={field('filterThreadMm')} />
      </label>
    </div>
  </details>

  <details class="form-section form-more" open={hasError('storage')}>
    <summary>
      <span>Condition and storage</span>
      {#if value.id}<span class="form-filled">{filled('storage')}</span>{/if}
    </summary>
    <div class="form-fields">
      <label>
        Status
        <select name="ownership">
          {#each ownerships as option}
            <option value={option} selected={field('ownership', 'owned') === option}
              >{option}</option
            >
          {/each}
        </select>
      </label>
      <label>
        Condition
        <select name="condition">
          {#each conditions as option}
            <option value={option} selected={field('condition', 'good') === option}>{option}</option
            >
          {/each}
        </select>
      </label>
      <label>
        Stored in
        <input
          name="storageLocation"
          placeholder="e.g. Dry cabinet, shelf 2"
          value={field('storageLocation')}
        />
      </label>
      <label>
        Serial number
        <input name="serialNumber" value={field('serialNumber')} />
      </label>
      <label>
        Tags
        <input name="tags" placeholder="e.g. portrait, adapted" value={field('tags')} />
      </label>
    </div>
  </details>

  <details class="form-section form-more" open={hasError('money')}>
    <summary>
      <span>Purchase and value</span>
      {#if value.id}<span class="form-filled">{filled('money')}</span>{/if}
    </summary>
    <div class="form-fields">
      <label>
        Purchase date
        <input name="purchaseDate" type="date" value={field('purchaseDate')} />
      </label>
      <label>
        Purchase price
        <input
          name="purchasePrice"
          type="number"
          min="0"
          step="0.01"
          value={form?.values?.purchasePrice ??
            priceFromMinor((value.purchasePriceMinor as number | null) ?? null)}
        />
      </label>
      <label>
        Current value
        <input
          name="estimatedValue"
          type="number"
          min="0"
          step="0.01"
          value={form?.values?.estimatedValue ??
            priceFromMinor((value.estimatedValueMinor as number | null) ?? null)}
        />
      </label>
      <label>
        Currency
        <input name="currency" maxlength="3" required value={field('currency', 'EUR')} />
        {#if error('currency')}<span class="field-error">{error('currency')}</span>{/if}
      </label>
    </div>
  </details>

  {#if value.notes}
    <section class="form-section">
      <h2>Description</h2>
      <div class="form-fields">
        <label class="wide">
          About this lens
          <textarea name="notes">{field('notes')}</textarea>
        </label>
      </div>
    </section>
  {/if}

  <div class="form-actions">
    <button type="submit">{submitLabel}</button>
    <a class="button ghost" href={value.id ? `/lenses/${value.id}` : '/'}>Cancel</a>
  </div>
</form>

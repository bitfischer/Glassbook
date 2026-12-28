<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { page } from '$app/state';
  import LensForm from '$lib/components/LensForm.svelte';
  let { data, form } = $props();
</script>

<svelte:head><title>Add a lens · Glassbook</title></svelte:head>
<div class="page-header">
  <div>
    <h1 class="form-title">{data.copy ? 'Add a copy' : 'Add a lens'}</h1>
  </div>
</div>
<!-- Keyed: going from a copy to a blank form must not keep the copied fields. -->
{#key page.url.search}
  <LensForm
    value={data.copy ?? { currency: data.defaultCurrency }}
    {form}
    manufacturers={data.manufacturers}
    mounts={data.mounts}
    submitLabel="Add lens"
    cancelHref={data.copy ? `/lenses/${data.copy.sourceId}` : '/'}
  />
{/key}

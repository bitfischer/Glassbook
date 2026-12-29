<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { page } from '$app/state';
  import { connection } from '$lib/offline/connection.svelte';
</script>

<svelte:head><title>{page.status === 404 ? 'Not found' : 'Error'} · Glassbook</title></svelte:head>

<section class="card stack error-page">
  {#if connection.offline && page.status !== 404}
    <h1>This page needs the server</h1>
    <p>
      You are offline. Browsing the collection still works; editing, settings and exports return
      when Glassbook can reach the server.
    </p>
    <p><a class="button" href="/lenses">Back to the collection</a></p>
  {:else if page.status === 404}
    <h1>Nothing at this address</h1>
    <p>The lens may have been deleted, or the link is mistyped.</p>
    <p><a class="button" href="/lenses">Back to the collection</a></p>
  {:else}
    <h1>Something went wrong</h1>
    <p>
      Glassbook could not finish that. Try again, and if it keeps happening, look at the server’s
      log.
    </p>
    <p class="muted">{page.error?.message} (error {page.status})</p>
    <p>
      <button class="button" type="button" onclick={() => location.reload()}>Try again</button>
      <a class="button ghost" href="/">Back home</a>
    </p>
  {/if}
</section>

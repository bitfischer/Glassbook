<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import { commitPending, pending, undoPending } from '$lib/later.svelte';

  beforeNavigate(commitPending);

  // The control that had focus is gone, so the way back takes it.
  const focusOnArrival = (node: HTMLButtonElement) => node.focus({ preventScroll: true });
</script>

<svelte:window onpagehide={commitPending} />

<div class="undo-region" role="status">
  {#if pending.message}
    <p class="notice undo-bar">
      {pending.message}
      <button class="ghost small" type="button" use:focusOnArrival onclick={undoPending}
        >Undo</button
      >
      <button class="ghost small" type="button" onclick={commitPending}>Dismiss</button>
    </p>
  {:else if pending.problem}
    <p class="notice">{pending.problem}</p>
  {/if}
</div>

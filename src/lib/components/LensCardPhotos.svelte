<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  let { photoIds }: { photoIds: number[] } = $props();

  let active = $state(0);
  function updateActive(event: Event) {
    const viewport = event.currentTarget as HTMLDivElement;
    if (viewport.clientWidth) active = Math.round(viewport.scrollLeft / viewport.clientWidth);
  }

  function forwardVerticalWheel(event: WheelEvent) {
    // Ctrl or Cmd with the wheel, and a trackpad pinch, are the browser's zoom.
    if (event.ctrlKey || event.metaKey) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

    event.preventDefault();
    window.scrollBy({ top: event.deltaY, behavior: 'instant' });
  }
</script>

<div
  class="lens-card-gallery"
  tabindex="-1"
  data-swipe-navigation-exempt
  aria-hidden="true"
  onscroll={updateActive}
  onwheel={forwardVerticalWheel}
>
  {#each photoIds as photoId}
    <img src={`/images/${photoId}/thumbnail`} alt="" loading="lazy" draggable="false" />
  {/each}
</div>

{#if photoIds.length > 1}
  <div class="lens-card-gallery-position" aria-hidden="true">
    {#each photoIds as photoId}
      <span class:active={photoId === photoIds[active]}></span>
    {/each}
  </div>
{/if}

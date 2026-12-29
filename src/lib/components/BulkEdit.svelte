<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { enhance } from '$app/forms';
  import { ownerships, titled } from '$lib/domain';
  import { keepPlace } from '$lib/keep-place';

  let { error, total }: { error?: string; total: number } = $props();
  let ticked = $state(0);
  const boxes = () => [
    ...document.querySelectorAll<HTMLInputElement>('input[type=checkbox][form="bulk-edit"]')
  ];
  const count = () => (ticked = boxes().filter((box) => box.checked).length);
  function onTop(node: HTMLElement) {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }
  function tickAll(on: boolean) {
    for (const box of boxes()) box.checked = on;
    count();
  }
</script>

<svelte:window onchange={count} />

<!-- The rows' checkboxes belong to this form through their `form` attribute. -->
<form
  id="bulk-edit"
  class="bulk-edit card"
  method="POST"
  action="?/bulk"
  data-online-only
  use:enhance={keepPlace({ reset: false })}
>
  <p class="muted">Tick lenses in the list, then fill in only what should change.</p>
  <div class="bulk-tally">
    <strong aria-live="polite">{ticked} of {total} ticked</strong>
    <button class="ghost small" type="button" onclick={() => tickAll(ticked < total)}
      >{ticked < total ? 'Tick all shown' : 'Untick all'}</button
    >
  </div>
  <label>Stored in<input name="storageLocation" maxlength="120" /></label>
  <label
    >Status
    <select name="ownership">
      <option value="">Leave as is</option>
      {#each ownerships as option}<option value={option}>{titled(option)}</option>{/each}
    </select>
  </label>
  <label>Add a tag<input name="tag" maxlength="60" /></label>
  {#if error}<p class="error-banner" role="alert" tabindex="-1" data-problem>{error}</p>{/if}
</form>

<!-- Outside the page, which is transformed for swiping and would carry a fixed bar away with it. -->
<div class="bulk-apply" use:onTop>
  <button type="submit" form="bulk-edit" data-busy="Saving…" data-online-only
    >Change {ticked || ''} ticked {ticked === 1 ? 'lens' : 'lenses'}</button
  >
</div>

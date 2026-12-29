<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { afterNavigate, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { untrack } from 'svelte';

  // Redirects carry `?done=`, form actions return a flag; both end up as one spoken line.
  const redirects: Record<string, string> = {
    added: 'Lens added',
    saved: 'Changes saved',
    deleted: 'Lens deleted'
  };
  const results: Record<string, string> = {
    uploaded: 'Photo added',
    moved: 'Photo moved',
    photoDeleted: 'Photo removed',
    coverUpdated: 'Cover photo changed',
    documentAdded: 'Document attached',
    documentDeleted: 'Document deleted',
    entryCreated: 'Added to the journal',
    entryUpdated: 'Journal entry saved',
    entryDeleted: 'Journal entry deleted',
    entryImagesAttached: 'Photos added to the memory',
    entryImageDetached: 'Photo removed from the memory'
  };

  // Settings answers with its own sentence, shown here too since the page may be scrolled down.
  const resultMessage = (form: Record<string, unknown> | null) =>
    typeof form?.message === 'string' && ['/settings', '/lenses'].includes(page.url.pathname)
      ? form.message
      : results[Object.keys(results).find((key) => form?.[key] === true) ?? ''];

  let message = $state('');
  let timer: ReturnType<typeof setTimeout>;

  function say(next: string) {
    clearTimeout(timer);
    message = next;
    if (next) timer = setTimeout(() => (message = ''), 5000);
  }

  // Runs after mount and after each navigation, so the live region exists before its text arrives.
  afterNavigate(() => {
    const done = page.url.searchParams.get('done');
    say((done && redirects[done]) || resultMessage(page.form) || '');
    if (done) {
      // A reload or a bookmark should not announce it again. The router is ready a tick later.
      const url = new URL(page.url);
      url.searchParams.delete('done');
      setTimeout(() => replaceState(url, page.state));
    }
  });

  // Forms that keep their place report back without navigating.
  $effect(() => {
    const next = resultMessage(page.form);
    if (next) untrack(() => say(next));
  });
</script>

<div class="notice-region" role="status">
  {#if message}<p class="notice">{message}</p>{/if}
</div>

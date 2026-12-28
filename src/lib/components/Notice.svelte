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

  // Redirects carry `?done=`, form actions return a flag; both end up as one spoken line.
  const redirects: Record<string, string> = {
    added: 'Lens added',
    saved: 'Changes saved',
    duplicated: 'Lens duplicated',
    deleted: 'Lens deleted'
  };
  const results: Record<string, string> = {
    uploaded: 'Photo added',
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

  let message = $state('');
  let timer: ReturnType<typeof setTimeout>;

  // Runs after mount and after each navigation, so the live region exists before its text arrives.
  afterNavigate(() => {
    const done = page.url.searchParams.get('done');
    const flag = Object.keys(results).find((key) => page.form?.[key] === true);
    const next = (flag ? results[flag] : done && redirects[done]) || '';
    clearTimeout(timer);
    message = next;
    if (next) timer = setTimeout(() => (message = ''), 5000);
    if (done) {
      // A reload or a bookmark should not announce it again. The router is ready a tick later.
      const url = new URL(page.url);
      url.searchParams.delete('done');
      setTimeout(() => replaceState(url, page.state));
    }
  });
</script>

<div class="notice-region" role="status">
  {#if message}<p class="notice">{message}</p>{/if}
</div>

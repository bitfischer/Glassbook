<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { enhance } from '$app/forms';
  import { deleteLater } from '$lib/later.svelte';
  import { keepPlace, openAtStart } from '$lib/keep-place';
  import type { LensDocumentView } from '$lib/catalogue-types';
  import { documentKinds } from '$lib/domain';

  let { documents, error }: { documents: LensDocumentView[]; error?: string } = $props();

  const names = {
    receipt: 'Receipt',
    manual: 'Manual',
    service: 'Service record',
    other: 'Other'
  };
  const size = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
</script>

<section class="lens-section" id="documents" aria-labelledby="documents-heading">
  <h2 id="documents-heading">Documents</h2>
  {#if documents.length}
    <ul class="document-list">
      {#each documents as document (document.id)}
        <li data-removable>
          <span class="document-kind">{names[document.kind]}</span>
          <a href={`/documents/${document.id}`} target="_blank" rel="noopener"
            >{document.originalName}</a
          >
          <span class="document-meta"
            >{size(document.sizeBytes)} · {new Date(document.createdAt).toLocaleDateString()}</span
          >
          <form
            data-online-only
            method="POST"
            action="?/deleteDocument"
            use:enhance={deleteLater(`Deleted ${document.originalName}`)}
          >
            <input type="hidden" name="documentId" value={document.id} />
            <button class="danger small" type="submit">Delete</button>
          </form>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="muted">Keep the receipt, the manual and service slips with the lens.</p>
  {/if}
  <details class="document-attach" data-online-only use:openAtStart={Boolean(error)}>
    <summary>Attach a receipt, manual or other file</summary>
    <form
      class="document-add"
      data-online-only
      method="POST"
      action="?/addDocument"
      use:enhance={keepPlace()}
      enctype="multipart/form-data"
    >
      <label>
        Kind
        <select name="kind">
          {#each documentKinds as kind}<option value={kind}>{names[kind]}</option>{/each}
        </select>
      </label>
      <label>
        File (PDF, image or text)
        <input
          name="document"
          type="file"
          accept=".pdf,.txt,image/jpeg,image/png,image/webp"
          required
        />
      </label>
      <button class="ghost" type="submit">Attach file</button>
    </form>
  </details>
  {#if error}<p class="field-error" role="alert" tabindex="-1" data-problem>{error}</p>{/if}
</section>

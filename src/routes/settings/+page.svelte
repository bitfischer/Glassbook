<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  let { data, form } = $props();
  let reportFields = $state([
    'lensName',
    'vendor',
    'serialNumber',
    'purchasePrice',
    'estimatedValue'
  ]);
  const catalogueOpen = $derived(
    /added\.|Value deleted|already exists|used by a lens|valid (name|value)/.test(
      form?.message ?? ''
    )
  );
</script>

<svelte:head><title>Settings · Glassbook</title></svelte:head>
<div class="page-header">
  <div>
    <h1>Settings</h1>
    <p class="muted">Manage your catalogue, access, and data.</p>
  </div>
</div>

{#if form?.message}<p
    class={form.restoreError ||
    form.authError ||
    form.message.includes('cannot') ||
    form.message.includes('exists')
      ? 'error-banner'
      : 'card settings-notice'}
    role="status"
  >
    {form.message}
  </p>{/if}

<div class="settings-layout">
  <nav class="settings-index" aria-label="Settings sections">
    <a href="#backup">Backup</a>
    <a href="#spreadsheet">Spreadsheet</a>
    <a href="#insurance">Insurance report</a>
    <a href="#daily">Lens of the day</a>
    <a href="#access">Sign-in</a>
    <a href="#values">Makers and mounts</a>
  </nav>

  <div class="settings-sections">
    <section id="backup" aria-labelledby="backup-heading">
      <h2 id="backup-heading">Backup</h2>
      <p class="muted">
        One file with your catalogue, settings, original photos and documents. Keep it somewhere
        other than this server.
      </p>
      <div class="form-actions">
        <a class="button" href="/backup">Download backup</a>
      </div>
      <details class="restore-backup">
        <summary>Restore a backup</summary>
        <form
          method="POST"
          action="?/restore"
          enctype="multipart/form-data"
          class="restore-backup-form stack"
          onsubmit={(event) => {
            if (
              !confirm(
                'Restore this backup? The current catalogue, login, settings, and original photos will be replaced.'
              )
            )
              event.preventDefault();
          }}
        >
          <div>
            <p class="eyebrow eyebrow-danger">Destructive action</p>
            <h2>Restore from backup</h2>
            <p class="muted">
              Upload a Glassbook .tar.gz backup. This replaces all catalogue data, settings, login
              credentials, original photos and documents. You may be signed out afterward.
            </p>
          </div>
          <label>
            Backup archive
            <input
              name="backup"
              type="file"
              accept=".tar.gz,.tgz,.tar,application/gzip,application/x-tar"
              required
            />
          </label>
          <button class="danger" type="submit">Restore and replace data</button>
        </form>
      </details>
    </section>

    <section id="spreadsheet" aria-labelledby="spreadsheet-heading">
      <h2 id="spreadsheet-heading">Spreadsheet</h2>
      <p class="muted">
        Export every lens as CSV, or add lenses from one. Import needs the columns Manufacturer,
        Model and Focal length; it skips lenses you already have and changes nothing if a row is
        faulty.
      </p>
      <div class="form-actions">
        <a class="button ghost" href="/export.csv" data-sveltekit-reload>Export CSV</a>
        <a class="button ghost" href="/export.csv?template=1" data-sveltekit-reload
          >Download an empty template</a
        >
      </div>
      <form method="POST" action="?/importCsv" enctype="multipart/form-data" class="import-form">
        <label>
          CSV file
          <input name="file" type="file" accept=".csv,text/csv" required />
        </label>
        <button class="ghost" type="submit" name="mode" value="check">Check file</button>
        <button class="ghost" type="submit" name="mode" value="import">Import</button>
      </form>
      {#if form?.importError}<p class="error-banner" role="alert">{form.importError}</p>{/if}
      {#if form?.report}
        <div class="import-report" role="status">
          <p>
            <strong
              >{form.report.applied
                ? `Imported ${form.report.added}.`
                : form.report.errors.length
                  ? 'Nothing imported. Fix these rows and try again.'
                  : `Ready to import ${form.report.added}. Choose the file again and press Import.`}</strong
            >
            {#if form.report.skipped}{form.report.skipped} already catalogued.{/if}
            {#if form.report.ignoredColumns.length}
              Ignored columns: {form.report.ignoredColumns.join(', ')}.
            {/if}
          </p>
          {#if form.report.errors.length}
            <ul>
              {#each form.report.errors.slice(0, 20) as problem}
                <li>Line {problem.line}: {problem.message}</li>
              {/each}
              {#if form.report.errors.length > 20}
                <li>and {form.report.errors.length - 20} more</li>
              {/if}
            </ul>
          {/if}
        </div>
      {/if}
    </section>

    <section id="insurance" aria-labelledby="insurance-heading">
      <h2 id="insurance-heading">Insurance report</h2>
      <p class="muted">A PDF of every lens you own, with the details you choose.</p>
      <form method="GET" action="/insurance-report" class="settings-report-form">
        <input type="hidden" name="fieldsConfigured" value="true" />
        <fieldset class="settings-report-fields">
          <legend>Included details</legend>
          <label class="checkbox-field">
            <input type="checkbox" name="field" value="lensName" bind:group={reportFields} />
            <span>Lens name</span>
          </label>
          <label class="checkbox-field">
            <input type="checkbox" name="field" value="vendor" bind:group={reportFields} />
            <span>Maker</span>
          </label>
          <label class="checkbox-field">
            <input type="checkbox" name="field" value="serialNumber" bind:group={reportFields} />
            <span>Serial number</span>
          </label>
          <label class="checkbox-field">
            <input type="checkbox" name="field" value="purchasePrice" bind:group={reportFields} />
            <span>Purchase price</span>
          </label>
          <label class="checkbox-field">
            <input type="checkbox" name="field" value="estimatedValue" bind:group={reportFields} />
            <span>Current value</span>
          </label>
        </fieldset>
        <button class="ghost" type="submit" disabled={!reportFields.length}>Export PDF</button>
      </form>
    </section>

    <section id="daily" aria-labelledby="daily-heading">
      <h2 id="daily-heading">Lens of the day</h2>
      <p class="muted">
        The home page shows a different lens each day, and none repeats until all have had a turn.
        You can swap today’s now; the current one stays in the history.
      </p>
      <form method="POST" action="?/chooseAgain">
        <button class="ghost" type="submit">Choose another lens</button>
      </form>
    </section>

    <section id="access" aria-labelledby="access-heading">
      <h2 id="access-heading">Sign-in</h2>
      <p class="muted">Require a username and password before opening Glassbook.</p>
      <form method="POST" action="?/authentication" class="stack settings-authentication-form">
        <label class="checkbox-field">
          <input name="enabled" type="checkbox" checked={data.authentication.enabled} />
          <span>Require sign-in</span>
        </label>
        {#if data.authentication.user}
          <p class="muted">Username: <strong>{data.authentication.user.username}</strong></p>
        {:else}
          <label>
            Username
            <input name="username" minlength="2" maxlength="60" autocomplete="username" />
          </label>
        {/if}
        <div class="settings-password-fields">
          <label>
            {data.authentication.user ? 'New password' : 'Password'}
            <input
              name="password"
              type="password"
              minlength="5"
              maxlength="200"
              autocomplete="new-password"
            />
          </label>
          <label>
            Confirm {data.authentication.user ? 'new ' : ''}password
            <input
              name="confirmPassword"
              type="password"
              minlength="5"
              maxlength="200"
              autocomplete="new-password"
            />
          </label>
        </div>
        <p class="muted">
          {#if data.authentication.user}
            Leave the password fields empty to keep the current password.
          {:else}
            A username and password are required when you turn authentication on.
          {/if}
        </p>
        <div class="form-actions">
          <button class="ghost" type="submit">Save authentication settings</button>
        </div>
      </form>
    </section>

    <section id="values" aria-labelledby="values-heading">
      <h2 id="values-heading">Makers and mounts</h2>
      <p class="muted">
        {data.manufacturers.length} makers and {data.mounts.length} mounts. These are the suggestions
        offered on the lens form.
      </p>
      <details class="settings-catalogue-values" open={catalogueOpen}>
        <summary>Edit the lists</summary>
        <div class="settings-value-grid">
          {#each [{ kind: 'manufacturer', title: 'Manufacturers', items: data.manufacturers }, { kind: 'mount', title: 'Mounts', items: data.mounts }] as group}
            <section class="settings-value-panel">
              <h3>{group.title}</h3>
              <form method="POST" action="?/add" class="settings-value-add">
                <input type="hidden" name="kind" value={group.kind} />
                <label>New {group.kind}<input name="name" required maxlength="100" /></label>
                <button class="ghost" type="submit">Add</button>
              </form>
              <div class="settings-value-list">
                {#each group.items as item}
                  <form
                    method="POST"
                    action="?/delete"
                    class="settings-value-item"
                    onsubmit={(event) => {
                      if (!confirm(`Delete ${item.name}?`)) event.preventDefault();
                    }}
                  >
                    <input type="hidden" name="kind" value={group.kind} />
                    <input type="hidden" name="id" value={item.id} />
                    <span>{item.name}</span>
                    <button class="danger small" type="submit">Delete</button>
                  </form>
                {:else}<p class="muted">No values yet.</p>{/each}
              </div>
            </section>
          {/each}
        </div>
      </details>
    </section>
  </div>
</div>

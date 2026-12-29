<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { afterNavigate, goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount, tick } from 'svelte';
  import '../app.css';
  import BrandLogo from '$lib/components/BrandLogo.svelte';
  import NavIcon from '$lib/components/NavIcon.svelte';
  import Notice from '$lib/components/Notice.svelte';
  import { connection, markOnline } from '$lib/offline/connection.svelte';
  import {
    clearOfflineData,
    loadSyncedAt,
    probeServer,
    syncMirror,
    syncMirrorSoon
  } from '$lib/offline/sync';
  import { markBusy } from '$lib/busy';
  import UndoBar from '$lib/components/UndoBar.svelte';
  import { applyTheme, readThemePreference, type Theme } from '$lib/theme';

  let { data, children } = $props();

  let theme = $state<Theme>('light');
  let themeSynced = $state(false);
  let swipeStart = $state<{ x: number; y: number } | undefined>();
  let pageTransition = $state<'idle' | 'leaving' | 'entering'>('idle');
  let slideDirection = $state<'forward' | 'back'>('forward');
  const primaryPages = ['/', '/lenses', '/challenge', '/settings'];

  $effect(() => {
    if (themeSynced) {
      return;
    }

    themeSynced = true;
    theme = readThemePreference();
    applyTheme(theme);
  });

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
  }

  function primaryPageIndex(pathname: string) {
    if (pathname.startsWith('/lenses')) return 1;
    if (pathname.startsWith('/challenge')) return 2;
    if (pathname.startsWith('/settings')) return 3;
    return 0;
  }

  const PROBE_INTERVAL = 15_000;
  const SYNC_INTERVAL = 5 * 60_000;

  async function reconnect() {
    if (!connection.offline || !(await probeServer())) return;
    markOnline();
    await syncMirror();
    await invalidateAll();
  }

  // Keeps the offline mirror current: on start, when the server becomes reachable again, when the
  // app returns to the foreground and after navigations, and periodically while it stays open.
  onMount(() => {
    void loadSyncedAt();
    if (!connection.offline) void syncMirror();
    const wake = () => (connection.offline ? reconnect() : syncMirrorSoon());
    const onVisible = () => document.visibilityState === 'visible' && void wake();
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (connection.offline) void reconnect();
      else void syncMirrorSoon(SYNC_INTERVAL);
    }, PROBE_INTERVAL);
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', onVisible);
    };
  });

  afterNavigate(() => void syncMirrorSoon());

  $effect(() => {
    if (!data.user && !connection.offline) void clearOfflineData();
  });

  const syncedLabel = $derived(
    connection.syncedAt
      ? new Date(connection.syncedAt).toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short'
        })
      : null
  );

  const pathname = $derived(page.url.pathname);
  const isFormRoute = $derived(
    pathname === '/lenses/new' || /^\/lenses\/\d+\/edit$/.test(pathname)
  );
  let collectionSearch = $state('');
  afterNavigate(() => {
    // A throwaway, used only to drop one parameter.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const search = new URLSearchParams(sessionStorage.getItem('glassbook-collection-search') ?? '');
    search.delete('done');
    collectionSearch = search.size ? `?${search}` : '';
  });
  const backLink = $derived.by(() => {
    const edit = pathname.match(/^\/lenses\/(\d+)\/edit$/);
    if (edit) return { href: `/lenses/${edit[1]}`, label: 'Back to lens' };
    const from = page.url.searchParams.get('from');
    if (pathname === '/lenses/new' && from)
      return { href: `/lenses/${from}`, label: 'Back to lens' };
    if (pathname === '/lenses/new' || /^\/lenses\/\d+$/.test(pathname)) {
      return { href: `/lenses${collectionSearch}`, label: 'Back to collection' };
    }
    return undefined;
  });

  function inHorizontalScroller(target: Element) {
    for (let el: Element | null = target; el && el.tagName !== 'MAIN'; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 1) {
        const overflowX = getComputedStyle(el).overflowX;
        if (overflowX === 'auto' || overflowX === 'scroll') return true;
      }
    }
    return false;
  }

  function startsOnInteractiveElement(target: EventTarget | null) {
    return (
      target instanceof Element &&
      (Boolean(
        target.closest(
          'button, input, select, textarea, label, summary, [data-swipe-navigation-exempt]'
        )
      ) ||
        inHorizontalScroller(target))
    );
  }

  function startSwipe(event: TouchEvent) {
    const touch = event.touches[0];
    if (!touch || !primaryPages.includes(page.url.pathname)) return;
    if (startsOnInteractiveElement(event.target)) return;
    swipeStart = { x: touch.clientX, y: touch.clientY };
  }

  async function navigateBySwipe(destination: string, direction: 'forward' | 'back') {
    if (pageTransition !== 'idle') return;

    slideDirection = direction;
    pageTransition = 'leaving';
    await new Promise((resolve) => setTimeout(resolve, 140));
    await goto(destination);
    pageTransition = 'entering';
    await tick();
    setTimeout(() => {
      pageTransition = 'idle';
    }, 240);
  }

  function finishSwipe(event: TouchEvent) {
    const touch = event.changedTouches[0];
    if (!swipeStart || !touch) return;

    const deltaX = touch.clientX - swipeStart.x;
    const deltaY = touch.clientY - swipeStart.y;
    swipeStart = undefined;

    if (Math.abs(deltaX) < 72 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.25) return;

    const currentIndex = primaryPageIndex(page.url.pathname);
    const nextIndex = currentIndex + (deltaX < 0 ? 1 : -1);
    if (nextIndex < 0 || nextIndex >= primaryPages.length) return;

    void navigateBySwipe(primaryPages[nextIndex], deltaX < 0 ? 'forward' : 'back');
  }

  let searchInput = $state<HTMLInputElement>();
  let releaseBusy: (() => void) | undefined;

  // "/" jumps to the search field, as long as nothing else is being typed into.
  function shortcut(event: KeyboardEvent) {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select')) return;
    const field = searchInput?.offsetParent
      ? searchInput
      : document.querySelector<HTMLInputElement>('#quick-search');
    if (!field) return;
    event.preventDefault();
    field.focus();
  }
</script>

<svelte:window
  onkeydown={shortcut}
  onpageshow={() => releaseBusy?.()}
  onsubmit={(event) => {
    // Full-page posts; forms that keep their place mark themselves. A download never leaves.
    const { target, submitter } = event;
    if (event.defaultPrevented || !(target instanceof HTMLFormElement)) return;
    if (target.method !== 'post') return;
    // A tick later, or the button's own name and value would be left out of the request.
    setTimeout(() => (releaseBusy = markBusy(submitter)));
  }}
/>

<svelte:head>
  <title>Glassbook</title>
  <meta
    name="description"
    content="A private, self-hosted catalogue for your camera lens collection."
  />
</svelte:head>

{#if data.user}
  <div class="app-shell">
    <a class="skip-link" href="#content">Skip to content</a>
    <header class="topbar">
      <div class="topbar-left">
        {#if backLink}
          <a
            class="button ghost small theme-toggle topbar-back"
            href={backLink.href}
            aria-label={backLink.label}><NavIcon name="back" /></a
          >
        {/if}
        <a class="brand" href="/" aria-label="Glassbook home">
          <BrandLogo variant="lockup" class="brand-logo" />
          <BrandLogo variant="mark" class="brand-logo-compact" />
        </a>
      </div>
      <!-- Here in the source so that Tab runs logo, tabs, search. CSS places it. -->
      <nav class="main-nav" class:form-route={isFormRoute} aria-label="Main navigation">
        <a
          href="/"
          class:active={pathname === '/'}
          aria-current={pathname === '/' ? 'page' : undefined}
          ><NavIcon name="home" /><span>Home</span></a
        >
        <a
          href="/lenses"
          class:active={pathname.startsWith('/lenses')}
          aria-current={pathname.startsWith('/lenses') ? 'page' : undefined}
          ><NavIcon name="collection" /><span>Collection</span></a
        >
        <a
          href="/challenge"
          class:active={pathname.startsWith('/challenge')}
          aria-current={pathname.startsWith('/challenge') ? 'page' : undefined}
          ><NavIcon name="challenge" /><span>Challenge</span></a
        >
        <a
          class="nav-settings"
          href="/settings"
          class:active={pathname.startsWith('/settings')}
          aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
          ><NavIcon name="settings" /><span>Settings</span></a
        >
      </nav>
      <div class="topbar-navigation">
        {#if pathname !== '/lenses' && !isFormRoute}
          <form class="global-search" action="/lenses" method="GET" role="search">
            <NavIcon name="search" />
            <input
              bind:this={searchInput}
              name="q"
              type="search"
              aria-label="Search the archive"
              placeholder="Search the archive"
              autocomplete="off"
            />
            <kbd aria-hidden="true">/</kbd>
          </form>
        {/if}
        <a href="/lenses/new" class="button ghost small topbar-add-lens" data-online-only
          >Add lens</a
        >
        {#if pathname === '/lenses'}
          <a
            class="button ghost small theme-toggle topbar-add"
            href="/lenses/new"
            aria-label="Add lens"
            title="Add lens"
            data-online-only><NavIcon name="add" /></a
          >
        {/if}
        <a
          class="button ghost small theme-toggle topbar-settings"
          href="/settings"
          aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
          ><NavIcon name="settings" />Settings</a
        >
        <button
          class="ghost small theme-toggle"
          type="button"
          onclick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          <NavIcon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
    {#if connection.offline}
      <p class="offline-banner" role="status">
        Offline — showing the copy from {syncedLabel ?? 'this device'}. Changes are paused until the
        server is reachable.
      </p>
    {/if}
    <main
      id="content"
      tabindex="-1"
      class:form-main={isFormRoute}
      class:collection-main={page.url.pathname === '/' || page.url.pathname.startsWith('/lenses')}
      class:page-leaving={pageTransition === 'leaving'}
      class:page-entering={pageTransition === 'entering'}
      class:page-forward={slideDirection === 'forward'}
      class:page-back={slideDirection === 'back'}
      ontouchstart={startSwipe}
      ontouchend={finishSwipe}
      ontouchcancel={() => (swipeStart = undefined)}
    >
      {@render children()}
    </main>
    <Notice />
    <UndoBar />
  </div>
{:else}
  <main class="auth-main">{@render children()}</main>
{/if}

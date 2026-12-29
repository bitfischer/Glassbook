<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { onMount } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import FocalRange from '$lib/components/FocalRange.svelte';
  import {
    composeChallenge,
    challengeDimensions,
    type ChallengeDimension,
    type PhotographyChallenge
  } from '$lib/challenges';
  let { data } = $props();
  function initialChallenge() {
    return data.dailyChallenge as PhotographyChallenge;
  }
  let challenge = $state<PhotographyChallenge>(initialChallenge());
  let daily = $state(true);
  let spinning = $state(false);
  let turns = $state(0);
  let locked = new SvelteSet<ChallengeDimension>();
  let announcement = $state('');

  const article = $derived(/^[aeiou]/i.test(challenge.style.label) ? 'an' : 'a');
  // A free spin and its locks stay for this tab, so opening a matching lens does not lose them.
  const KEPT = 'glassbook-free-spin';
  onMount(() => {
    const kept = sessionStorage.getItem(KEPT);
    if (!kept) return;
    const { spun, locks } = JSON.parse(kept) as {
      spun?: PhotographyChallenge;
      locks: ChallengeDimension[];
    };
    for (const dimension of locks) locked.add(dimension);
    if (spun) {
      challenge = spun;
      daily = false;
    }
  });
  function keep() {
    sessionStorage.setItem(
      KEPT,
      JSON.stringify({ spun: daily ? undefined : challenge, locks: [...locked] })
    );
  }
  const labels: Record<ChallengeDimension, string> = {
    subject: 'Subject',
    technique: 'Technique',
    style: 'Style',
    focalLength: 'Focal length',
    lighting: 'Light',
    constraint: 'Constraint'
  };
  function toggleLock(dimension: ChallengeDimension) {
    if (locked.has(dimension)) locked.delete(dimension);
    else locked.add(dimension);
    keep();
  }
  function spin() {
    if (spinning) return;
    spinning = true;
    turns += 1;
    const fixed = Object.fromEntries(
      challengeDimensions.filter((key) => locked.has(key)).map((key) => [key, challenge[key]])
    );
    const seed = `${Date.now()}:${crypto.getRandomValues(new Uint32Array(1))[0]}`;
    const result = composeChallenge(seed, data.lenses, fixed);
    window.setTimeout(
      () => {
        challenge = result;
        daily = false;
        spinning = false;
        keep();
        announcement = `New challenge: photograph ${result.subject.label} in a ${result.style.label} style.`;
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1150
    );
  }
  // Nine blades of an iris, each a chord from the rim past the opening.
  const blades = Array.from({ length: 9 }, (_, i) => i * 40);
  function showDaily() {
    challenge = data.dailyChallenge;
    daily = true;
    announcement = 'Showing the challenge of the day.';
    keep();
  }
</script>

<svelte:head
  ><title>Photography Challenge · Glassbook</title><meta
    name="description"
    content="Spin for a creative photography idea tailored to your lens collection."
  /></svelte:head
>
<div class="challenge-page">
  <header class="challenge-header">
    <div>
      <h1>
        <span class="challenge-title-full">Photography challenge</span>
        <span class="challenge-title-compact">Challenge</span>
      </h1>
      <p>Let chance choose the subject. You bring the point of view.</p>
    </div>
    {#if !daily}<button class="ghost" type="button" onclick={showDaily}
        >Return to today’s challenge</button
      >{/if}
  </header>
  <div class="challenge-layout">
    <section class="wheel-panel" aria-labelledby="wheel-title">
      <h2 id="wheel-title">{daily ? 'Challenge of the day' : 'Free spin'}</h2>
      <div class="wheel-wrap" data-swipe-navigation-exempt>
        <div class="challenge-wheel" class:spinning style={`--turns:${turns}`}>
          <svg viewBox="-100 -100 200 200" aria-hidden="true">
            <circle class="dial-rim" r="96" />
            <circle class="dial-scale" r="88" pathLength="360" />
            {#each blades as angle}
              <path
                class="dial-blade"
                transform={`rotate(${angle})`}
                d="M0 -78 A78 78 0 0 1 67.5 -39 L26 15 Z"
              />
            {/each}
          </svg>
        </div>
        <p class="dial-reading" aria-hidden="true">{challenge.focalLength.label}</p>
      </div>
      <button
        class="button spin-button quiet-on-phone"
        type="button"
        onclick={spin}
        disabled={spinning}>{spinning ? 'Spinning…' : 'Spin a new challenge'}</button
      >
      <p class="wheel-note">
        Lock a part to keep it through the next spin. Free spins never replace today’s challenge.
      </p>
    </section>
    <section class="challenge-result" aria-labelledby="result-title" aria-busy={spinning}>
      <h2 id="result-title">Photograph {challenge.subject.label.toLowerCase()}.</h2>
      <p class="challenge-intro">
        Use <strong>{challenge.technique.label.toLowerCase()}</strong> with
        {article}
        <strong>{challenge.style.label.toLowerCase()}</strong>
        feeling. Work at <strong>{challenge.focalLength.label}</strong> in
        <strong>{challenge.lighting.label.toLowerCase()}</strong>.
      </p>
      <p class="challenge-rule">
        <strong>{challenge.constraint.label}.</strong>
        {challenge.constraint.hint}
      </p>

      <dl class="challenge-ingredients">
        {#each challengeDimensions as dimension}
          <div class:locked={locked.has(dimension)}>
            <dt>{labels[dimension]}</dt>
            <dd>{challenge[dimension].label}</dd>
            <dd>
              <button
                class="ghost small lock-button"
                type="button"
                onclick={() => toggleLock(dimension)}
                >{locked.has(dimension) ? 'Locked' : 'Lock'}<span class="sr-only">
                  {labels[dimension]}</span
                ></button
              >
            </dd>
          </div>
        {/each}
      </dl>
    </section>
  </div>

  <section class="lens-section lens-match" aria-labelledby="match-title">
    <h2 id="match-title">Glass to reach for</h2>
    {#if challenge.matchingLenses.length}
      <ul class="lens-match-list">
        {#each challenge.matchingLenses as lens (lens.id)}
          <li>
            <a href={'/lenses/' + lens.id}
              >{lens.name}{#if lens.crop && lens.crop !== 1}<small
                  >APS-C, frames like {Math.round(lens.focalMinMm * lens.crop)}{lens.focalMaxMm !==
                  lens.focalMinMm
                    ? `–${Math.round(lens.focalMaxMm * lens.crop)}`
                    : ''} mm</small
                >{/if}</a
            >
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted">
        No owned lens covers {challenge.focalLength.label}; treat it as an invitation to improvise.
      </p>
    {/if}
    {#if data.lenses.length}
      <FocalRange
        lenses={data.lenses}
        highlight={challenge.matchingLenses.map((lens) => lens.id)}
        target={challenge.focalLength.mm}
      />
    {/if}
  </section>
  <p class="sr-only" aria-live="polite">{announcement}</p>
</div>

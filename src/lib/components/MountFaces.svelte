<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  import { NO_MOUNT, type Tally } from '$lib/insights';
  import { mountFace } from '$lib/mounts';

  let { mounts, href }: { mounts: Tally[]; href: (mount: string) => string } = $props();
  const uid = $props.id();

  // The drawings are in millimetres and share one scale, so a wide mount looks wide.
  const faces = $derived(
    [
      ...mounts.filter(({ label }) => label !== NO_MOUNT),
      ...mounts.filter(({ label }) => label === NO_MOUNT)
    ].map(({ label, count }) => {
      const face = mountFace(label);
      const throat = (face?.throat ?? 46) / 2;
      const kind = face?.kind ?? 'bayonet';
      const rim = throat + (kind === 'screw' ? 7 : 8.5);
      const screwRing = throat + (kind === 'screw' ? 4 : 5.2);
      return {
        label,
        count,
        face,
        throat,
        kind,
        rim,
        outer: kind === 'breech lock' ? rim + 3 : rim,
        lugs: face?.lugs ?? 3,
        // One screw a lens, smaller once the ring gets crowded.
        screws: Array.from({ length: count }, (_, index) => (index * 360) / count),
        screwRing,
        screwSize: Math.min(1.7, (Math.PI * screwRing * 0.7) / count),
        contacts: Array.from(
          { length: face?.contacts ?? 0 },
          (_, index) => 180 + (index - ((face?.contacts ?? 0) - 1) / 2) * 7
        )
      };
    })
  );
  const reach = $derived(Math.max(...faces.map((face) => face.outer)) + 1);
</script>

<ul class="mount-faces">
  {#each faces as mount, index (mount.label)}
    {@const unknown = mount.label === NO_MOUNT}
    <li>
      <svelte:element
        this={unknown ? 'span' : 'a'}
        class="mount-face"
        href={unknown ? undefined : href(mount.label)}
        aria-label={unknown
          ? undefined
          : `${mount.label}, ${mount.count} ${mount.count === 1 ? 'lens' : 'lenses'}`}
      >
        <svg viewBox={`${-reach} ${-reach} ${reach * 2} ${reach * 2}`} aria-hidden="true">
          {#if unknown}
            <circle class="mount-blank" r={mount.rim} />
          {:else}
            <defs>
              <linearGradient id={`${uid}-metal-${index}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#f3f1ec" />
                <stop offset="0.35" stop-color="#b9b8b3" />
                <stop offset="0.55" stop-color="#e4e2dc" />
                <stop offset="1" stop-color="#8d8d8a" />
              </linearGradient>
              <radialGradient id={`${uid}-glass-${index}`} cx="0.35" cy="0.28" r="0.85">
                <stop offset="0" stop-color="#3d5a78" />
                <stop offset="0.45" stop-color="#1b2836" />
                <stop offset="1" stop-color="#0c0f14" />
              </radialGradient>
            </defs>
            {#if mount.kind === 'breech lock'}
              <circle class="mount-grip" r={mount.rim + 1.5} />
              <circle
                class="mount-knurl"
                r={mount.rim + 1.5}
                pathLength="180"
                stroke-dasharray="1 1"
              />
            {/if}
            <circle class="mount-rim" r={mount.rim} fill={`url(#${uid}-metal-${index})`} />
            <g class="mount-turn">
              {#each mount.screws as angle}
                <g transform={`rotate(${angle}) translate(0 ${-mount.screwRing})`}>
                  <circle class="mount-screw" r={mount.screwSize} />
                  <path
                    class="mount-slot"
                    d={`M${-mount.screwSize * 0.6} 0H${mount.screwSize * 0.6}`}
                    transform={`rotate(${angle * 1.7 + 35})`}
                  />
                </g>
              {/each}
              {#if mount.lugs}
                <circle
                  class="mount-lugs"
                  r={mount.throat + 0.4}
                  pathLength="360"
                  stroke-dasharray={`${190 / mount.lugs} ${170 / mount.lugs}`}
                  transform={`rotate(${-90 - 95 / mount.lugs})`}
                />
              {/if}
            </g>
            <circle class="mount-tube" r={mount.throat - 0.8} />
            {#if mount.kind === 'screw'}
              {#each [0.2, 1.2, 2.2] as step}
                <circle class="mount-thread" r={mount.throat - 0.8 - step} />
              {/each}
            {/if}
            <circle r={mount.throat - 5} fill={`url(#${uid}-glass-${index})`} />
            {#each mount.contacts as angle}
              <circle
                class="mount-contact"
                r="0.85"
                transform={`rotate(${angle}) translate(0 ${-mount.throat + 2.9})`}
              />
            {/each}
            <text class="mount-count" dy="0.35em">{mount.count}</text>
          {/if}
        </svg>
        <span class="mount-name">{mount.label}</span>
        {#if unknown}
          <span class="mount-size">{mount.count} {mount.count === 1 ? 'lens' : 'lenses'}</span>
        {:else if mount.face}
          <span class="mount-size">{mount.face.throat} mm {mount.face.kind}</span>
        {/if}
      </svelte:element>
    </li>
  {/each}
</ul>

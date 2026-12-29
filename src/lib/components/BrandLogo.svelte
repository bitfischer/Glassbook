<!--
  Glassbook
  Copyright 2026 bitfischer.de

  @author  bitfischer.de
  @version 1.0.0
  @license MIT
-->

<script lang="ts">
  // Glassbook identity. The mark is a six-blade iris whose blades overlap, each shaded where it
  // slides under the next; the wordmark is set in the same display serif as the headings.
  // Everything is drawn with currentColor and the --accent token, so the logo adapts to the
  // light and dark themes. The geometry matches static/brand/glassbook-mark.svg.
  let {
    variant = 'lockup',
    class: className = ''
  }: {
    variant?: 'lockup' | 'mark';
    class?: string;
  } = $props();
  // Several logos can share a page, so each needs a gradient id of its own.
  const uid = $props.id();
  const shade = `gb-shade-${uid}`;
  const blades = [0, 60, 120, 180, 240, 300];
</script>

<span class={`gb-logo gb-logo-${variant} ${className}`}>
  <svg
    class="gb-mark"
    viewBox="64 64 384 384"
    role={variant === 'mark' ? 'img' : undefined}
    aria-label={variant === 'mark' ? 'Glassbook' : undefined}
    aria-hidden={variant === 'lockup' ? 'true' : undefined}
  >
    <defs>
      <linearGradient id={shade} x1="256" y1="168" x2="308" y2="258" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="currentColor" stop-opacity="0.45" />
        <stop offset="0.35" stop-color="currentColor" stop-opacity="0.78" />
        <stop offset="1" stop-color="currentColor" />
      </linearGradient>
    </defs>
    <!-- aperture blades: one blade, turned around the centre -->
    {#each blades as angle (angle)}
      <path
        d="M259.6 168 L366.652 106.194 C417.69 143.953 447.587 206.62 441.434 272.982 Z"
        fill="url(#{shade})"
        transform="rotate({angle} 256 256)"
      />
    {/each}
    <!-- iris opening -->
    <path
      class="gb-iris"
      d="M259 183.732 L317.086 217.268 C318.942 218.34 320.086 220.321 320.086 222.464 L320.086 289.536 C320.086 291.679 318.942 293.66 317.086 294.732 L259 328.268 C257.144 329.34 254.856 329.34 253 328.268 L194.914 294.732 C193.058 293.66 191.914 291.679 191.914 289.536 L191.914 222.464 C191.914 220.321 193.058 218.34 194.914 217.268 L253 183.732 C254.856 182.66 257.144 182.66 259 183.732 Z"
    />
  </svg>
  {#if variant === 'lockup'}
    <span class="gb-word">Glassbook</span>
  {/if}
</span>

---
name: Glassbook
description: A private, self-hosted notebook for a camera lens collection: paper, ink and one orange aperture accent.
colors:
  paper: "#f6f3eb"
  paper-deep: "#ece9e0"
  surface: "#fffdf8"
  ink: "#17263a"
  ink-soft: "#425064"
  muted: "#596159"
  accent: "#dc5839"
  accent-fill: "#c24427"
  accent-hover: "#a63a20"
  accent-ink: "#b13d22"
  teal: "#1b6974"
  line: "#d8d3c8"
  line-strong: "#aaa69d"
  danger: "#a93b35"
  field-bg: "#fffefa"
  field-border: "#878378"
  stage-bg: "#e9e6dc"
  stage: "#121418"
  button-glow: "rgb(186 67 41 / 18%)"
  stage-blade: "#23262d"
  lightbox-scrim: "rgb(6 7 10 / 93%)"
  shadow-on-dark: "rgb(0 0 0 / 55%)"
  shadow-bar: "rgb(0 0 0 / 22%)"
  night-paper: "#17191e"
  night-paper-deep: "#0f1013"
  night-surface: "#1c1f24"
  night-ink: "#ece7db"
  night-accent: "#e86b4d"
  night-teal: "#4bb0bd"
typography:
  display:
    fontFamily: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif"
    fontSize: "clamp(2.45rem, 5vw, 4.65rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif"
    fontSize: "1.35rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  body:
    fontFamily: "'Avenir Next', Avenir, 'Segoe UI', 'Century Gothic', system-ui, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "'Avenir Next', Avenir, 'Segoe UI', 'Century Gothic', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 800
    letterSpacing: "0.18em"
  mono:
    fontFamily: "'SFMono-Regular', 'Cascadia Mono', 'JetBrains Mono', 'Roboto Mono', ui-monospace, 'Courier New', monospace"
    fontSize: "0.75rem"
    fontWeight: 400
  step-0-8:
    fontSize: "0.8rem"
  step-0-85:
    fontSize: "0.85rem"
  step-0-875:
    fontSize: "0.875rem"
  step-0-95:
    fontSize: "0.95rem"
  step-1:
    fontSize: "1rem"
  step-1-05:
    fontSize: "1.05rem"
  step-1-1:
    fontSize: "1.1rem"
  step-1-15:
    fontSize: "1.15rem"
  step-1-2:
    fontSize: "1.2rem"
  step-1-25:
    fontSize: "1.25rem"
  step-1-3:
    fontSize: "1.3rem"
  step-1-4:
    fontSize: "1.4rem"
  step-1-5:
    fontSize: "1.5rem"
  step-1-6:
    fontSize: "1.6rem"
  step-1-8:
    fontSize: "1.8rem"
  step-1-85:
    fontSize: "1.85rem"
  step-1-9:
    fontSize: "1.9rem"
  step-2:
    fontSize: "2rem"
  step-2-1:
    fontSize: "2.1rem"
  step-2-2:
    fontSize: "2.2rem"
  step-2-35:
    fontSize: "2.35rem"
  step-4-4:
    fontSize: "4.4rem"
  step-2-5:
    fontSize: "2.5rem"
  step-2-6:
    fontSize: "2.6rem"
  step-2-8:
    fontSize: "2.8rem"
  step-3:
    fontSize: "3rem"
  step-3-1:
    fontSize: "3.1rem"
  step-3-8:
    fontSize: "3.8rem"
rounded:
  xs: "2px"
  sm: "3px"
  md: "4px"
  hairline: "1px"
  bar: "5px"
  panel: "6px"
  tab: "7px"
  tab-phone: "9px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.accent-fill}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0.68rem 1.05rem"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "#ffffff"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sm}"
    padding: "0.68rem 1.05rem"
    height: "46px"
  button-ghost-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.sm}"
  input:
    backgroundColor: "{colors.field-bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: "0.65rem 0.75rem"
    height: "46px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  badge:
    backgroundColor: "rgb(27 105 116 / 8%)"
    textColor: "{colors.teal}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "0.28rem 0.52rem"
---

# Design System: Glassbook

## Overview

**Creative North Star: "The Lens Notebook"**

Glassbook looks like a well-kept field notebook for glass. Warm paper stock (`paper`, `surface`) carries navy ink, and a single orange accent stands in for the iris of an aperture. Headings are set in an old-style serif, working text in a humanist sans, and the measurable facts of a lens (focal length, aperture, serial) in monospace, so a page reads as handwritten prose around precise entries.

The system is dense enough to scan a collection and calm enough to be opened for pleasure. It is crisp and tactile: small corners, hairline borders, and soft ambient shadows that respond to touch. Dark mode is the same notebook by lamplight, not a different product: ink and paper swap, the accent warms slightly, and the teal lifts.

It is not a generic SaaS dashboard (no cold blue-gray admin chrome, KPI-tile styling or stock gradients) and not a marketplace (no storefront, price-tag or cart aesthetics). It is a private notebook for one person's collection.

**Key Characteristics:**

- Warm paper neutrals with navy ink; one orange accent; teal as a quiet secondary for focus, tags and locked states.
- Serif display, sans body, mono metadata: three voices with fixed jobs.
- 2-4px corners and hairline borders; shapes are drafted, not bubbly.
- Ambient shadows that lift on hover; the top bar is a blurred glass strip.
- Flat paper background, with no ruling or glows.
- Photos sit on a dark stage in both themes, because glass is read against black.
- Engraved barrel scales (aperture scale, angle of view) are the signature graphics.
- Light and dark themes both first-class, with a manual toggle and system default.

## Colors

A restrained, warm palette: paper and ink do the work, orange is the signature, teal is the supporting note. Values below are the light theme; the dark theme remaps the same roles.

### Primary

- **Aperture Orange** (#dc5839; dark #e86b4d): the only accent, used for the iris in the logo, glows and the wheel. Wherever it carries text it comes in two deeper forms: **Aperture Fill** (#c24427) behind white text on buttons, the active nav pill and the filter count, and **Aperture Ink** (#b13d22) for orange text. Both clear AA. Hover deepens the fill to **Burnt Aperture** (#a63a20). In dark mode the fill is the bright orange with ink-dark text.

### Secondary

- **Optic Teal** (#1b6974; dark #4bb0bd): eyebrow labels, input focus border and ring, spec badges, and the soft glow behind the sign-in card. It signals state and metadata, never primary action.

### Neutral

- **Paper** (#f6f3eb) and **Paper Deep** (#ece9e0): page and canvas, both flat.
- **Surface** (#fffdf8): cards, panels and the glass top bar (88% opaque).
- **Navy Ink** (#17263a): primary text. **Soft Ink** (#425064) for labels and secondary text. **Muted Sage** (#596159) for metadata.
- **Pencil Line** (#d8d3c8) for hairlines, **Graphite Line** (#aaa69d) for stronger dividers and ghost borders.
- **Stage Gray** (#e9e6dc): the photo stage behind a lens image.
- **Field** (#fffefa) with **Field Border** (#878378): inputs.
- **Brick Red** (#a93b35; dark #e0736c): destructive actions and errors only.
- Dark theme neutrals: night paper (#17191e), deep (#0f1013), surface (#1c1f24), ink (#ece7db).

### Named Rules

**The One Aperture Rule.** Orange is the only accent and marks the one thing to act on or notice on a screen: one filled orange button per screen, ghost for the rest. The active nav pill is ink, not orange, so "where you are" never competes with "what to do". Teal never competes with it.

**The Paper and Ink Rule.** Never pure black or pure white as surfaces or text; neutrals stay warm and tinted toward the paper, with ink tinted toward navy.

## Typography

**Display Font:** Iowan Old Style (with Palatino Linotype, Palatino, Georgia, serif)
**Body Font:** Avenir Next (with Avenir, Segoe UI, Century Gothic, system-ui, sans-serif)
**Label/Mono Font:** SFMono-Regular (with Cascadia Mono, JetBrains Mono, Roboto Mono, ui-monospace, monospace)

**Character:** A bookish serif for names and headings over a clean humanist sans, with monospace entries for specs. All fonts are system fonts; nothing is loaded from the network, per the product's no-external-dependencies commitment.

### Hierarchy

- **Display** (600, clamp(2.45rem, 5vw, 4.65rem), 1.08, -0.03em): page titles and the hero lens name.
- **Headline** (600, ~1.35rem, 1.08, -0.025em): section headings, panel titles and the challenge rule.
- **Body** (400, 0.9rem, 1.65): working text and form values. Keep prose to 65-75ch.
- **Label** (800, 0.75-0.78rem, 0.035-0.18em, uppercase for eyebrows and badges): eyebrows, form labels, badges.
- **Mono** (400, 0.75-0.8rem): lens metadata such as focal length, aperture and mount, spaced apart.

The roles above are not a closed ramp. Supporting text steps through 0.75, 0.8, 0.85 and 0.875rem, and nothing is smaller than 0.75rem. Section and card titles run from 0.95 to 1.6rem. Page and lens titles each have their own `clamp()`. Reuse an existing size before adding one.

### Named Rules

**The Three Voices Rule.** Serif names things, sans explains things, mono measures things. Do not swap roles.

## Layout

A content column of about 1240px, centered, with at least 1.25rem side padding. The sticky top bar holds the brand, a flexible search/context area and navigation. The collection is a card grid that fits as many 15rem columns as the width allows (grid or list view) with a collapsible filter panel above it. Responsive steps happen at 1080px (the home feature and the lens page stack to one column, the tabs move left beside the brand), 760px (compact top bar, tabs in the bottom bar, tighter padding) and 520/400px (single column, compact controls; the lens grid stays two columns on phones). The width breakpoints are written in em (760px is `47.5em`), so a larger default text size moves a wide window onto the narrower layouts, and rows wrap rather than clip. Interactive targets are at least 44-46px tall on primary controls. Spacing is rem-based and comfortable rather than tight, around 0.45-1.2rem between related items and larger rhythm between sections.

## Elevation & Depth

A hybrid: surfaces sit on the page by hairline border first, and shadows are soft, ambient and navy-tinted. Depth responds to interaction.

### Shadow Vocabulary

- **Resting card** (`box-shadow: 0 18px 45px rgb(23 38 58 / 7%)`): cards and panels at rest.
- **Lifted card** (`box-shadow: 0 22px 46px rgb(23 38 58 / 13%)`): lens cards and rows on hover, with a 4px rise.
- **Button glow** (`box-shadow: 0 7px 16px rgb(186 67 41 / 12%)`, hover `0 9px 20px … / 18%`): primary buttons only.
- **Top bar** (`box-shadow: 0 12px 32px rgb(23 38 58 / 7%)` with `backdrop-filter: blur(18px) saturate(130%)`): the glass nav strip.
- **Focus ring** (`0 0 0 3px` of teal at 12% around a focused field, plus a 2px teal outline for keyboard focus; a 3px Aperture Ink outline on other controls).

Drop shadows are navy in both themes. Hairlines, hover tints, badge tints and focus rings are not shadows: mix them from the theme tokens (`color-mix(in srgb, var(--ink) 16%, transparent)`) so that they follow dark mode.

### Named Rules

**The Lift On Touch Rule.** Raised elements rest quietly and rise only when hovered or focused. Never stack shadow and a heavier border at rest.

## Shapes

Drafted, not bubbly. Inputs and badges use 2px corners, buttons 3px, cards and panels 4px. The exceptions are the navigation tabs (7px, and 9px in the phone bar), the larger stage panels (6px) and chart bars (4-5px). Pills (999px) are reserved for small counters such as the filter count. Photos sit in 4:3 stages with a hairline bottom edge. The logo is an iris aperture: six overlapping, shaded blades around an orange hexagonal opening.

## Components

### Buttons

- **Shape:** gently squared (3px radius), 46px tall (44px small).
- **Primary:** Aperture Orange fill, warm white text, 800 weight, subtle orange glow.
- **Hover / Focus:** deepens to Burnt Aperture and rises 1px; keyboard focus shows a 3px Aperture Ink outline offset by 3px.
- **Ghost:** transparent with a Graphite Line border and Soft Ink text; on hover it fills with Navy Ink.
- **Danger:** transparent with a muted red border; fills Brick Red on hover.

### Cards / Containers

- **Corner Style:** 4px.
- **Background:** Surface, with a Pencil Line border.
- **Shadow Strategy:** resting then lifted, per Elevation.
- **Lens card:** a 4:3 photo on the dark stage, then name, meta line in mono and badges; it lifts on hover.

### Inputs / Fields

- **Style:** 2px radius, Field background, Field Border hairline, 46px height; label above in 800-weight Soft Ink.
- **Focus:** border shifts to Optic Teal with a soft teal ring.
- **Error:** Brick Red text under the field. A form-level error is a banner: Brick Red text on an 8% red tint with a 35% red hairline, 2px radius.

### Badges and Chips

- **Style:** uppercase 800-weight label on a teal 8% tint with a teal 25% hairline, 2px radius. The filter count is an orange pill.

### Navigation

- **Desktop and tablet (761px and up):** one sticky glass strip at the top: brand on the left, the four text tabs (Home, Collection, Challenge, Settings) in the middle, `Add lens` and the theme toggle on the right. There is no bottom bar. Collection counts live on the collection page, not in the strip.
- **Phone (760px and below):** the bottom bar is Home, Collection, Challenge, all on one line and in one plain style, each with a 22px line icon above a 12px label. Adding a lens is a plus icon in the top bar of the collection page, left of Settings. `Open lens`, `Edit lens` and `Spin` are ghost buttons on phones. Settings becomes a sliders icon in the top bar beside the theme toggle. The active tab is an ink pill with inverted text.
- **Nested pages:** a back chevron appears in the top bar on lens detail, new and edit. On new and edit the bar gives way to a sticky Save and Cancel bar.
- **Standalone PWA:** `viewport-fit=cover`, safe-area insets on the top bar and bottom bar, a paper-toned `theme-color` that follows the theme, and a short press state on tabs (off for reduced motion).
- **Swipe between pages** works only from the four main pages and never from photo galleries, the wheel, the home photo or any horizontally scrolling area.

### Photo-less lenses and the add form

A lens without a photo gets a typeset plate on tinted paper: focal length in the display serif, the aperture in mono, and a small "No photo yet" note. The collection can be filtered to lenses with or without photos. On new lenses the add form shows Identity and Optics only; Physical details and Ownership and purchase fold away and stay open when editing.

### Brand mark

The layered iris mark with a serif wordmark. In the app it is drawn in the ink color without a tile; the app icon sets it in cream on a navy tile. The favicon (`static/favicon.svg`) is a simplified cut with wider gaps between the blades, so they stay visible at 16px. On hover of the brand link the orange iris closes slightly and rotates 20°.

### Challenge Wheel (signature)

A nine-blade iris dial on the dark stage turns on each spin and reads out the focal length. The brief sits beside it, with the parts as ruled rows that can be locked (ink fill). Matching lenses follow, with today's focal length marked on the focal range chart.

### Lens of the day (home)

A two-column feature card: a bounded 4:3 photo stage (max 68vh) with dots over the image (revealed on hover or keyboard focus; left out on touch screens), no arrows or pause button, beside the maker, name, specs, the latest memory or note in the serif, and the one filled `Open lens` button. It stacks at 1080px and below.

When a memory or purchase is a whole number of years old to the day, a band under the card says so ("Three years ago today"). One event at most: a memory before a purchase, the oldest first. If the card already shows that memory, its date line says it instead. Other days show nothing.

### Close to today's lens (home)

Below the card, a dark shelf of up to seven owned lenses closest to the lens of the day: for a prime those of the same classic focal length ("Also around 85 mm"), for a zoom those that share a good part of its range. Nearest first, and hidden when the lens stands alone. It is the shelf of the collection overview, which keeps the full range chart; home shows no chart.

### Aperture ring (lens page)

The aperture scale on the plate is a ring to turn: an ink marker clicks through third stops between the lens's own two ends. A nine-blade iris opens and closes to scale beside it, with the distance to focus at for the deepest sharpness. It rests wide open, moves in 180ms (at once with reduced motion), and works with arrow keys. A lens with only one aperture recorded keeps the plain scale.

### Zoom ring (lens page)

Zooms get a second ring of the same make above the angle of view, engraved with the lens's own two ends and the classic focal lengths that fit between. Turning it narrows the solid wedge inside the faint widest one, and the angle, the framing on full frame and the focusing distance follow. It rests at the wide end. Its bar is quiet ink, because the wedge carries the orange. Primes have no ring.

## Archive surfaces

- **Stage** (`--stage` #121418, `--stage-ink`, `--stage-soft`, `--stage-line`): home feature, grid covers, thumbnails. The same in light and dark.
- **Focal range:** column chart of lens counts by classic focal length (≤17 to 200+). Primes solid, zooms a lighter step of the same ink, counted in each range they cover. The column in question is orange. Choosing a column lists its lenses below. Up to 375px wide the columns run to the screen edges. Used on the overview, lens and challenge pages. On the overview each prime is a block of its own and the chosen column is the orange one; its primes stand on a dark shelf right under the chart, with photo, focal length and aperture, the fastest first among equals. On phones the shelf is a strip to push sideways.
- **Makers (overview):** the front of one lens per maker in a round dark frame, inside a ring with a notch for every lens of the biggest maker; each fills in its own. Serif name, mono count. Under the pointer the ring clicks on by one notch and turns orange.
- **Released (overview):** a skyline of single years, one block per lens, tapped by the decade. Empty decades stay, so time keeps its scale.
- **Mounts (overview):** the back of a lens per mount, drawn in millimetres to one shared scale: throat, lugs, screw thread or knurled breech ring, gold contacts. Every screw in the metal rim is one lens, the total stands in the glass. Dimensions live in `src/lib/mounts.ts`; an unknown mount gets a plain bayonet and no measurement. Under the pointer it twists out of its lock and the screws turn orange.
- Makers, decades and mounts on the overview link to the collection filtered by them. Money is not shown there; totals fold away in Settings under the insurance report.
- **Aperture ring, zoom ring, aperture scale and angle of view:** on the lens page plate only.
- **Ledger:** the list view is a table with mono values; on phones each row becomes a labelled block.
- **Global search:** in the top bar from 1200px; the collection page has its own field. `/` focuses it.
- No tracked uppercase kicker above a page heading; makers are shown in sentence case (`.maker`).

## Do's and Don'ts

### Do:

- **Do** use Aperture Orange for the single primary action or notice on a screen.
- **Do** set lens names and headings in the serif, labels in the sans and measurements in mono.
- **Do** keep corners to 2-4px and borders to hairlines; use shadow for response, not decoration.
- **Do** keep both light and dark themes equally finished, remapping roles rather than inverting.
- **Do** use only system fonts and local assets, keeping the product self-contained.
- **Do** keep primary controls at least 44px tall and honor `prefers-reduced-motion`.

### Don't:

- **Don't** make it a generic SaaS dashboard: no cold blue-gray admin chrome, KPI tiles or stock gradients.
- **Don't** make it a marketplace: no storefront, price-tag or cart aesthetics.
- **Don't** use pure black or pure white as a background or text color.
- **Don't** add a second accent color that competes with the orange.
- **Don't** add thick colored side or top stripes to cards for emphasis.
- **Don't** put orange text below AA contrast: use Aperture Ink, not Aperture Orange, for small orange type.
- **Don't** load web fonts, CDNs or other external assets.

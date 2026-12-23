# Mordor art direction

Mordor is the pilot for giving each region its own character. The aim is a map
that still reads as one hand-coloured engraving, with a clear order of light and
dark: at first glance Mordor should be the darkest open land on the sheet,
enclosed by the darkest mountains, instead of a grey oval behind cream peaks.

## What stays fixed

- No place, coast, river, road or label anchor moves. Every peak and hill keeps
  its position, scale and visibility bucket; a test pins them. The main ridge also
  shows in the phone overview.
- What stands on the dark ground has to stay readable: the road is pale, the Black
  Gate has a lit edge, and Gorgoroth and Udûn are lettered in a darker ink.
- Original flat SVG drawings only: no raster art, gradients, filters or nested
  groups inside glyph symbols, because `src/tiles.js` stamps them on canvas.
- Light comes from the left, as everywhere else on the map.
- No build step and no dependencies. Lettering stays legible at every zoom.

## Decisions

- **Mountains.** The Ephel Dúath and Ered Lithui use four symbols of their own:
  steep, leaning, splintered fangs in basalt tones, without snow. Their shadow
  falls to the right and lets neighbours merge into a wall. Foothills stay quieter
  than the main ridge: paler on parchment, darker on the ash.
- **Regional colour travels by custom property.** Selectors do not reach into
  `<use>` content, so `.rg-mordor` on each `<use>` overrides `--peak`,
  `--peak-shade` and `--hill`. Other regions can follow the same pattern.
- **Ground.** Overlapping soft pools of ash meet under the mountain fence and thin
  out through the open east, instead of one ellipse that ignores the terrain.
  Cracks, craters, slag and rubble gather around Orodruin and fade towards Nurn,
  which is farmed land and stays calmer and browner.
- **Orodruin** is lit like every other mountain and is the only hot colour.
- **The Sea of Núrnen** gets a bitter grey-green of its own, so it no longer
  looks like open, friendly water.

## Alternatives considered

- *Recolour the shared peaks only.* Cheapest, but the ring would keep the same
  snow-capped alpine outlines as the White Mountains.
- *One painted raster layer for all land colour.* The strongest option for the
  whole sheet, but a new asset and a renderer change. Better decided once the
  pilot shows whether the direction is right.
- *Own symbols, regional variables and shaped washes* (chosen). Uses only what
  the renderer already supports and can be repeated region by region.

## Regenerating

`node scripts/refine-mordor.mjs --write` applies the profile; without `--write`
it checks that `index.html` is up to date. It is deterministic, changes symbol
references, classes and inline opacity only, and draws the ground details from a fixed seed.
It cannot restore the peaks of other ranges: to shrink the region, first restore the
relief in `index.html` from git. After any change run `scripts/refine-regions.mjs --write`
as well, Mordor first and the other regions second.

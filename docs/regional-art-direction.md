# Regional art direction

Mordor was the pilot ([its notes](mordor-art-direction.md)); this profile carries the
same idea to the rest of the sheet. Every range and hill country has its own
drawing or colour, so that a reader can tell where they are without reading a
name, while the map still looks like one hand-coloured engraving.

## What stays fixed

- No place, coast, river, road or label anchor moves. All 2,292 peaks and hills
  keep their position, scale and visibility bucket; `scripts/mordor.test.mjs` pins
  them with a digest.
- Light comes from the left. Symbols are flat paths, because `src/tiles.js` stamps
  them on canvas; colour reaches them only through inherited custom properties.
- Large parts of Eriador, Enedwaith and Rhovanion stay plain parchment. The map
  needs quiet paper as much as it needs detail.

## Order of light and dark

Mordor is the darkest open land. The Misty Mountains are the strongest range of
the west, Angmar and the Grey Mountains are grim, the Blue Mountains are old and
soft, and the White Mountains are the brightest. Hills stay quieter than any
mountain. Within a range, peaks below scale .5 carry `rg-low`: a paler contour and
weaker shade let the main ridge lead instead of dissolving into noise.

## Regions

| Region | Class | Drawing |
| --- | --- | --- |
| Misty Mountains, Angmar | `rg-misty`, `rg-angmar` | `mm0`–`mm3` |
| White Mountains | `rg-white` | `wm0`–`wm3` |
| Grey Mountains, Iron Hills, Emyn Duir | `rg-grey`, `rg-iron`, `rg-duir` | `gm0`–`gm3` |
| Blue Mountains | `rg-blue` | `bm0`–`bm3` |
| Emyn Muil | `rg-muil` | `em0`–`em4` |
| Shire, downs, Ettenmoors, Dunland, Gondor's hills, Brown Lands, eastern steppe | `rg-shire`, `rg-downs`, `rg-moor`, `rg-dun`, `rg-green`, `rg-brown`, `rg-steppe` | shared hills, own colour |

Gundabad, Caradhras, Celebdil, Fanuidhol, Methedras, Thrihyrne, Irensaga,
Starkhorn and Mindolluin each have a drawing of their own at the anchor the map
already had. Their shapes are editorial: the books name the peaks and sometimes a
trait, not an outline.

## Ground

- **Land colour** is laid in overlapping soft pools that follow rivers, coasts and
  ranges (`<g class="tones">`), written by hand in `index.html`.
- **Range shade** (`<g class="feet">`) is computed from the main peaks, so it
  follows the terrain. It replaces the flat outlines that used to end in a hard
  edge, for example east of the Grey Mountains.
- **Details** (`<g class="wilds">`) are scattered from fixed seeds and keep clear of
  water, roads, woods, places, relief and horizontal lettering.

The colours and details are illustration, not claims about geology or climate.

## Regenerating

`node scripts/refine-regions.mjs --write` applies the profile; without `--write` it
checks that `index.html` is up to date. To move a boundary, change `RANGES` or
`HILLS`; to change the scatter, change `GROUND`. Mordor and the woods have their own
scripts and are left untouched.

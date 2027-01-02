# Regional art direction

Mordor was the pilot ([its notes](mordor-art-direction.md)); this profile carries the
same idea to the rest of the sheet. Every range and hill country has its own
drawing or colour, so that a reader can tell where they are without reading a
name, while the map still looks like one hand-coloured engraving.

## What stays fixed

- No place, coast, river or road moves. All 2,292 peaks and hills
  keep their position, scale, visibility bucket and zoom class;
  `scripts/mordor.test.mjs` pins them with a digest. Lettering may move, see below.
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

## Lettering

- The nine great names (Eriador, Rhovanion, Gondor, Rohan, Mordor, Harad, Rhûn,
  Forodwaith, Lindon) show from the widest view to zoom 1.25. There the districts of
  the same lands take over, so the two levels never compete.
- A name follows its land: one calm curve, spaced so that the word fills the country.
  Ranges are named along their foot, not across the peaks. Letters stay off the water
  unless they name it.
- One place per name, so nothing jumps while zooming. Mordor is the exception: below
  zoom .345 it stands above the Sea of Núrnen, clear of Pelargir's label on a phone.
- `lodPass` hides a whole name as soon as one letter meets a landmark or a major city.
  Check a moved name on a phone, a laptop and a large screen.
- Woods get their own ink: pale letters (`ml-pale`) on Mirkwood, Eryn Vorn and the Old
  Forest, dark ones with a full halo (`ml-wood`, `ml-gold`) on the others.
- After moving a name run `node scripts/refine-regions.mjs --write`: grass and stones
  give way to the letters.

## Regions

| Region | Class | Drawing |
| --- | --- | --- |
| Misty Mountains, Angmar | `rg-misty`, `rg-angmar` | `mm0`–`mm3` |
| White Mountains | `rg-white` | `wm0`–`wm3` |
| Grey Mountains, Iron Hills, Emyn Duir | `rg-grey`, `rg-iron`, `rg-duir` | `gm0`–`gm3` |
| Blue Mountains | `rg-blue` | `bm0`–`bm3` |
| Emyn Muil | `rg-muil` | `em0`–`em4` |
| Shire, downs, Ettenmoors, Dunland, Gondor's hills, the Wold, Brown Lands, eastern steppe | `rg-shire`, `rg-downs`, `rg-moor`, `rg-dun`, `rg-green`, `rg-wold`, `rg-brown`, `rg-steppe` | shared hills, own colour |
| Erebor | `rg-lonely` | its own landmark drawing |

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
  water, roads, woods, places, relief and horizontal lettering. Where they stand, the
  older repeating patterns are gone (ice, dunes, scrub in the Brown Lands, grass in Rohan).
- **River banks** lie below the relief, so that no pale rim crosses the dark ranges.

The colours and details are illustration, not claims about geology or climate.

## Landmarks and creatures

- One subject, one silhouette: it has to read at 30 to 40 px in the start view first,
  and only then reward a closer look. Compare both before a drawing goes in.
- Thin contours of varying weight, heavier on the shaded right; light from the upper
  left; muted flat colours. No uniform thick outline, no mirror symmetry, no glow balls.
- The books decide what a place looks like, not the films. Minas Morgul is a pale, dead
  city on dark rock, Rivendell a homely house in a hidden valley.
- Landmarks and dated figures stay live SVG above the tiles, so their lines do not get
  `--zs`. The Argonath and the Black Gate use `--nib` for firmer lines far off.
- Each family of drawings has its own class prefix in `src/map.css` (`moon-`, `ag-`,
  `gt-`, `tw-`, `vh-`, `sm-`, `eg-`, `sk-`). A test keeps these free of leftovers.

## Drawing cost

Glyph parts use `fill-opacity` or `stroke-opacity`, never `opacity`: Chrome gives
every element with `opacity` a layer effect of its own, and thousands of them delay
the first paint on a phone. A test guards this. The scattered details and the river
banks also stay out of the very first paint (`.boot`) until `src/app.js` starts the
tile renderer. Artwork that is used twice, such as the river channels, belongs in
`<defs>`; otherwise the renderer cannot divide the relief between both uses.

## Regenerating

`node scripts/refine-regions.mjs --write` applies the profile; without `--write` it
checks that `index.html` is up to date. After a change to Mordor's region, run
`scripts/refine-mordor.mjs --write` first. To move a boundary, change `RANGES` or
`HILLS`; to change the scatter, change `GROUND`. Mordor and the woods have their own
scripts and are left untouched.

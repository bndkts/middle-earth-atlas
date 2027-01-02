# Woodland art direction

Every wood on the sheet has a closed canopy in the same drawing and light, and a
character of its own. No older tree, forest boundary or river moves for it. The
recipes are illustrative, not a botanical survey or a claim about canonical
boundaries.

| Wood | Character | Profile |
| --- | --- | --- |
| Mirkwood | one deep roof, dark towards Dol Guldur, described below | `scripts/mirkwood.mjs` |
| Fangorn | few, huge, old crowns in moss and lichen green; thirteen ancient trees with bare roots and beards of lichen; Derndingle is a clearing with three birches behind a dark hedge | `scripts/forest-fangorn.mjs` |
| The thin wood north of it | birches below Lothlórien, heavier and more olive towards Fangorn, open ground | `scripts/forest-fangorn.mjs` |
| Lindon | airy birch and beech woods with flowering glades; low and sea-green in the west wind, fuller towards the mountains; Harlindon is the sunnier park | `scripts/forest-lindon.mjs` |
| Eryn Vorn | the Black Wood: one small, nearly black stand of spruce, bent and low towards the sea | `scripts/forest-eryn-vorn.mjs` |
| Lothlórien | silver pillars under layered golden crowns; a rich edge, palest around Caras Galadhon; Cerin Amroth is a green mound | `scripts/forest-lorien.mjs` |
| Twelve small woods | the shared symbols in their own mixture: the Old Forest bent and blue-black, Drúadan Forest mostly spruce, Ithilien light and open | `scripts/forest-groves.mjs` |
| Copses and orchards | single trees in the shared drawing, nothing added | `scripts/forest-groves.mjs` |

These are original SVG drawings, not AI raster replacements or traced artwork.
Gold is the atlas's seasonal convention, not a claim that mallorn leaves are
golden year-round. See [Mallorn](https://tolkiengateway.net/wiki/Mallorn), which
references *The Fellowship of the Ring*, “Lothlórien”, for silver bark and
seasonal foliage. The [Fangorn](https://tolkiengateway.net/wiki/Fangorn_Forest)
and [Mirkwood](https://tolkiengateway.net/wiki/Mirkwood) articles provide broader
setting context; the exact visual recipes remain editorial.

Run `bun scripts/refine-woodland.mjs --write` to draw all woods from fixed seeds;
run without `--write` to check them. A second pass changes nothing. The script finds
the leading forest groups by their order on the sheet; if that changes, update its
`profiles` first. Geographic changes belong in the separate regional audit.

## How a wood grows

`scripts/canopy.mjs` holds the drawing and the planting; a profile answers, for any
spot, which tone, which tree and which clump stands there.

- **Symbols.** `cn…` are clumps without trunks, `mk…` single trees; a letter after
  that marks a symbol of one wood (`mkf0` Fangorn, `cnl0` Lindon, `mke0` Eryn Vorn,
  `mkg0` Lothlórien). Only plain paths and ellipses, or the canvas cannot stamp them, and
  at most six of them, to keep the start fast. Light comes from the upper left, as
  everywhere on the sheet.
- **Roof.** Clumps fill the space between the trees. Rivers, roads, peaks, hills and
  the spots in `open` stay clear, also where they lie just outside the wash. Places with a
  marker belong into `open` and into the list `OPEN` of the tests. Nothing new grows on
  Methedras or Mindolluin, and older trees on Mindolluin are slim spruces.
- **Edge.** Single trees stand up to 4 units outside the wash, whose boundary is
  unchanged, and low scrub (class `hem`) hides its hem where no crown reaches it, but
  never on a mountain flank, a road or a river bank, and never alone: a bush more than
  3.5 units from every other crown is dropped. Mirkwood is older than these limits
  and keeps its edge (`strict: false`). No wood has a cast shadow, inner pools or
  a drawn outline any more.
- **Tone.** Every glyph takes three colours from its class: `a` warm or `b` cool, from
  `0` (light rim) to `5` (gloom). Each wood sets them in its block of `src/map.css`;
  a wood without a block uses the shared inks.
- **Order.** Glyphs are painted by their foot from north to south. A new 300-unit
  bucket group starts only where a crown of the neighbouring bucket lies in between,
  so that no seam shows where two buckets meet.
  Woods that touch stand on the sheet from north to south for the same reason.
- **First paint.** Until the tiles are ready the woods are a sketch: no clumps, no edge
  trees, and the older trees without shade (`boot`, then `sketch` on `#map`). Drawing every
  crown as SVG first cost a slow phone half a second.
- **Budget.** New glyphs cost the start of the map time. `limit` ends the filling of
  holes; the tests hold an upper limit for each wood.
- **Names.** Lettering on a wood needs help: `ml-wood` for dark ink with a full halo,
  `ml-pale` for pale letters on the darkest woods, and for the small HTML names the
  set `WOODED` in `src/app.js`.

`scripts/woodland.test.mjs` pins all 1,927 older trees with a digest, limits the new
glyphs and keeps rivers and cleared places open.

## Mirkwood

Mirkwood should read as one deep, old forest, not as loose trees on a green patch.

- `cn0`–`cn7` have a back row of crowns, the gloom between the rows, a front row, then
  shade, light and fine marks. `cn3` and `cn4` are spruces, `cn5` is low scrub, `cn6`
  one great crown, `cn7` a mixed group. `mk0`–`mk4` are the taller trees, `mk5` a dead
  one, `mk6`–`mk8` stand at the edge and show more of their stems. Crown marks sit on
  one diagonal: two tufts side by side above a third look like a face.
- Where older trees already stood behind each other, some stay half hidden. A narrow
  gap between the crowns marks the Elf-path and the Old Forest Road, also when the road
  layer is off. Clearings stay around Emyn Duir, Dol Guldur, the spiders and the markers.
- The tone falls with the distance from the edge, follows uneven swells in the roof, is
  lightest and richest in spruce around Thranduil's Halls and darkest towards Dol
  Guldur. The shade on the ground there must never spill over the boundary.
- The 125 pines set by hand along the edge joined the order (class `fr`), at their old
  places; otherwise they would stand on top of the roof. The hand-set trees of Fangorn
  and Lothlórien did the same.

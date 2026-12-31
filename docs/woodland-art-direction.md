# Woodland art direction

Four deliberately different profiles retain every existing tree anchor, scale,
rotation, culling bucket, forest boundary and river geometry:

- Mirkwood: a closed roof of crowns, described below. Mixed silhouettes, more
  spires in the northern portion and spreading crowns farther south. The precise
  mixture and transition are illustrative, not a botanical survey or a claim
  about a canonical boundary.
- Fangorn: broad, old crowns and rooted trunks instead of a predominantly
  conifer-like silhouette.
- Lórien: a dedicated pale-trunked mallorn symbol with a layered golden crown.
- Old Forest: predominantly bent, spreading trees with low companion crowns.

These are original SVG drawings, not AI raster replacements or traced artwork.
Gold is the atlas's seasonal convention, not a claim that mallorn leaves are
golden year-round. See [Mallorn](https://tolkiengateway.net/wiki/Mallorn), which
references *The Fellowship of the Ring*, “Lothlórien”, for silver bark and
seasonal foliage. The [Fangorn](https://tolkiengateway.net/wiki/Fangorn_Forest)
and [Mirkwood](https://tolkiengateway.net/wiki/Mirkwood) articles provide broader
setting context; the exact visual recipes remain editorial.

Run `bun scripts/refine-woodland.mjs --write` to apply the deterministic profiles;
run without `--write` to check them. Outside Mirkwood the command changes symbol
references only. It identifies the four existing leading forest groups; if their
ordering is changed, update the profile mapping before regeneration.

This pass does not redraw mountain ranges or change geography. Geographic
changes belong in the separate regional audit, not in decorative refinements.

## Mirkwood: the closed roof

Mirkwood should read as one deep, old forest, not as loose trees on a green
patch. `scripts/mirkwood.mjs`, called by the woodland script, draws everything
from fixed seeds:

- **Symbols.** `cn0`–`cn7` are clumps without trunks: a back row of crowns, the
  gloom between the rows, a front row, then shade, light and fine marks. `cn3` and
  `cn4` are spruces, `cn5` is low scrub, `cn6` one great crown, `cn7` a mixed group.
  `mk0`–`mk4` are the taller trees, `mk5` a dead one, `mk6`–`mk8` stand at the edge
  and show more of their stems. Light comes from the upper left, as everywhere on
  the sheet. Crown marks sit on one diagonal: two tufts side by side above a third
  look like a face.
- **Roof.** Clumps fill the space between the trees and keep off the crowns of the
  older ones; where those already stood behind each other, some stay half hidden.
  Rivers keep open banks, and a narrow gap between the crowns marks the Elf-path and
  the Old Forest Road, also when the road layer is off. Clearings stay around Emyn
  Duir, Dol Guldur, the spiders and the place markers.
- **Edge.** Single trees stand in loose groups up to 4 units outside the wash, whose
  boundary is unchanged, and low scrub (class `hem`) hides its hem where no crown
  reaches it. The cast shadow, the inner pools and the drawn outline are gone.
- **Tone.** Every glyph takes three colours from its class: `a` olive or `b`
  blue-green, from `0` (light rim) to `5` (gloom). The tone falls with the distance
  from the edge, follows uneven swells in the roof, is lightest and richest in
  spruce around Thranduil's Halls and darkest towards Dol Guldur. The shade on the
  ground there must never spill over the boundary.
- **Order.** Glyphs are painted by their foot from north to south. A new 300-unit
  bucket group starts only where a crown of the neighbouring bucket lies in between,
  so that no seam shows where two buckets meet.
  The 125 pines set by hand along the edge joined this order (class `fr`), at their
  old places; otherwise they would stand on top of the roof.
- **First paint.** Clumps and edge trees are hidden while `#map` has the class
  `boot`, so that the inline map starts as light as before.

All 740 older trees keep their anchor, scale and rotation; `scripts/woodland.test.mjs`
pins them with a digest, limits the new glyphs and keeps rivers and Dol Guldur open.

# Moria regional map

Choosing Moria on the world map or in search opens `/maps/moria/`. The header
and Maps menu return to the saved world view. Existing links to
`/?place=moria` open the place panel with a link to the regional map.
Individual landmarks, including Balin’s tomb and Durin’s Tower, link to the
corresponding scene. The Fellowship itinerary and the two relevant reading
chapters offer the map as well. Spoiler protection hides these chapter links.
Choosing a directions endpoint or a random place stays on the world map.

## Exploring the mountain

The **Illustration** shows the mountain in colour. The **Survey** traces
individual passages in ink. Their common landmarks are the points of
correspondence between two independent interpretations of the mountain.
Switching plates with a place selected frames the same landmark on the new
drawing. The nine views in the margin show the spaces from inside.

Select a number on either map, use the index or move between places with
the previous and next arrows. The first six entries follow the Fellowship
from west to east. Each place has a stable address, e.g.
`/maps/moria/#bridge`. Back and Forward restore the place, drawing and
view. A manually chosen centre and zoom survive changes in screen shape.
Automatic framing is recalculated when the viewport changes.

Use the mouse wheel or a pinch to zoom, then drag to pan. With the viewport
focused, use the arrow keys to pan, + and − to zoom, and 0 or Home to return
to the whole map. Escape closes the menu or expanded view, then returns to
the index. Reduced motion skips the camera movement. The lettering and marker
controls let readers see the picture completely unobstructed.

Without JavaScript the painting, survey link, index, descriptions and
references remain available. The service worker caches the map, both
illustrations, the nine views, the fonts and the viewer on installation.

## Artwork and maintenance

### Colour illustrations

These two original fan illustrations were made for Middle-earth Atlas with
OpenAI’s built-in image generation. Both files are 1536 × 1024 WebP images
encoded with `cwebp -m 6 -sharp_yuv`. The painting uses quality 93, and the
nine views use quality 85. They are static assets. The site generator never
calls an image model. File metadata and credits are in
`window.ATLAS_MAP_IMAGES` in `src/images.js`. The fonts are documented in
[the third-party notices](../THIRD_PARTY_NOTICES.md).

The final prompt for [the painting](../assets/moria.webp) was

> A detailed hand-engraved and richly watercolored fantasy atlas illustration, horizontal 3:2. An entire mountain cut open vertically to reveal the Dwarven mines of Moria inside. Side view geological cross-section. Perfectly legible connected tunnels and winding stairs. Three dramatic snow-capped serrated alpine peaks, tower on the summit, mist, eagles, fir trees, cream paper sky. Deep dark blue-black etched stone, luminous golden halls glowing like jewels. From a silver arched door beside a forest lake on far left, stairways lead up inside rock to an enormous golden seven-pillared vault above centre, little tomb library on its right. Spiral stair up to summit. Many smaller chambers, forges and tiny dwellings. Second hall to right leads to a narrow arched bridge crossing a massive chasm, tiny fiery Balrog confronting tiny wizard on it. East gate at far right leads out to green valley. Branching mines, crystals and wooden scaffolding lower left. At the very bottom a vast turquoise underground lake with silver waterfalls and stalactites. A masterpiece of antiquarian book illustration, fine black pen crosshatching, captivating sense of scale, painstaking precision. All parts of the mountain visible. Borderless, NO lettering, NO numbers or annotations of any kind, just the painting.

The final prompt for [the nine views](../assets/moria-scenes.webp) was

> A precise 3 by 3 grid of nine illustrations. Entire sheet landscape 3:2, each panel landscape 3:2. NO borders or margins between panels. Nine equal rectangles, aligned to thirds. Exquisite antique book illustration, hand-coloured copperplate engraving, delicate black pen and watercolor. The mines of Moria up close, cinematic views looking from inside the mountain, spectacular sense of scale, fine linework, rich blue-black and antique gold. Top row left to right: 1. Magical silver glowing design of twin trees and stars on a dark closed stone arched door between holly trees at a moonlit lake. 2. Interior of the vast Twenty-first Hall, massive geometric golden fluted pillars receding into distance under vaulted ceiling, light shafts. 3. Balin's white marble sarcophagus in dwarven archive with bookcases, a white beam of daylight shines onto it. Middle row: 4. A row of immense dark dwarf pillars above a glowing red fissure in the floor of a firelit hall. 5. Dramatic profile of the huge dark fiery Balrog and tiny pale wizard with white staff facing each other across a narrow stone bridge over black chasm. 6. Looking out from the arched stone east gate toward a green alpine valley, a sunny lake in the distance. Bottom row: 7. A mine with tiny wooden scaffolding, cart and gleaming silver blue ore, glowing lantern. 8. An endless spiral of carved stairs winds up an immense vertical shaft towards a tiny star of daylight. 9. A turquoise underground lake in huge shadowy cavern under jagged stalactites with silver waterfalls. No text, letters, labels or frames. Exactly 9 different images.

The three columns and three rows follow the order of the articles in
`maps/moria/index.html`. The CSS uses one image and a background position
for each article. Keep the order and aspect ratio in sync.

### Ink survey and registration

`npm run generate` builds `assets/moria-section.svg` from
`scripts/draw-moria.mjs` and its drawing modules. Edit the sources only.
The skyline, trees and gates are in `draw-moria-landscape.mjs` and the
lake, chasm and bridge are in `draw-moria-caverns.mjs`. The SVG has no
external dependencies and is tested for deterministic generation and a
600 KB ceiling.

The viewer uses a 1500 × 1000 coordinate system for both plates. Each
article supplies a marker centre, the point its line indicates and a
framing rectangle. The survey reads `data-pin`, `data-target` and
`data-bounds`. The painting uses the corresponding `data-art-*` attributes.
Rectangles use left, top, width, height. These are drawing units. The
files’ intrinsic sizes differ. Register a new drawing by checking small
screens first, then inspect the enlarged view of every landmark.

Names start hidden. Hovering over an entry highlights its marker and
vice versa. Label placement accounts for neighbouring pins, the viewport
and protected scenes such as the bridge. Gestures are pointer-captured,
rendered once per frame and cancelled on blur, pointer cancellation or
resize. There are no layout reads in pointer-move handlers.

The page, module import, stylesheet and service-worker precache use
`v=moria-9`. When changing a drawing or the viewer, update them together
and increment the service-worker cache version.

## Passage continuity in the survey

Hall passages and mine branches are painted together, one stone layer at a
time, so intersecting corridors share an open interior. Chamber openings are
computed from actual route/room intersections in `scripts/moria-geometry.mjs`.
Wall masks leave those openings clear as the room is drawn, rather than painting
patches over its furnishings. Raised entrances receive stairs to the floor;
vertical walking passages have paired flights and mine shafts use ladders.
Roof entries continue down through the room, and furnishing bays leave the
access flights clear. A rear portal and landing connect the great hall to the
Endless Stair. Tests reject
unattached hall-corridor endpoints, misplaced openings, and halls or mine
networks disconnected from the western entrance. Roughly hatched mining faces
remain deliberate dead ends. These checks establish illustration continuity,
not historical accuracy or a navigable game level. Separate checks cover
stair access, furnishing clearance, the troll's fit beneath its curved vault,
protected illustration areas and desktop/mobile landmark framing. Additional
regressions check the drummer against its curved vault, all four mine carts
against actual passage floors, floor vessels, freestanding braziers, spiral
stair tread marks and corridor-floor landing heights. The full bounds of all twelve
small figures were also checked against the rendered SVG room paths.

The architectural vocabulary distinguishes vaulted galleries, monumental
ribbed halls, curtained dwellings, timber stores, masonry forge hoods and the
single archive vault. Fine stone outlines, uneven ink hatching and broad rock
washes replace the earlier heavy corridor shoulders. The central shaft uses a
lighter, narrower silhouette; the lower cavern has irregular shelves and a
broken shoreline so that the occupied halls lead the composition. Local loading
recesses accommodate the wagons, with short rails, timber supports, lamps and
rubble. Three worked faces expose mineral seams. Sparse uneven masonry joints
break up long passage edges. Stone stair slabs and end landings meet the walking
surfaces rather than the passage centre lines.

## Interpretation and sources

This is an imagined west–east section, with north–south differences projected
onto the same plane. Architecture, tunnel connections and dimensions are
invented. The plate combines periods and depicts the bridge intact. It has no
timeline. The survey’s ink miniatures add Orc patrols, an archer, a drummer, a cave troll,
and Gandalf facing the Balrog. These scenes combine story moments; their scale
and placement are illustrative. The Balrog is a dark ink apparition, partly
hidden in smoke, with sparse embers and a thin fire lash. The other figures use
abstract silhouettes, identifying equipment and sparse hatching. Low Orc
helmets, hunched postures, finer weapon contours and restrained edge highlights
keep those figures distinct from Gandalf's hat, pale beard and soft cloak folds. Figures use the main map’s muted rust, olive,
stone and gold palette.
The architectural details are generated by `scripts/draw-moria-scenes.mjs`;
figure drawings and hatch patterns live in `scripts/draw-moria-figures.mjs`.
The plate does not claim to be an authentic dwarven document or Tolkien map.
These caveats are also available next to the map.

Reading references: *The Fellowship of the Ring*, Book II, “A Journey in the
Dark” and “The Bridge of Khazad-dûm”; *The Two Towers*, Book III, “The White
Rider”. Secondary references used to locate and check those relationships:

- [Seventh Level](https://www.glyphweb.com/arda/s/seventhlevel.html): the
  Twenty-first Hall and Mazarbul above the gates; the limits of a reconstruction.
- [Second Hall](https://tolkiengateway.net/wiki/Second_Hall): the First Deep,
  bridge and eastern exit sequence.
- [Endless Stair](https://tolkiengateway.net/wiki/Endless_Stair): the ascent from
  the deepest dungeon to Durin’s Tower on Celebdil.

Each landmark description links to additional reading. Text and positions
should retain these uncertainty notices when revised.

## Browser checks

With the optional Playwright CLI, serve the repository over HTTP and run
the following commands from its root in a dedicated local browser session.

```sh
playwright-cli -s=moria open http://127.0.0.1:8000/maps/moria/ --browser chrome
playwright-cli -s=moria run-code "$(cat scripts/check-moria.js)" --raw
playwright-cli -s=moria close
```

The check uses fresh storage. It taps every marker on both drawings in six
viewport sizes, checks a fragment on first load, restores a panned view at
maximum zoom and returns from an expanded view. Repeat with WebKit when
available. Offline checks should use a separate origin with the service
worker enabled. Once the worker controls the page, stop the test server
and reload the map at a new fragment.

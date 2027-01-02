# Middle-earth Atlas

An interactive, illustrated map of Middle-earth with searchable places,
historical events, map layers, and character journeys. It is a static site:
there is no backend, build step, or runtime package dependency.

[Open the live atlas](https://atlas.bag-end.eu)

## Run locally

Serve the repository over HTTP and open the shown URL:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>. Opening `index.html` directly is not
supported because the browser needs to load the separate source and asset
files.

To run the repository checks, install Node.js 20 or newer and use:

```sh
npm test
```

No `npm install` is required.

## Project structure

```text
index.html              Document shell and inline interactive map SVG
src/app.js              Application and interaction logic
src/data.js             Places, journeys, and timeline data
src/images.js           Image metadata and asset paths
src/tiles.js            Terrain tile rendering and caching
src/details.mjs         Lazy-loaded close-up miniatures and viewport culling
src/styles.css          Interface and layout styles
src/map.css             SVG map styles used by the renderer
assets/images/          Illustrated place images
assets/texture.png      Map paper texture
nginx.conf              UTF-8 static-server configuration
scripts/                Repository validation
```

The inline SVG supplies the terrain artwork and stays visible until the cached
canvas tiles are ready. If tile rendering fails, the vector map remains usable.
The renderer moves tiles with CSS transforms during gestures and refreshes the
visible area as the camera settles. Labels, landmarks, routes and interactive
miniatures remain separate.

Zoom in closely to find **Little discoveries**: original SVG miniatures with
short stories, available by touch or keyboard and switchable in Layers. Their
small module is warmed during idle time (unless Data Saver is enabled); artwork
appears at zoom 3.2, with finer discoveries at 4.4. Only nearby miniatures are mounted,
and their size on screen is capped.
With the timeline enabled, dated miniatures follow the selected year. The
miniatures are illustrative references, not precise geographical records.

## Docker

The included image serves the static site with nginx:

```sh
docker build -t middle-earth-atlas .
docker run --rm -p 8080:80 middle-earth-atlas
```

## Contributing

Contributions are welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the
development workflow and the rules for data and image contributions.

## Licensing and trademarks

The source code and documentation are available under the
[MIT License](LICENSE).

The images in `assets/images/` are copyrighted fair-use content and are
explicitly excluded from the MIT License. See
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) before copying or
redistributing the project.

This is an unofficial fan project. It is not affiliated with or endorsed by
the Tolkien Estate, Middle-earth Enterprises, or their licensees.

## Reading pages, discovery and data

The map is complemented by static place and journey guides at `/places/` and
`/journeys/`, a source/method page at `/methodology/`, and documented JSON
exports at `/data/`. Reading pages work without JavaScript. The map supports
`/?place=rivendell`, `/?journey=fellowship`, `/?chapter=lotr-b1-c01`, `/?event=EVENT_ID`, and optional
`age=TA&year=3019` for place/journey views. Browser history restores selections.

After the first online visit, the interactive atlas works offline. Place artwork
and reading pages are cached as they are visited; offline typography falls back
to the system-font stack if Google Fonts is unavailable.

After changing atlas data, publication settings, references, or templates, run:

```sh
npm run generate
npm test
```

`content/publication.json` selects the reading pages and canonical production
origin. `content/references.json` holds scoped reading references. The
HTML fragments in `content/` supply methodology and data documentation.
`scripts/generate-content.mjs` generates and tracks HTML, sitemap, robots.txt,
publication IDs, and JSON exports. Commit generated output together with its
inputs. Normal hosting still needs no build step or dependencies. `npm test`
checks that output is current, links resolve, and URL/data contracts agree.

The original social preview source is `assets/atlas-social.svg`; its raster
counterpart is `assets/atlas-social.png` (1200 × 630). It uses no third-party
illustration. nginx serves stable assets with revalidation and compresses text
responses. Deployment should include all directories copied by the Dockerfile.

Place artwork is converted from the credited original files to WebP (quality 82),
at most 1200 pixels wide and 1600 pixels tall, without upscaling smaller sources.
The cards retain their 3:2 crop and load artwork lazily; the full collection is
not downloaded or precached when opening the atlas. `src/images.js` records
both the delivered and source dimensions.

To audit the existing sources, run `bun scripts/refresh-images.mjs`. Add
`--write` to refresh the local artwork and generated image metadata. This needs
`curl` and `cwebp`, plus macOS `sips` for the two GIF sources. An optional
`--cache-dir /absolute/path` reuses downloaded originals. All conversions are
staged before publishing, and existing credits and rights labels are preserved.
If an original cannot be downloaded, the script tries the source site's large
preview, then retains the existing local asset and marks `sourceUnavailable` in
its metadata. Such entries are reported explicitly rather than replaced with
upscaled thumbnails.
After refreshing artwork, bump the service-worker cache version and run the
tests to verify decoded dimensions and the no-upscaling limit.

See `docs/plan-seo-geo-agents.md` and `docs/verification-seo-geo-agents.md` for
implementation scope, verification results, and remaining live measurements.

## Exploring the illustrated map

On desktop, **Explore Atlas** opens the place index and filters. Search or select
a landmark to open its entry. Use **F** for a map-only view and **Escape** to
return. Where supported, map-only mode also uses browser fullscreen. Enable the
timeline to see historical territories and dated buildings. **Layers** controls
roads, place names, territory colours, routes and the extra discoveries.

Landmark engravings live in the SVG overlay and stay anchored while the terrain
tiles load. Their scale is capped at close range. At deeper zoom, look for gold
sparks near the Weather Hills, the Misty Mountains, Rohan and the Bay of Belfalas.
The small stories are illustrative. Smoke and ember effects settle after a few
seconds and respect reduced motion.

## Inside Moria

Choose Moria on the world map or open [the regional map](maps/moria/index.html)
at `/maps/moria/`. Switch between the painted **Illustration** and the ink
**Survey** to see how the halls, stairs and mines connect. Choose a number or
index entry to see the place up close. The first six stops follow the
Fellowship from gate to gate. A link such as `/maps/moria/#bridge` opens that
scene directly. Use **0** with the map focused to return to the whole mountain.

Both views are imagined sections and contain story spoilers. The descriptions
also work without JavaScript. See the [map notes](docs/moria-submap.md) for
the sources, controls and artwork workflow.

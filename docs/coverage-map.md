# The coverage map

The landing page carries a map of where research comes from, in its own section after
the top needs, built to `FirehouseFormAdditions.pdf`.

- **Regions are the survey's recode values** — `ONCC`, not `Northern California
  (ONCC)`. Display text gets reworded over time; codes must not, or the map breaks
  quietly. Defined in `src/design-system/taxonomy.ts`.
- **Fourteen values, not ten.** The ten GACCs have boundaries. `PACIFIC`,
  `NATIONAL`, `INTL` and `UNKNOWN` do not, and are listed beside the map rather than
  dropped — a total that excludes them under-reports what was submitted. `PACIFIC`
  exists specifically because the NIFC boundary file folds the Pacific islands into
  Northern California, so Hawaii research would otherwise be filed under ONCC.
- **Boundaries are committed, not fetched.** `src/content/data/gaccBoundaries.json`
  is NIFC's `National_GACC_Boundaries`, simplified to ~33 kB. The map draws on a
  hostile network; only the basemap tiles are live.
- **Selection lives in `?region=`**, so a filtered view of the map is a link someone
  can paste into an email.
- **One drawing for both sites.** `src/design-system/mapCanvas.ts` draws the map with
  Leaflet, and no framework: the site's `RegionMap` calls it, and the plugin bundles it
  for its view script (`assets/map/`). `RegionMap` and the plugin's markup render
  everything around it.

**The one runtime third-party request FireHouse makes is the basemap tiles**
(`server.arcgisonline.com`, Esri — attribution is rendered under the map and is
required by their terms), and only with JavaScript. The browser asks for them with
no Referer, so Esri isn't told which page is open. On the plugin's landing page, the
browser connects to Esri as soon as the view script starts loading the map, before any
tile, so Esri sees the visitor's IP address even if the map then fails to load. The
plugin's `readme.txt` says what each request carries. If the tiles can't load, the map
draws the boundaries on a blank canvas rather than failing. Blocking only the tile
requests, with a Content Security Policy for instance, still leaves the early
connection; a firewall that refuses Esri's host stops both. To use
another tile host, change the `basemap` in
`wp-content/plugins/firehouse/shared/coverage-map.json` (its tile addresses and
attribution), which both sites read, then run `npm run plugin:assets`: the plugin's
map module carries the tile addresses, and CI fails until it's rewritten. Update the
host and the Content Security Policy line in the plugin's `readme.txt` with it.
Dropping the tiles altogether also means changing `drawTiles()` in `mapCanvas.ts`, the
view script's early connection (`callbacks.draw` in `blocks/coverage-map/view.js`,
whose host is `tileHost` in `Coverage_Map::state()`, from `Map_Colors::tile_origin()`),
and the credit's wording.

Accessibility: the region list beside the map is not a fallback. It is the operable
surface — real buttons, real counts, driving the same state the polygons do — and
the Leaflet canvas is `aria-hidden` so assistive technology is sent there rather
than into unlabelled SVG paths; nothing in the map takes keyboard focus, so Tab
never stops on a part of it that says nothing. Colour is never the only channel; every
region carries its count as a number. For a visitor who has asked for less motion,
the map moves to a region without flying there. The selected region's projects sit
under a heading that counts them. They aren't a live region, which would read the whole list out on
each change. Instead, a visually hidden `role="status"` line after them says only "4
projects in Great Basin" when a choice changes them. It says nothing for the region
the page opened with, or once none is selected. Clear disappears once nothing is
selected, so it first moves focus to "All submissions", now the pressed button,
rather than letting focus fall back to the top of the page. The plugin's coverage
map block does the same with JavaScript, through its view script; without it, its
Clear reloads the page, and the status line stays empty.

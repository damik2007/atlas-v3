# Part 4: Globe and Discovery

Pages: Explore Map `/explore`, Country `/country/:code`, Tender Dossier `/tender/:id`, Compare `/compare?ids=`, Saved `/saved`, Policy News `/news`, plus `GlobeHero`.

## How the globe works

1. **Shapes.** `useGlobeData` loads `world-atlas/countries-50m.json` with a dynamic import (its own chunk), converts it with `topojson-client`, and joins each shape to our `countries` list by ISO numeric code. Result is cached for the session.
2. **Colour scale.** `colorScale.buildSteps` takes the non-zero tender counts, applies `log(count + 1)`, and cuts at the 25th, 50th and 75th percentile. That gives 3 cut points and 5 steps: 0 = no tenders, 1 to 4 = rising counts. Cut points are forced to be strictly increasing, so the legend never shows an empty range. Step `n` maps to the CSS variable `--map-n`.
3. **Live filters.** `useExploreFilters` produces the filtered tenders. `useGlobeData` recounts them and the globe only swaps its colour accessors (`globeEngine.update`). The scene is never rebuilt. Polygon colour changes animate over 300 ms.
4. **Theme.** `useThemeColors` reads `--map-*` variables and re-reads them when `data-theme` changes (MutationObserver) or the system scheme flips. The globe, flat map and hero all re-colour live. The ocean is a flat emissive sphere colour (`--map-sea`), so lights cannot wash it out. No textures, no CDN.
5. **Interaction.** Hover lifts the country (altitude +0.02), brightens its outline and shows "India · 68 tenders · 12 closing soon". Click flies the camera (900 ms) and then routes. On touch, the first tap shows a card with an "Open India →" button, the second tap or the button routes. Auto-rotate stops on touch and resumes after 8 s idle. With reduced motion it never rotates and the page opens on the flat map.
6. **Small countries.** Shapes under about 12,000 km² (`SMALL_AREA_SR`) get a visible disc plus ring, because rings cannot receive pointer events and the discs can.
7. **Policy pins.** Countries with active or proposed events (from `useImpact().byCountry`) get a pulsing saffron ring. The label adds "2 policy changes".
8. **Fallbacks.** No WebGL, a failed start, or a render error all switch to the flat map with a note. The flat map is an Equal Earth SVG with the same colours, markers, rings and keyboard-focusable country links.
9. **Cleanup.** `destroy()` removes control listeners, cancels animation frames, disconnects the ResizeObserver, pauses the loop, disposes the renderer and forces context loss. Pixel ratio is capped at 2.
10. **Accessibility.** A visually hidden table lists every country with its count and a link. Zoom in, zoom out and reset are real buttons.

## Pages in one line each

| Page | What it does |
|---|---|
| Explore | Filter rail (sector chips, kind of work, log-scale value range, closing switch, matches-my-company switch, search through `matchTenders`), tabs Globe / Flat map / List. Phones use a bottom sheet for filters. |
| Country | Stats, policy banner, tender list with sector chips, top 6 rules from `explainLaws`, top 5 buyers and sector bars (hand-drawn d3 SVG), button row. Bad code shows an `ErrorState`. |
| Dossier | Sticky aside plus 6 tabs. Closed tenders show a read-only banner. "Print dossier" stacks every tab for `print.css`. |
| Compare | Up to 3 tenders, a tick plus hidden "Best in this row" text on the best value, stacks on phones, picker dialog. |
| Saved | Deadline timeline, countdown, impact badge, document progress, one `.ics` with every open deadline. |
| News | Summary strip, filters, cards with a deterministic "How we validate" panel, "Affects N of your tenders", "Rules we should re-check". |

## The `.ics` file
`saved/ics.js` writes RFC 5545 by hand: `CRLF` line endings, TEXT escaping of `\ ; ,` and newlines, lines folded at 75 octets without splitting a character, UTC `DTSTAMP`, all-day events on the deadline date, and a reminder one day before. Downloaded through a `Blob` link, no network.

## Validation checks (News)
Each check reads data only. Official source named = `source.name` and `source.url` exist and `confidence === 'verified'`. Effective date known = `effectiveInDays` is a number. Affected rules linked = at least one id and every id exists in `clauses`. A card failing any check shows a muted "Unverified" note.

## Tests
`npx vitest run` covers the colour scale and legend, the best-in-row logic, the `.ics` writer, and the validation checks (23 tests).

## Running this part alone
Use the stubs in `src/_stubs/*`. Point the aliases `@data`, `@engine`, `@app`, `@design` and `@design/format` at the matching stub entry file in `vite.config.js`. The Assembler removes the stubs and points the aliases at the real parts.

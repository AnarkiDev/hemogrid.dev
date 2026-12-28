# Hemogrid

A browser dashboard grid with a [Blood](https://github.com/anomalyco/blood) layout engine compiled to WebAssembly. [Try the grid](https://hemogrid.dev/) or [open the dashboard editor](https://hemogrid.dev/editor.html). The editor uses sample analytics data. You can drag, resize, lock, duplicate and delete widgets, add notes, switch layouts, undo changes and export JSON. Changes persist in local storage. The product demo is temporary and uses a separate grid.

## Install in another app

```sh
npm install https://hemogrid.dev
```

Use **Agent instructions** in the [site header](https://hemogrid.dev/) to copy the install command and chart integration prompt together. [Open the developer guide](https://hemogrid.dev/docs.html) for chart panel markup, resize example and live grid. Import `{ GridStack }` from `hemogrid` and import `hemogrid/gridstack.css` once. The ES module bundles the Blood solver and needs no separate Wasm file or compiler. Hemogrid arranges your panels. Keep your current chart renderer, data and controls.

Run the command again to upgrade to the latest stable release. If a proxy returns HTML, use `npm install https://hemogrid.dev/latest.tgz`.

For reproducible CI builds, use `npm install https://hemogrid.dev/hemogrid-0.1.0.tgz` and commit the lockfile. Both latest URLs can change when a release ships, which can cause an integrity mismatch with an older lockfile during `npm ci`.

## Performance

[Open the live grid and benchmark explorer](https://hemogrid.dev/performance.html) or read the [production motion and memory report](benchmarks/live/REPORT.md) and [full browser study](benchmarks/live/STUDY.md). Choose 1,000 to 5,000,000 widgets, change widths, jump between ends and drag or resize. The live counters measure load, callback FPS and frame gaps locally. The tables show recorded runs. The [earlier study](benchmarks/STUDY.md) covers the original solver and GridStack comparisons.

The Blood solver checks explicit layouts in chunks and uses occupied intervals per column for collision handling. Gravity uses the highest occupied edge in each column. First-fit searches remember a cursor per common widget size. A bounded cell index handles isolated edits. Packed virtual grids use local occupied swaps and solve sections of columns during pointer movement. The full solver handles cases where the remaining rows cannot safely move as a group. Large packed grids group runs of 512 adjacent records per column. A resize changes each complete group’s row offset and rewrites only the boundary items. Reading a change event’s detail expands its affected groups into a full array. A change listener that requests every record can still do substantial work.

For large scrolling grids, set `virtual: true` and place the grid directly inside a dedicated scrolling parent with a fixed height. Use a numeric cell height and keep the grid as the first child of the scroller.

```html
<div style="height:600px;overflow:auto"><div id="board" class="grid-stack"></div></div>
<script>
  const board = GridStack.init({virtual:true, cellHeight:48, margin:3, animate:'gesture'}, '#board');
  board.loadGenerated(100000, i => ({
    id:String(i), x:i%12, y:Math.floor(i/12), w:1, h:1, content:String(i)
  }));
</script>
```

Windowing is opt-in. Use `loadGenerated(count, makeWidget)` on an empty virtual grid to avoid a second large input array. Regular `load(items)` still works. Hemogrid keeps the layout in memory and creates elements when first requested. It mounts nearby rows and detaches offscreen elements. Visited widgets keep their DOM identity and content, so memory grows with the number of widgets visited. `grid.save()` serializes the whole board without creating offscreen elements. `grid.getGridItems()` materializes every element.

With `animate: 'gesture'`, the grabbed widget follows pointer movement in pixels. Neighbors and landings use Anarki's motion tokens. Reduced motion skips easing. The logical layout commits on release. Escape discards the preview. Use `animate: true` to also animate programmatic edits.

## Run locally

The public site at [hemogrid.dev](https://hemogrid.dev/) deploys from [the main branch](https://github.com/AnarkiDev/hemogrid.dev). After changing Blood code, run `npm run build` and commit the regenerated pages and `web/hemogrid.wasm` with the source. Render runs `sh scripts/publish.sh` and serves `.publish`.

The package pins Blood 0.0.24. Use that [release](https://github.com/anomalyco/blood/releases/tag/v0.0.24) with its matching standard library, Clang 16+ with the wasm32 target, a WebAssembly linker, Node.js and npm. The build looks for `wasm-ld` and falls back to the linker in a local Rust toolchain. Set `BLOOD_WASM_LD` to choose another linker.

```sh
blood --version
npm ci
npm run dev
```

Open [the playground](http://127.0.0.1:4719). To change ports, use `PORT=4720 npm run dev`. Use `npm start` after building to serve without recompiling. The server binds to loopback. Fonts and scripts are local.

## Interface

The [Blood page sources](site/main.blood) use **@anarkidev/design 0.7.1**, pinned in the application manifest and lockfile. Before a UI change read the [project skill](.agents/skills/anarki-design/SKILL.md) and `node_modules/@anarkidev/design/kit/AGENTS.md`. Run `npm run site` to sync the installed styles, controls, Archivo and license, then regenerate the four HTML files. Keep the generated pages and public assets in Git for the static deployment.

| Screen | Kit templates | Catalog components and Hemogrid content |
| --- | --- | --- |
| [Home](https://hemogrid.dev/) | Hemograph | `product_mark`, `split_wordmark`, `product_intro`, `expandable_viewport` with `icon_tabs`, `performance_indicator` and `inline_selector`. The `benchmark_panel` groups `benchmark_controls`, `inverse_controls`, `comparison_metrics`, `comparison_bars` and `technical_disclosure`. The virtual grid uses `chart_workspace` before `product_footer`. |
| [Performance lab](https://hemogrid.dev/performance.html) | Dashboard, Settings | `build_overview`, `metric_strip`, `select`, `buttons`, `segments`, `details` and the comparison matrix for recorded results. |
| [Editor](https://hemogrid.dev/editor.html) | Dashboard, Settings | `build_chart`, `runner_utilization`, cards, segments and the `workspace_editor` form patterns for fields, selects, choices, notices and dialogs. |
| [Developer guide](https://hemogrid.dev/docs.html) | Docs | `api_intro` and `api_schema` with the chapter index, copy controls, segments and disclosures. The interactive example mounts a Hemogrid grid. |

The inner pages use `site_header`, `site_nav` and `site_footer`. Agent instructions use a secondary button and the shared dialog. The product supplies its tiled H, grids, chart data, notes and gesture handling. The kit supplies black, white and signal-red surfaces. See the [rendered checks](verification/) at 375, 768 and 1440 pixels.

Focus a widget on the product grid or in the editor and use the arrow keys to move it. Hold Shift to resize. Escape cancels a drag or closes the expanded view. The windowed grids support native keyboard scrolling and a jump button. The editor keeps its original `hemogrid-v1` storage key.

Run `npm run design` for responsive and accessibility checks and [screenshots](verification/). Run `npm run e2e` for engine and editor behavior. Run `(cd site && blood check && blood lint && blood test)` for the template package.

## Use the library

`npm run build` creates a standalone `dist/gridstack-all.js` with embedded Wasm plus `dist/gridstack.css`. The JavaScript global is available synchronously.

```html
<link rel="stylesheet" href="dist/gridstack.css">
<div class="grid-stack"></div>
<script src="dist/gridstack-all.js"></script>
<script>
  const grid = GridStack.init({
    column: 12, cellHeight: 72, margin: 6,
    columnOpts: {breakpoints: [{w: 600, c: 1}, {w: 900, c: 6}]}
  });
  const a = grid.addWidget({id: 'a', x: 0, y: 0, w: 4, h: 2, content: 'Drag me'});
  grid.addWidget({id: 'b', w: 4, h: 2, content: 'Resize me'});
  grid.on('change added removed', () => console.log(grid.save()));
  grid.update(a, {minW: 2, maxW: 8});
</script>
```

For ES modules, use `import {GridStack, GridStackEngine} from './gridstack.js'` with `web/gridstack.css`, `web/engine.js`, `web/wasm.js`, `web/viewport.js` and `web/hemogrid.wasm` served alongside the module. Serve the binary with the `application/wasm` MIME type. Default widget content is plain text. Supply `renderCB(element, node)` for custom DOM content. The demo uses widget type names in `content`, so its exported JSON needs the renderer in `web/widgets.js` to recreate the charts.

### Distribution

Run `npm run package` to bundle the checked-in Wasm and browser code into a dependency-free npm tarball. The versioned archives in `web/` are served directly from hemogrid.dev. Keep old versions available for lockfiles. The publish script checks the selected archive against the root package.json and copies it to /latest.tgz. Cloudflare redirects GET and HEAD requests to the apex root with an npm/ user agent or a pacote-req-type header of tarball to that alias with HTTP 302. Browsers and link previews still receive the homepage. Before releasing changed code, bump the package version, update the version in the docs and installation instructions, regenerate the pages and commit the new archive. Run `npm run check-install` to install into a fresh browser project and exercise the guide’s snippets. Use `npm run check-install -- --live` after deployment.

### Implementation

- [engine/grid.blood](engine/grid.blood) handles constraints, first-fit placement, locks, swaps, collision chains, row limits and top, float, list and compact packing. It scales coordinates for column changes. Transactions that exceed the row limit are rejected before committing any geometry.
- [engine/bridge.blood](engine/bridge.blood) exports layout, collision, pointer snapping and drop coordinate functions. Records contain ten signed 32-bit words in the order `x y w h minW minH maxW maxH locked autoPosition`. A successful solve writes back the first four fields and returns the row count. Failure returns −1.
- [web/engine.js](web/engine.js) manages Wasm memory and maps records back to widget objects. [web/gridstack.js](web/gridstack.js) provides DOM mounting, pointer events, responsive caches, batch changes, serialization, RTL support, sidebar drops and transfers across grids. The GridStack npm package is a development baseline. The demo and standalone build run without loading it.

This is a core port of [GridStack 14.1.2](https://github.com/gridstack/gridstack.js/tree/b253a336ddc2b446cc58fcc61c76a9063ac5f36e). It does not implement every upstream option or internal method. The solver uses deterministic priority ordering, so some overlapping inputs and complex drags can settle differently. It supports southeast resizing, numeric pixel dimensions or automatic cell height, simple nested grids, up to 256 columns and up to 5,000,000 widgets and a row bound of 2,000,000. The largest measurements use virtual packed boards. Full reflows, arbitrary layouts and materializing the entire DOM can be substantially slower and require more memory. The virtual viewport maps logical heights above 16 million pixels onto a shorter physical scroll range. Use grid.viewport.scrollForRow(row) to seek within this range. Dynamic subgrid creation on hover, automatic content sizing, additional resize handles and framework wrappers are outside the current implementation. Browser verification covers Chromium only.

## Verification

```sh
npm run build
npm test
(cd engine && blood check && blood lint && blood test --seeds 128)
npx playwright install chromium
npm run e2e
npm run diff
npm run performance
npm run preview
```

Run `npm run live` against the deployed engine and `npm run live-report` to refresh the published benchmark tables from the completed suite. Results under `benchmarks/live/` include production motion, landing, browser operations, mixed scenarios, windowing and isolated solver checks. Use a matching checkout. The live runner verifies the downloaded Wasm, sends Playwright input to the public lab and uses locally supplied comparison markup and GridStack dependencies for the API suites. Set `HEMOGRID_IP` to the current DNS A record if local resolution is stale. HTTPS certificate checks remain active.

To compare the Anarki 0.7.1 rollout with the pre-design commit, run `npm run compare-design` between `npm run live` and `npm run live-report`. This requires Git history for `69fe3d3`. The [paired motion study](benchmarks/live/REPORT.md#design-update-comparison) measures pointer tracking, frame intervals, input handling and release on the homepage, in the editor and in both five-million-widget layouts. Keep timing runs sequential. Set `BENCH_DIR` on both measurement commands to stage raw data separately from the published reports.

Run `npm run landing` for fractional-cell landings in both directions. Run `npm run scale` to exercise the last rows on a 375 px mobile viewport, and `npm run recorded` to verify every motion table with keyboard input. Local performance runs refresh the local Markdown and JSON files separately from production measurements.

Run `npm run motion`, `npm run motion -- --mixed`, `npm run motion -- --sustained` and `npm run motion-report` to refresh the recorded motion data and report. `npm run lanes` compares packed edits with the full solver. `npm run glide` checks gesture easing, interruption, cancellation and reduced motion.

The performance command runs the isolated solver, browser operations, mixed layouts, pointer traces, occupied-cell swaps, scrolling checks and original benchmark serially, then refreshes the report. Use `npm run quick` for a single-cycle browser smoke test. `npm run diff` checks indexed edits against full solves. On this workspace `node tests/solver.mjs --diff` also compares randomized transactions with the previous Wasm module in `.reference/initial`.

The local E2E suite checks real mouse gestures, cancellation, layout invariants, row limits, DOM events, cross-grid transfer, serialization, persistence, mobile edits and desktop restoration. Preview screenshots go in `.cache/`. See [benchmark timings and methodology](benchmarks/README.md) and [raw samples](benchmarks/results.json). Local browser commands launch a temporary server unless HEMOGRID_LIVE is set to 1.

### Upstream compatibility

The separate compatibility runner needs the upstream checkout. Skip the first three commands if the pinned checkout is already in `.reference/gridstack`.

```sh
git init .reference/gridstack
git -C .reference/gridstack fetch --depth 1 https://github.com/gridstack/gridstack.js.git b253a336ddc2b446cc58fcc61c76a9063ac5f36e
git -C .reference/gridstack checkout --detach FETCH_HEAD
npm run upstream
npm run upstream -- --baseline -g 'drag and drop within grid'
npm run upstream -- --capture-log
```

The unchanged suite passes 26 of 27 tests. The remaining [drag assertion](https://github.com/gridstack/gridstack.js/blob/b253a336ddc2b446cc58fcc61c76a9063ac5f36e/e2e/gridstack-e2e.spec.ts#L80-L85) fails on the published GridStack build as well. The [fixture](https://github.com/gridstack/gridstack.js/blob/b253a336ddc2b446cc58fcc61c76a9063ac5f36e/e2e/fixtures/gridstack-with-height.html#L79-L132) logs drag events through `console.log` while it only records warnings and errors. The optional `--capture-log` flag records those messages in the served fixture. All 27 tests pass with that instrumentation. The runner leaves the original checkout and assertions untouched.

See [LICENSE](LICENSE) for GridStack's MIT notice.

### Link previews

Run `npm run share` after identity changes. It renders [the wide link card](web/hemogrid-grid-v2.png) and [the square thumbnail](web/hemogrid-square.png) from the public grid demo and generates the browser, touch and manifest icons. Use fresh media URLs when changing cached artwork. Keep the previous card available for existing links.

`npm test` checks the pinned assets, authored sources and the four page heads before the engine suite. `npm run design` also compares browser styles against the installed templates, exercises interaction states and checks the public images. Run `npm run check-share -- --live` after deployment to check anonymous HTTPS responses, icon sizes, safe areas and six preview crawlers.

# Hemogrid production motion and memory

[Live lab](https://hemogrid.dev/performance.html#motion) · [API, solver and interaction results](STUDY.md) · [Original E2E protocol](README.md)

Apple M5 Pro · Chromium 153.0.8010.12 · 1440 × 1000 · Playwright mouse input

The production run on 0c44e2d recorded 198 gestures and 7,128 pointer moves. 0 of 7,146 animation callback intervals exceeded 25 ms. All gestures passed input-count, final geometry, bounds and overlap checks. Each size also mounted its last widget.

## Design update comparison

Each pair shows the [previous design](https://github.com/AnarkiDev/hemogrid.dev/commit/69fe3d3ac5726d6813a108c7e9d447879b49dcdf) followed by production 0c44e2d. Both ran in the same Chromium session. Playwright served the archived files locally for the previous design and fetched the current pages over HTTPS. The order alternated across 4 trials per action and version. Each trial used a fresh page and 36 mouse moves. Final widget geometry matched across each pair. [Raw samples](design-motion.json)

| Page | Action | FPS | p95 gap ms | p95 input ms | Median release ms | Max offset px | Gaps over 25 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | drag | 60.66 → 60.06 | 17.40 → 17.50 | 0.40 → 0.30 | 0.75 → 0.90 | 0.06 → 0.06 | 0 → 0 |
| Home | reorder | 60.10 → 60.07 | 17.30 → 17.30 | 0.30 → 0.30 | 0.75 → 0.60 | 0.06 → 0.06 | 0 → 0 |
| Home | resize | 60.10 → 60.15 | 17.50 → 17.20 | 0.10 → 0.10 | 0.40 → 0.40 | 0.06 → 0.06 | 0 → 0 |
| Editor | drag | 60.07 → 60.08 | 17.00 → 17.20 | 0.20 → 0.20 | 0.70 → 0.65 | 0.00 → 0.00 | 0 → 0 |
| Editor | reorder | 60.06 → 60.05 | 17.20 → 17.20 | 0.20 → 0.20 | 0.65 → 0.70 | 0.00 → 0.00 | 0 → 0 |
| Editor | resize | 60.03 → 60.07 | 17.40 → 17.40 | 0.10 → 0.10 | 0.65 → 0.50 | 0.01 → 0.01 | 0 → 0 |
| Uniform 5M | drag | 60.08 → 60.12 | 17.60 → 17.50 | 0.30 → 0.30 | 1.05 → 1.10 | 0.00 → 0.00 | 0 → 0 |
| Uniform 5M | reorder | 60.10 → 60.16 | 17.30 → 17.50 | 0.30 → 0.30 | 0.95 → 1.55 | 0.00 → 0.00 | 0 → 0 |
| Uniform 5M | resize | 60.06 → 60.13 | 17.30 → 17.30 | 0.40 → 0.40 | 3.60 → 3.45 | 0.01 → 0.01 | 0 → 0 |
| Mixed 5M | drag | 60.11 → 60.17 | 17.70 → 18.10 | 0.40 → 0.60 | 1.80 → 1.95 | 0.00 → 0.00 | 0 → 0 |
| Mixed 5M | reorder | 60.12 → 60.11 | 17.70 → 17.90 | 0.50 → 0.50 | 2.30 → 2.25 | 0.00 → 0.00 | 1 → 0 |
| Mixed 5M | resize | 60.10 → 60.11 | 17.70 → 17.40 | 0.40 → 0.30 | 2.90 → 2.90 | 0.01 → 0.01 | 0 → 0 |

Offset is the largest absolute difference between horizontal pointer travel and the grabbed tile’s horizontal movement or width change on sampled frames during input. It measures tracking of delivered events. Display latency and the separate easing interval are outside this metric. Small differences between runs are sensitive to browser scheduling.

| Median 5M reload | Previous ms | Current ms |
| --- | ---: | ---: |
| Uniform 5M | 928.90 | 933.00 |
| Mixed 5M | 981.00 | 972.00 |

Reload covers the synchronous transition from the default grid to five million records. The mixed test scrolls halfway down after the timed load. These paired trials are additional to the main suite. Reproduce with npm run compare-design after npm run live, then regenerate this report with npm run live-report.

## Five million widgets

Times are milliseconds. Input p95 covers synchronous pointer movement. Release is the median synchronous pointerup time. Late counts callback intervals over 25 ms. FPS is callback cadence through the first frame after release.

| Layout | Widgets | Action | FPS | p95 gap | Worst gap | Late / gaps | p95 input | Release | Max release | Mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 5,000,000 | Drag | 60.12 | 17.40 | 17.60 | 0 / 108 | 0.20 | 0.80 | 0.90 | 192 |
| Uniform | 5,000,000 | Reorder | 60.12 | 17.00 | 17.40 | 0 / 108 | 0.20 | 0.60 | 0.70 | 192 |
| Uniform | 5,000,000 | Resize | 60.09 | 17.50 | 18.00 | 0 / 108 | 0.40 | 3.40 | 8.30 | 185 |
| Mixed | 5,000,000 | Drag | 60.16 | 18.10 | 19.00 | 0 / 112 | 0.70 | 2.80 | 4.60 | 240 |
| Mixed | 5,000,000 | Reorder | 60.13 | 17.50 | 18.10 | 0 / 108 | 0.30 | 1.50 | 2.20 | 240 |
| Mixed | 5,000,000 | Resize | 60.08 | 17.20 | 17.30 | 0 / 108 | 0.30 | 2.70 | 3.10 | 233 |
| Repeated | 5,000,000 | Drag | 60.12 | 17.60 | 17.90 | 0 / 216 | 0.20 | 0.95 | 1.30 | 192 |
| Repeated | 5,000,000 | Reorder | 60.14 | 17.70 | 21.70 | 0 / 218 | 0.30 | 0.75 | 1.40 | 192 |
| Repeated | 5,000,000 | Resize | 60.07 | 17.90 | 20.80 | 0 / 216 | 0.40 | 3.40 | 15.00 | 192 |

## Matched release times at one million widgets

The first public release (4516043) rewrote each affected row during a resize. The optimized engine (0c44e2d) groups shifts, updates only the two occupied swap positions and avoids inherited style changes across the page. These measurements include event handling, layout reads and starting the landing animation.

| Layout | Action | Before ms | After ms | Before / after |
| --- | ---: | ---: | ---: | ---: |
| Uniform | Drag | 3.00 | 0.80 | 3.75× |
| Uniform | Reorder | 2.90 | 0.80 | 3.63× |
| Uniform | Resize | 7.80 | 1.70 | 4.59× |
| Mixed | Drag | 4.80 | 1.80 | 2.67× |
| Mixed | Reorder | 4.60 | 1.60 | 2.88× |
| Mixed | Resize | 5.60 | 2.00 | 2.80× |
| Repeated | Drag | 3.50 | 0.80 | 4.38× |
| Repeated | Reorder | 3.30 | 0.65 | 5.08× |
| Repeated | Resize | 7.30 | 2.25 | 3.24× |

## Other sizes

| Layout | Widgets | Action | FPS | p95 gap | Worst gap | Late / gaps | p95 input | Release | Max release | Mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 100,000 | Drag | 60.71 | 17.00 | 17.40 | 0 / 109 | 0.20 | 0.70 | 1.10 | 192 |
| Uniform | 100,000 | Reorder | 60.09 | 16.90 | 17.10 | 0 / 108 | 0.20 | 0.70 | 0.70 | 192 |
| Uniform | 100,000 | Resize | 60.08 | 17.10 | 17.60 | 0 / 108 | 0.30 | 1.60 | 2.20 | 185 |
| Uniform | 250,000 | Drag | 60.15 | 17.80 | 18.00 | 0 / 108 | 0.20 | 0.70 | 1.00 | 192 |
| Uniform | 250,000 | Reorder | 60.10 | 17.60 | 17.80 | 0 / 108 | 0.20 | 0.60 | 0.80 | 192 |
| Uniform | 250,000 | Resize | 60.20 | 17.60 | 18.10 | 0 / 110 | 0.30 | 1.70 | 1.90 | 185 |
| Uniform | 500,000 | Drag | 60.11 | 17.00 | 17.40 | 0 / 108 | 0.20 | 0.70 | 1.10 | 192 |
| Uniform | 500,000 | Reorder | 60.13 | 17.10 | 18.10 | 0 / 108 | 0.30 | 0.70 | 1.20 | 192 |
| Uniform | 500,000 | Resize | 60.08 | 17.10 | 17.70 | 0 / 108 | 0.30 | 1.70 | 2.40 | 185 |
| Uniform | 1,000,000 | Drag | 60.10 | 17.40 | 17.70 | 0 / 108 | 0.20 | 0.80 | 1.00 | 192 |
| Uniform | 1,000,000 | Reorder | 60.11 | 17.50 | 17.70 | 0 / 109 | 0.20 | 0.80 | 1.00 | 192 |
| Uniform | 1,000,000 | Resize | 60.96 | 17.50 | 18.20 | 0 / 110 | 0.30 | 1.70 | 2.10 | 185 |
| Uniform | 2,000,000 | Drag | 60.11 | 17.00 | 17.00 | 0 / 108 | 0.20 | 0.70 | 1.10 | 192 |
| Uniform | 2,000,000 | Reorder | 60.02 | 17.00 | 18.80 | 0 / 110 | 0.20 | 0.60 | 0.60 | 192 |
| Uniform | 2,000,000 | Resize | 60.09 | 17.10 | 20.90 | 0 / 108 | 0.30 | 2.30 | 2.30 | 185 |
| Uniform | 3,000,000 | Drag | 60.12 | 17.50 | 17.70 | 0 / 108 | 0.20 | 1.00 | 1.20 | 192 |
| Uniform | 3,000,000 | Reorder | 60.06 | 17.40 | 18.00 | 0 / 108 | 0.30 | 0.70 | 0.80 | 192 |
| Uniform | 3,000,000 | Resize | 60.38 | 17.50 | 22.90 | 0 / 109 | 0.30 | 2.40 | 2.70 | 185 |
| Mixed | 100,000 | Drag | 60.97 | 17.70 | 18.30 | 0 / 109 | 0.40 | 1.80 | 2.60 | 240 |
| Mixed | 100,000 | Reorder | 60.13 | 17.40 | 17.80 | 0 / 108 | 0.40 | 1.60 | 2.10 | 240 |
| Mixed | 100,000 | Resize | 60.09 | 17.10 | 17.30 | 0 / 108 | 0.30 | 1.70 | 2.00 | 233 |
| Mixed | 1,000,000 | Drag | 60.19 | 17.80 | 18.40 | 0 / 108 | 0.40 | 1.80 | 2.20 | 240 |
| Mixed | 1,000,000 | Reorder | 60.11 | 17.60 | 18.00 | 0 / 108 | 0.40 | 1.60 | 1.70 | 240 |
| Mixed | 1,000,000 | Resize | 60.08 | 17.20 | 17.60 | 0 / 108 | 0.30 | 2.00 | 2.20 | 233 |
| Mixed | 2,000,000 | Drag | 60.19 | 18.10 | 19.00 | 0 / 108 | 0.40 | 2.30 | 2.90 | 240 |
| Mixed | 2,000,000 | Reorder | 60.13 | 17.90 | 18.50 | 0 / 108 | 0.40 | 1.40 | 1.50 | 240 |
| Mixed | 2,000,000 | Resize | 60.08 | 17.40 | 18.30 | 0 / 108 | 0.40 | 2.70 | 3.50 | 233 |
| Mixed | 3,000,000 | Drag | 60.15 | 17.90 | 18.40 | 0 / 108 | 0.50 | 1.90 | 2.00 | 240 |
| Mixed | 3,000,000 | Reorder | 60.16 | 18.10 | 18.70 | 0 / 108 | 0.50 | 1.80 | 1.90 | 240 |
| Mixed | 3,000,000 | Resize | 60.15 | 17.60 | 21.70 | 0 / 108 | 0.30 | 2.20 | 2.50 | 233 |
| Repeated | 500,000 | Drag | 60.42 | 17.10 | 18.20 | 0 / 217 | 0.20 | 0.75 | 4.00 | 192 |
| Repeated | 500,000 | Reorder | 60.12 | 17.10 | 17.30 | 0 / 216 | 0.30 | 0.65 | 0.90 | 192 |
| Repeated | 500,000 | Resize | 60.08 | 17.20 | 22.60 | 0 / 216 | 0.30 | 1.95 | 3.10 | 192 |
| Repeated | 1,000,000 | Drag | 60.11 | 17.10 | 19.30 | 0 / 216 | 0.20 | 0.80 | 1.10 | 192 |
| Repeated | 1,000,000 | Reorder | 60.11 | 17.10 | 17.60 | 0 / 216 | 0.20 | 0.65 | 0.80 | 192 |
| Repeated | 1,000,000 | Resize | 60.08 | 17.20 | 21.40 | 0 / 216 | 0.30 | 2.25 | 5.50 | 192 |
| Repeated | 2,000,000 | Drag | 60.14 | 17.10 | 17.30 | 0 / 216 | 0.30 | 0.90 | 1.00 | 192 |
| Repeated | 2,000,000 | Reorder | 60.12 | 17.50 | 21.00 | 0 / 217 | 0.30 | 0.70 | 0.80 | 192 |
| Repeated | 2,000,000 | Resize | 60.08 | 17.60 | 18.50 | 0 / 216 | 0.30 | 2.40 | 3.10 | 192 |
| Repeated | 3,000,000 | Drag | 60.13 | 17.40 | 17.80 | 0 / 216 | 0.20 | 0.70 | 1.30 | 192 |
| Repeated | 3,000,000 | Reorder | 60.11 | 17.50 | 18.40 | 0 / 216 | 0.30 | 0.70 | 0.80 | 192 |
| Repeated | 3,000,000 | Resize | 60.15 | 17.60 | 18.20 | 0 / 216 | 0.40 | 2.75 | 3.40 | 192 |

## First public release (4516043)

| Layout | Widgets | Action | FPS | p95 gap | Worst gap | Late / gaps | p95 input | Release | Max release | Mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 1,000,000 | Drag | 61.10 | 17.10 | 17.50 | 0 / 109 | 0.20 | 3.00 | 4.10 | 192 |
| Uniform | 1,000,000 | Reorder | 60.34 | 17.10 | 20.90 | 0 / 110 | 0.20 | 2.90 | 3.20 | 192 |
| Uniform | 1,000,000 | Resize | 60.43 | 17.40 | 18.60 | 0 / 109 | 0.30 | 7.80 | 8.90 | 185 |
| Mixed | 1,000,000 | Drag | 61.20 | 17.50 | 18.30 | 0 / 109 | 0.30 | 4.80 | 5.80 | 240 |
| Mixed | 1,000,000 | Reorder | 60.51 | 17.50 | 17.80 | 0 / 108 | 0.30 | 4.60 | 4.80 | 240 |
| Mixed | 1,000,000 | Resize | 60.33 | 17.40 | 18.30 | 0 / 108 | 0.30 | 5.60 | 9.80 | 233 |
| Repeated | 1,000,000 | Drag | 60.70 | 17.50 | 18.20 | 0 / 217 | 0.20 | 3.50 | 6.80 | 192 |
| Repeated | 1,000,000 | Reorder | 60.41 | 17.60 | 17.90 | 0 / 216 | 0.20 | 3.30 | 3.70 | 192 |
| Repeated | 1,000,000 | Resize | 60.29 | 17.60 | 20.20 | 0 / 216 | 0.30 | 7.30 | 9.40 | 192 |

## Fully mounted and windowed grids

This separate [eight-step interaction test](interactions.json) moves the mouse by 80 pixels. Times include automation pacing. The same [test on 4516043](before/interactions.json) provides the reference. Fully mounting 10,000 widgets still incurs significant browser style and layout costs.

| 10,000 widgets | Gesture | Before ms | After ms | Before release p95 | After release p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fully mounted | Drag | 497.49 | 323.57 | 51.00 | 17.29 |
| Fully mounted | Resize | 480.96 | 302.43 | 46.95 | 16.97 |
| Windowed | Drag | 149.47 | 149.64 | 16.38 | 15.25 |
| Windowed | Resize | 149.22 | 149.57 | 15.03 | 13.00 |

## Memory and grid creation

Reload includes clearing the board, generating records, layout and a synchronous browser layout read. The table shows the median for fresh grids and a single observation for repeated trials. Each page initially loads 100,000 widgets. Memory snapshots follow explicit garbage collection after the requested load and again after the final jump. The DOM count includes the whole page and retained detached nodes.

| Layout | Widgets | Reload ms | Page DOM | JS MiB | JS after jump MiB | Embedder MiB | Wasm MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 100,000 | 21.80 | 1,801 | 9.19 | 9.54 | 3.95 | 1.38 |
| Uniform | 250,000 | 45.70 | 1,801 | 19.53 | 19.83 | 4.47 | 1.38 |
| Uniform | 500,000 | 94.80 | 1,801 | 37.05 | 37.38 | 4.31 | 1.38 |
| Uniform | 1,000,000 | 179.80 | 1,801 | 72.43 | 72.76 | 4.34 | 1.38 |
| Uniform | 2,000,000 | 374.60 | 1,801 | 139.98 | 140.31 | 4.50 | 1.38 |
| Uniform | 3,000,000 | 596.80 | 1,801 | 208.85 | 209.17 | 4.47 | 1.38 |
| Uniform | 5,000,000 | 1025.50 | 1,801 | 353.46 | 353.76 | 4.31 | 1.38 |
| Uniform before | 1,000,000 | 108.10 | 1,671 | 64.65 | 64.98 | 3.91 | 1.38 |
| Mixed | 100,000 | 28.90 | 2,681 | 9.16 | 9.53 | 5.03 | 1.38 |
| Mixed | 1,000,000 | 210.80 | 2,681 | 71.60 | 71.93 | 5.25 | 1.38 |
| Mixed | 2,000,000 | 492.60 | 2,681 | 142.00 | 142.33 | 5.26 | 1.38 |
| Mixed | 3,000,000 | 613.30 | 2,681 | 211.85 | 212.18 | 5.28 | 1.38 |
| Mixed | 5,000,000 | 1070.40 | 2,681 | 349.09 | 349.42 | 5.33 | 1.38 |
| Mixed before | 1,000,000 | 116.60 | 2,551 | 63.82 | 64.13 | 4.65 | 1.38 |
| Repeated | 500,000 | 91.60 | 1,801 | 37.03 | 37.43 | 4.36 | 1.38 |
| Repeated | 1,000,000 | 227.10 | 1,801 | 72.43 | 72.80 | 4.41 | 1.38 |
| Repeated | 2,000,000 | 419.10 | 1,801 | 139.99 | 140.38 | 4.33 | 1.38 |
| Repeated | 3,000,000 | 607.40 | 1,801 | 208.85 | 209.24 | 4.56 | 1.38 |
| Repeated | 5,000,000 | 1231.70 | 1,801 | 353.44 | 353.85 | 4.39 | 1.38 |
| Repeated before | 1,000,000 | 117.10 | 1,671 | 64.64 | 65.04 | 3.94 | 1.38 |

JS heap, embedder heap and Wasm capacity can overlap. They exclude GPU usage and parts of the process. Peak allocations and a traversal of every row are outside this test. Each virtual grid stores all widget records in memory and creates elements on demand. Accessing all elements, listening to full change lists or editing distant irregular regions can incur work proportional to the board size.

### Repeated reload and cleanup

A [separate memory run](retained.json) reloads a full five-million-widget grid before each resize. It waits for the animations to finish and collects garbage at each checkpoint.

| Step | JS MiB | Embedder MiB | Page DOM |
| --- | ---: | ---: | ---: |
| Default 100k | 9.14 | 3.93 | 1,797 |
| 5M loaded | 353.45 | 3.97 | 1,808 |
| 5M resize 1 | 353.60 | 3.99 | 1,809 |
| 5M resize 2 | 353.66 | 3.95 | 1,809 |
| 5M resize 3 | 353.69 | 3.98 | 1,809 |
| 5M resize 4 | 353.69 | 3.96 | 1,809 |
| 5M end | 353.73 | 3.52 | 2,309 |
| Back to 100k | 9.47 | 4.04 | 1,822 |
| Cleared | 2.46 | 1.41 | 862 |

The [previous memory check](pilot/6342f0b/retained.json) retained 104.37 MiB after clearing the board. A Chromium heap snapshot traced the retained records to a cached per-event property getter. A shared getter on the event prototype now reads instance fields. Code holding a change event can still read its affected widgets after subsequent edits.

## Landing after release

The [landing probe](landing.json) releases the pointer 28% of a cell short, then samples widget position or dimensions until the 200 ms Anarki transition finishes. Each row covers three round trips with alternating directions. Reverse travel measures the largest movement away from the destination in a single frame. Drift measures movement of the top edge during resizing.

| Layout | Widgets | Action | p95 gap | Worst gap | Late / gaps | Reverse px | Drift px |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 1,000,000 | drag | 17.50 | 17.90 | 0 / 81 | 0.00 | — |
| Uniform | 1,000,000 | reorder | 17.50 | 17.60 | 0 / 83 | 0.00 | — |
| Uniform | 1,000,000 | resize | 17.50 | 17.80 | 0 / 81 | 0.00 | 0.00 |
| Uniform | 5,000,000 | drag | 17.40 | 17.50 | 0 / 82 | 0.00 | — |
| Uniform | 5,000,000 | reorder | 17.50 | 18.00 | 0 / 81 | 0.00 | — |
| Uniform | 5,000,000 | resize | 17.70 | 17.80 | 0 / 79 | 0.00 | 0.00 |
| Mixed | 5,000,000 | drag | 17.70 | 18.20 | 0 / 83 | 0.23 | — |
| Mixed | 5,000,000 | reorder | 17.50 | 18.00 | 0 / 80 | 0.23 | — |
| Mixed | 5,000,000 | resize | 17.40 | 17.80 | 0 / 80 | 0.00 | 0.00 |

## Separate drag diagnostic

The [diagnostic run](motion-diagnostic.json) measured 15 fresh drags at 1,000,000 widgets with Chromium long animation frame observation. It recorded 60.21 FPS, a p95 gap of 17.40 ms, a worst gap of 17.80 ms and 0 gaps over 25 ms. Chromium reported 0 long animation frames overlapping input. These trials are separate from the main motion counts.

## Protocol

- The browser navigated directly to the production lab over HTTPS. Only DNS resolution was overridden when necessary. The separate API comparison suites use locally supplied test markup and reference bundles with production Hemogrid assets.
- Each gesture uses a mouse press, 36 sequential moves and release. A drag swaps cells across six columns. Reorder crosses four rows. Resize grows by three columns and one row. Uniform and mixed runs reload before each of three trials per action. Mixed starts halfway down a 12-column board with every fifth widget two columns wide. Repeated uses one board for three round trips per action. Each trial is followed by a full-board audit outside the timer.
- Callback intervals use performance.now() from the first animation callback after press to the first after release. Short traces can exceed 60 FPS. This measures callback timing, excluding the rest of the landing animation. It cannot establish physical display rate or input-to-photon latency. The separate glide test checks easing, interruption, cancellation and reduced motion.
- A [pilot on 26750d1](pilot/motion-sustained.json) recorded a 143.5 ms interval during a five-million-widget reorder. The final pass removed page-wide drag style invalidation and reused the harness audit buffer. The isolated pause cannot be attributed conclusively to a single cause.
- Run npm run build, npm run live and npm run live-report from a checkout matching the deployment. Set HEMOGRID_IP to a published A record only if local DNS is stale. HTTPS certificate verification stays enabled.

[Uniform](motion.json) · [Uniform before](before/motion.json) · [Mixed](motion-mixed.json) · [Mixed before](before/motion-mixed.json) · [Repeated](motion-sustained.json) · [Repeated before](before/motion-sustained.json)

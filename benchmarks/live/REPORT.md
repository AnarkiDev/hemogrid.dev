# Hemogrid production motion and memory

[Live lab](https://hemogrid.dev/performance.html#motion) · [API, solver and interaction results](STUDY.md) · [Original E2E protocol](README.md)

Apple M5 Pro · Chromium 153.0.8010.12 · 1440 × 1000 · Playwright mouse input

The production run on 2b91ec9 recorded 198 gestures and 7,128 pointer moves. 6 of 7,159 animation callback intervals exceeded 25 ms. All gestures passed input-count, final geometry, bounds and overlap checks. Each size also mounted its last widget.

## Five million widgets

Times are milliseconds. Input p95 covers synchronous pointer movement. Release is the median synchronous pointerup time. Late counts callback intervals over 25 ms. FPS is callback cadence through the first frame after release.

| Layout | Widgets | Action | FPS | p95 gap | Worst gap | Late / gaps | p95 input | Release | Max release | Mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 5,000,000 | Drag | 60.10 | 17.70 | 19.80 | 0 / 108 | 0.20 | 1.20 | 1.30 | 192 |
| Uniform | 5,000,000 | Reorder | 60.09 | 17.30 | 18.90 | 0 / 108 | 0.20 | 0.80 | 1.00 | 192 |
| Uniform | 5,000,000 | Resize | 60.12 | 17.30 | 18.20 | 0 / 108 | 0.30 | 4.30 | 4.40 | 185 |
| Mixed | 5,000,000 | Drag | 60.15 | 17.60 | 17.80 | 0 / 108 | 0.30 | 1.80 | 1.90 | 240 |
| Mixed | 5,000,000 | Reorder | 60.11 | 17.40 | 18.40 | 0 / 108 | 0.30 | 1.70 | 1.70 | 240 |
| Mixed | 5,000,000 | Resize | 60.10 | 17.20 | 17.40 | 0 / 108 | 0.30 | 2.50 | 2.70 | 233 |
| Repeated | 5,000,000 | Drag | 60.92 | 17.30 | 24.30 | 0 / 217 | 0.20 | 0.95 | 1.20 | 192 |
| Repeated | 5,000,000 | Reorder | 60.94 | 17.50 | 21.20 | 0 / 217 | 0.30 | 0.85 | 1.20 | 192 |
| Repeated | 5,000,000 | Resize | 60.95 | 17.70 | 18.70 | 0 / 217 | 0.40 | 2.80 | 10.30 | 192 |

## Matched release times at one million widgets

The first public release (4516043) rewrote each affected row during a resize. The optimized engine (2b91ec9) groups shifts, updates only the two occupied swap positions and avoids inherited style changes across the page. These measurements include event handling, layout reads and starting the landing animation.

| Layout | Action | Before ms | After ms | Before / after |
| --- | ---: | ---: | ---: | ---: |
| Uniform | Drag | 3.00 | 0.80 | 3.75× |
| Uniform | Reorder | 2.90 | 0.60 | 4.83× |
| Uniform | Resize | 7.80 | 2.30 | 3.39× |
| Mixed | Drag | 4.80 | 1.90 | 2.53× |
| Mixed | Reorder | 4.60 | 1.90 | 2.42× |
| Mixed | Resize | 5.60 | 2.50 | 2.24× |
| Repeated | Drag | 3.50 | 0.90 | 3.89× |
| Repeated | Reorder | 3.30 | 0.90 | 3.67× |
| Repeated | Resize | 7.30 | 3.30 | 2.21× |

## Other sizes

| Layout | Widgets | Action | FPS | p95 gap | Worst gap | Late / gaps | p95 input | Release | Max release | Mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 100,000 | Drag | 60.72 | 17.50 | 18.20 | 0 / 109 | 0.20 | 0.90 | 1.40 | 192 |
| Uniform | 100,000 | Reorder | 60.12 | 17.40 | 18.70 | 0 / 108 | 0.20 | 0.60 | 0.70 | 192 |
| Uniform | 100,000 | Resize | 60.12 | 17.60 | 17.80 | 0 / 108 | 0.40 | 1.80 | 2.00 | 185 |
| Uniform | 250,000 | Drag | 60.10 | 18.00 | 19.20 | 0 / 108 | 0.20 | 0.90 | 1.50 | 192 |
| Uniform | 250,000 | Reorder | 60.04 | 18.00 | 19.50 | 0 / 109 | 0.30 | 0.80 | 0.90 | 192 |
| Uniform | 250,000 | Resize | 60.10 | 17.60 | 18.90 | 0 / 108 | 0.40 | 2.50 | 2.90 | 185 |
| Uniform | 500,000 | Drag | 60.15 | 17.70 | 18.50 | 0 / 109 | 0.20 | 1.10 | 1.70 | 192 |
| Uniform | 500,000 | Reorder | 60.35 | 18.00 | 19.10 | 0 / 110 | 0.20 | 0.90 | 1.00 | 192 |
| Uniform | 500,000 | Resize | 60.32 | 17.50 | 18.10 | 0 / 109 | 0.40 | 2.40 | 2.80 | 185 |
| Uniform | 1,000,000 | Drag | 60.14 | 18.00 | 19.20 | 0 / 108 | 0.20 | 0.80 | 1.30 | 192 |
| Uniform | 1,000,000 | Reorder | 60.08 | 17.90 | 19.60 | 0 / 108 | 0.20 | 0.60 | 0.90 | 192 |
| Uniform | 1,000,000 | Resize | 60.85 | 18.00 | 18.80 | 0 / 110 | 0.30 | 2.30 | 2.50 | 185 |
| Uniform | 2,000,000 | Drag | 60.11 | 17.50 | 20.00 | 0 / 108 | 0.20 | 1.10 | 1.30 | 192 |
| Uniform | 2,000,000 | Reorder | 60.04 | 17.40 | 18.90 | 0 / 109 | 0.20 | 1.00 | 1.00 | 192 |
| Uniform | 2,000,000 | Resize | 60.07 | 17.30 | 17.60 | 0 / 108 | 0.30 | 2.50 | 2.70 | 185 |
| Uniform | 3,000,000 | Drag | 60.14 | 18.10 | 19.70 | 0 / 108 | 0.20 | 1.20 | 1.30 | 192 |
| Uniform | 3,000,000 | Reorder | 60.08 | 17.80 | 19.80 | 0 / 108 | 0.20 | 0.70 | 0.80 | 192 |
| Uniform | 3,000,000 | Resize | 60.02 | 17.50 | 18.40 | 0 / 108 | 0.30 | 4.50 | 5.20 | 185 |
| Mixed | 100,000 | Drag | 61.00 | 18.00 | 19.10 | 0 / 109 | 0.40 | 1.90 | 2.40 | 240 |
| Mixed | 100,000 | Reorder | 60.26 | 18.00 | 19.10 | 0 / 108 | 0.40 | 1.70 | 2.30 | 240 |
| Mixed | 100,000 | Resize | 60.14 | 17.60 | 19.40 | 0 / 108 | 0.30 | 2.10 | 2.30 | 233 |
| Mixed | 1,000,000 | Drag | 60.13 | 17.80 | 18.00 | 0 / 108 | 0.30 | 1.90 | 2.10 | 240 |
| Mixed | 1,000,000 | Reorder | 60.12 | 17.70 | 18.50 | 0 / 108 | 0.30 | 1.90 | 2.40 | 240 |
| Mixed | 1,000,000 | Resize | 60.09 | 17.30 | 17.50 | 0 / 108 | 0.30 | 2.50 | 2.90 | 233 |
| Mixed | 2,000,000 | Drag | 60.09 | 17.90 | 18.30 | 0 / 108 | 0.30 | 1.40 | 2.00 | 240 |
| Mixed | 2,000,000 | Reorder | 60.17 | 17.80 | 18.10 | 0 / 108 | 0.30 | 1.70 | 1.70 | 240 |
| Mixed | 2,000,000 | Resize | 60.18 | 17.70 | 18.00 | 0 / 108 | 0.40 | 2.20 | 2.70 | 233 |
| Mixed | 3,000,000 | Drag | 60.10 | 17.60 | 18.00 | 0 / 108 | 0.30 | 1.30 | 1.70 | 240 |
| Mixed | 3,000,000 | Reorder | 60.12 | 18.20 | 24.20 | 0 / 111 | 0.40 | 1.60 | 2.40 | 240 |
| Mixed | 3,000,000 | Resize | 60.10 | 17.60 | 17.90 | 0 / 108 | 0.30 | 2.30 | 2.60 | 233 |
| Repeated | 500,000 | Drag | 61.05 | 17.50 | 21.70 | 0 / 217 | 0.20 | 0.70 | 1.30 | 192 |
| Repeated | 500,000 | Reorder | 59.07 | 18.00 | 140.10 | 4 / 222 | 0.30 | 0.95 | 10.80 | 192 |
| Repeated | 500,000 | Resize | 60.83 | 17.70 | 21.60 | 0 / 216 | 0.40 | 2.30 | 6.30 | 192 |
| Repeated | 1,000,000 | Drag | 60.77 | 17.70 | 26.50 | 1 / 219 | 0.20 | 0.90 | 1.60 | 192 |
| Repeated | 1,000,000 | Reorder | 60.91 | 17.50 | 19.40 | 0 / 217 | 0.20 | 0.90 | 2.30 | 192 |
| Repeated | 1,000,000 | Resize | 60.81 | 17.80 | 23.30 | 0 / 217 | 0.40 | 3.30 | 4.50 | 192 |
| Repeated | 2,000,000 | Drag | 60.84 | 17.60 | 18.10 | 0 / 216 | 0.20 | 0.80 | 1.20 | 192 |
| Repeated | 2,000,000 | Reorder | 60.90 | 17.80 | 45.90 | 1 / 218 | 0.20 | 0.70 | 0.90 | 192 |
| Repeated | 2,000,000 | Resize | 60.80 | 17.70 | 18.10 | 0 / 216 | 0.40 | 2.30 | 9.20 | 192 |
| Repeated | 3,000,000 | Drag | 60.76 | 17.60 | 22.00 | 0 / 217 | 0.20 | 0.80 | 1.20 | 192 |
| Repeated | 3,000,000 | Reorder | 60.85 | 17.60 | 17.90 | 0 / 216 | 0.20 | 0.70 | 1.60 | 192 |
| Repeated | 3,000,000 | Resize | 60.79 | 17.60 | 18.30 | 0 / 216 | 0.30 | 2.65 | 4.60 | 192 |

## Previous release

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
| Fully mounted | Drag | 497.49 | 349.54 | 51.00 | 28.07 |
| Fully mounted | Resize | 480.96 | 351.52 | 46.95 | 19.73 |
| Windowed | Drag | 149.47 | 149.96 | 16.38 | 16.06 |
| Windowed | Resize | 149.22 | 149.40 | 15.03 | 16.01 |

## Memory and grid creation

Reload includes clearing the board, generating records, layout and a synchronous browser layout read. The table shows the median for fresh grids and a single observation for repeated trials. Each page initially loads 100,000 widgets. Memory snapshots follow explicit garbage collection after the requested load and again after the final jump. The DOM count includes the whole page and retained detached nodes.

| Layout | Widgets | Reload ms | Page DOM | JS MiB | JS after jump MiB | Embedder MiB | Wasm MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 100,000 | 23.40 | 1,695 | 9.16 | 9.51 | 3.81 | 1.38 |
| Uniform | 250,000 | 47.90 | 1,695 | 19.49 | 19.80 | 3.99 | 1.38 |
| Uniform | 500,000 | 83.70 | 1,695 | 37.02 | 37.34 | 4.04 | 1.38 |
| Uniform | 1,000,000 | 176.20 | 1,695 | 72.40 | 72.73 | 3.99 | 1.38 |
| Uniform | 2,000,000 | 348.50 | 1,695 | 139.96 | 140.28 | 4.02 | 1.38 |
| Uniform | 3,000,000 | 545.30 | 1,695 | 208.82 | 209.15 | 4.00 | 1.38 |
| Uniform | 5,000,000 | 1031.50 | 1,695 | 353.43 | 353.77 | 4.15 | 1.38 |
| Uniform before | 1,000,000 | 108.10 | 1,671 | 64.65 | 64.98 | 3.91 | 1.38 |
| Mixed | 100,000 | 24.80 | 2,575 | 9.13 | 9.49 | 4.62 | 1.38 |
| Mixed | 1,000,000 | 180.40 | 2,575 | 71.57 | 71.90 | 4.82 | 1.38 |
| Mixed | 2,000,000 | 400.10 | 2,575 | 141.97 | 142.30 | 4.81 | 1.38 |
| Mixed | 3,000,000 | 570.90 | 2,575 | 211.82 | 212.15 | 4.95 | 1.38 |
| Mixed | 5,000,000 | 977.50 | 2,575 | 349.06 | 349.38 | 5.12 | 1.38 |
| Mixed before | 1,000,000 | 116.60 | 2,551 | 63.82 | 64.13 | 4.65 | 1.38 |
| Repeated | 500,000 | 85.00 | 1,695 | 37.00 | 37.42 | 4.02 | 1.38 |
| Repeated | 1,000,000 | 212.00 | 1,695 | 72.40 | 72.82 | 4.11 | 1.38 |
| Repeated | 2,000,000 | 385.80 | 1,695 | 139.96 | 140.35 | 4.16 | 1.38 |
| Repeated | 3,000,000 | 553.00 | 1,695 | 208.82 | 209.23 | 4.06 | 1.38 |
| Repeated | 5,000,000 | 925.80 | 1,695 | 353.42 | 353.81 | 4.01 | 1.38 |
| Repeated before | 1,000,000 | 117.10 | 1,671 | 64.64 | 65.04 | 3.94 | 1.38 |

JS heap, embedder heap and Wasm capacity can overlap. They exclude GPU usage and parts of the process. Peak allocations and a traversal of every row are outside this test. Each virtual grid stores all widget records in memory and creates elements on demand. Accessing all elements, listening to full change lists or editing distant irregular regions can incur work proportional to the board size.

### Repeated reload and cleanup

A [separate memory run](retained.json) reloads a full five-million-widget grid before each resize. It waits for the animations to finish and collects garbage at each checkpoint.

| Step | JS MiB | Embedder MiB | Page DOM |
| --- | ---: | ---: | ---: |
| Default 100k | 9.10 | 3.59 | 1,691 |
| 5M loaded | 353.43 | 3.71 | 1,702 |
| 5M resize 1 | 353.57 | 3.70 | 1,703 |
| 5M resize 2 | 353.63 | 3.70 | 1,703 |
| 5M resize 3 | 353.66 | 3.70 | 1,703 |
| 5M resize 4 | 353.66 | 3.70 | 1,703 |
| 5M end | 353.70 | 3.31 | 2,203 |
| Back to 100k | 9.44 | 3.74 | 1,716 |
| Cleared | 2.43 | 1.40 | 756 |

The [previous memory check](pilot/6342f0b/retained.json) retained 104.37 MiB after clearing the board. A Chromium heap snapshot traced the retained records to a cached per-event property getter. A shared getter on the event prototype now reads instance fields. Code holding a change event can still read its affected widgets after subsequent edits.

## Landing after release

The [landing probe](landing.json) releases the pointer 28% of a cell short, then samples widget position or dimensions until the 200 ms Anarki transition finishes. Each row covers three round trips with alternating directions. Reverse travel measures the largest movement away from the destination in a single frame. Drift measures movement of the top edge during resizing.

| Layout | Widgets | Action | p95 gap | Worst gap | Late / gaps | Reverse px | Drift px |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniform | 1,000,000 | drag | 17.40 | 17.60 | 0 / 81 | 0.00 | — |
| Uniform | 1,000,000 | reorder | 17.50 | 17.60 | 0 / 79 | 0.00 | — |
| Uniform | 1,000,000 | resize | 17.40 | 17.50 | 0 / 80 | 0.00 | 0.00 |
| Uniform | 5,000,000 | drag | 17.30 | 17.50 | 0 / 81 | 0.00 | — |
| Uniform | 5,000,000 | reorder | 16.90 | 17.50 | 0 / 81 | 0.00 | — |
| Uniform | 5,000,000 | resize | 17.00 | 17.40 | 0 / 82 | 0.00 | 0.00 |
| Mixed | 5,000,000 | drag | 17.60 | 17.80 | 0 / 82 | 0.23 | — |
| Mixed | 5,000,000 | reorder | 18.70 | 158.30 | 2 / 76 | 0.23 | — |
| Mixed | 5,000,000 | resize | 17.60 | 19.00 | 0 / 83 | 0.00 | 0.00 |

## Separate drag diagnostic

A fresh one-million-widget drag in the [preceding run](pilot/6342f0b/REPORT.md) had a worst interval of 185.40 ms. A separate [repeat with Chromium long animation frame observation](pilot/6342f0b/motion-diagnostic.json) measured 15 fresh drags. It recorded 60.21 FPS, a p95 gap of 17.70 ms, a worst gap of 24.00 ms and 0 gaps over 25 ms. Chromium reported 0 long animation frames overlapping input in that run. It cannot retroactively identify the cause of the initial gap.

## Protocol

- The browser navigated directly to the production lab over HTTPS. Only DNS resolution was overridden when necessary. The separate API comparison suites use locally supplied test markup and reference bundles with production Hemogrid assets.
- Each gesture uses a mouse press, 36 sequential moves and release. A drag swaps cells across six columns. Reorder crosses four rows. Resize grows by three columns and one row. Uniform and mixed runs reload before each of three trials per action. Mixed starts halfway down a 12-column board with every fifth widget two columns wide. Repeated uses one board for three round trips per action. Each trial is followed by a full-board audit outside the timer.
- Callback intervals use performance.now() from the first animation callback after press to the first after release. Short traces can exceed 60 FPS. This measures callback timing, excluding the rest of the landing animation. It cannot establish physical display rate or input-to-photon latency. The separate glide test checks easing, interruption, cancellation and reduced motion.
- A [pilot on 26750d1](pilot/motion-sustained.json) recorded a 143.5 ms interval during a five-million-widget reorder. The final pass removed page-wide drag style invalidation and reused the harness audit buffer. The isolated pause cannot be attributed conclusively to a single cause.
- Run npm run build, npm run live and npm run live-report from a checkout matching the deployment. Set HEMOGRID_IP to a published A record only if local DNS is stale. HTTPS certificate verification stays enabled.

[Uniform](motion.json) · [Uniform before](before/motion.json) · [Mixed](motion-mixed.json) · [Mixed before](before/motion-mixed.json) · [Repeated](motion-sustained.json) · [Repeated before](before/motion-sustained.json)

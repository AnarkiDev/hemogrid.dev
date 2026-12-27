# Pointer motion and memory

Measured on Apple M5 Pro in headless Chromium 153.0.8010.12 at 1440 × 1000. These timings describe this machine and workload. The comparison uses the previous Hemogrid build at 100,000 widgets. The original GridStack comparison is in the [earlier study](STUDY.md).

## Frame pacing

Times are milliseconds. Input p95 measures synchronous pointermove handling. Gap p95 and worst gap measure the interval between consecutive animation callbacks. Late counts intervals over 25 ms. Moving counts visible changes in left position or width greater than 0.1 CSS pixels between samples for each trial. Release is the longest time from pointerup to the next callback.

| Layout | Widgets | Action | FPS | Input p95 | Gap p95 | Worst gap | Late | Moving | Release |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Before | 100,000 | drag | 60.2 | 5.34 | 22.80 | 35.57 | 2 | 36 / 35 / 35 | 15.26 |
| Before | 100,000 | reorder | 60.2 | 4.04 | 20.91 | 22.63 | 0 | 35 / 35 / 36 | 15.01 |
| Before | 100,000 | resize | 60.2 | 9.22 | 26.28 | 31.51 | 9 | 3 / 3 / 3 | 15.58 |
| Uniform | 100,000 | drag | 60.7 | 0.45 | 18.16 | 31.35 | 2 | 35 / 35 / 35 | 23.32 |
| Uniform | 100,000 | reorder | 60.4 | 0.33 | 17.86 | 41.57 | 2 | 35 / 35 / 36 | 9.53 |
| Uniform | 100,000 | resize | 59.7 | 0.40 | 18.63 | 27.48 | 2 | 35 / 35 / 35 | 19.39 |
| Uniform | 250,000 | drag | 60.4 | 0.24 | 17.61 | 22.26 | 0 | 35 / 36 / 35 | 14.59 |
| Uniform | 250,000 | reorder | 60.1 | 0.24 | 17.57 | 22.81 | 0 | 35 / 35 / 35 | 13.68 |
| Uniform | 250,000 | resize | 60.5 | 0.37 | 17.68 | 25.93 | 1 | 35 / 35 / 35 | 13.28 |
| Uniform | 500,000 | drag | 55.4 | 0.22 | 18.91 | 131.50 | 4 | 35 / 36 / 36 | 41.43 |
| Uniform | 500,000 | reorder | 60.4 | 0.13 | 17.57 | 20.48 | 0 | 36 / 35 / 35 | 13.53 |
| Uniform | 500,000 | resize | 60.3 | 0.35 | 17.74 | 25.49 | 1 | 35 / 36 / 35 | 12.78 |
| Uniform | 1,000,000 | drag | 60.4 | 0.18 | 17.48 | 22.79 | 0 | 35 / 36 / 35 | 13.53 |
| Uniform | 1,000,000 | reorder | 60.7 | 0.16 | 17.53 | 17.99 | 0 | 36 / 35 / 35 | 12.52 |
| Uniform | 1,000,000 | resize | 59.7 | 0.41 | 18.64 | 31.43 | 1 | 35 / 35 / 36 | 16.92 |
| Mixed | 100,000 | drag | 61.0 | 0.32 | 17.61 | 18.84 | 0 | 35 / 35 / 35 | 13.68 |
| Mixed | 100,000 | reorder | 60.5 | 0.32 | 17.55 | 18.23 | 0 | 35 / 35 / 35 | 13.73 |
| Mixed | 100,000 | resize | 60.4 | 0.36 | 17.69 | 18.53 | 0 | 35 / 35 / 35 | 13.16 |
| Mixed | 1,000,000 | drag | 60.6 | 0.28 | 17.77 | 18.59 | 0 | 35 / 35 / 35 | 13.48 |
| Mixed | 1,000,000 | reorder | 60.5 | 0.27 | 17.71 | 18.07 | 0 | 35 / 35 / 35 | 14.24 |
| Mixed | 1,000,000 | resize | 60.4 | 0.30 | 17.44 | 18.09 | 0 | 35 / 35 / 35 | 13.16 |
| Repeated | 500,000 | drag | 60.5 | 0.30 | 18.22 | 40.67 | 1 | 36 / 35 / 35 / 35 / 35 / 35 | 14.93 |
| Repeated | 500,000 | reorder | 60.5 | 0.23 | 17.56 | 18.16 | 0 | 35 / 35 / 35 / 35 / 35 / 35 | 14.39 |
| Repeated | 500,000 | resize | 60.0 | 0.35 | 17.79 | 27.85 | 1 | 35 / 35 / 35 / 35 / 35 / 35 | 24.97 |
| Repeated | 1,000,000 | drag | 60.5 | 0.18 | 17.55 | 18.24 | 0 | 35 / 35 / 35 / 35 / 35 / 35 | 14.54 |
| Repeated | 1,000,000 | reorder | 60.5 | 0.30 | 17.59 | 26.48 | 1 | 35 / 35 / 35 / 35 / 35 / 35 | 14.30 |
| Repeated | 1,000,000 | resize | 60.2 | 0.33 | 17.88 | 28.35 | 1 | 35 / 35 / 35 / 35 / 35 / 35 | 21.08 |

## Load and memory

Pairs show the first requested load and the final resize followed by a jump to the last widget. Each snapshot follows forced garbage collection. A fresh page per size initially loads the default 100k grid. The median reload includes clearing, generating records, layout and a synchronous browser layout read. Mixed samples scroll to the middle after timing reload.

| Layout | Widgets | Reload ms | DOM nodes | JS MiB | Embedder MiB | Wasm MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Before | 100,000 | 51.0 | 101,332 → 101,818 | 15.07 → 16.51 | 12.10 → 12.40 | 9.69 → 14.25 |
| Uniform | 100,000 | 35.0 | 1,658 → 2,314 | 8.35 → 8.67 | 3.75 → 4.48 | 1.38 → 1.38 |
| Uniform | 250,000 | 49.8 | 1,658 → 2,074 | 17.54 → 17.83 | 4.29 → 3.77 | 1.38 → 1.38 |
| Uniform | 500,000 | 65.0 | 1,658 → 2,154 | 33.13 → 33.44 | 4.12 → 3.97 | 1.38 → 1.38 |
| Uniform | 1,000,000 | 138.4 | 1,658 → 2,314 | 64.67 → 64.97 | 4.30 → 4.36 | 1.38 → 1.38 |
| Mixed | 100,000 | 16.5 | 2,538 → 2,746 | 8.32 → 8.66 | 4.43 → 3.68 | 1.38 → 1.38 |
| Mixed | 1,000,000 | 125.4 | 2,538 → 2,746 | 63.84 → 64.12 | 4.78 → 3.83 | 1.38 → 1.38 |
| Repeated | 500,000 | 73.9 | 1,658 → 2,119 | 33.11 → 33.49 | 4.14 → 3.77 | 1.38 → 1.38 |
| Repeated | 1,000,000 | 215.0 | 1,658 → 2,279 | 64.67 → 65.03 | 4.22 → 4.23 | 1.38 → 1.38 |

DOM counts cover the page, including retained detached elements. Chromium DevTools reports V8 used heap and an estimate of embedder heap separately. Wasm is allocated linear memory capacity. These measures exclude parts of the browser and GPU, can overlap and should not be summed as process memory. They do not measure peak allocations or a full traversal of every row.

## Method

- Playwright sends mouse down, 36 sequential moves and mouse up on the live page. Uniform, mixed and previous-build trials reload the layout before each of three trials per action. Repeated trials load only once and perform three round trips per action on the same board, including shrinking and reversing both swaps. The harness verifies the entire board between gestures. The script checks every input count, final geometry, swap identity, board bounds and occupied cells. The last widget must mount at the bottom.
- Uniform trials start on row one. Mixed trials start halfway down and every fifth widget spans two columns. Both use a 12-column virtual grid. Drag crosses six columns in a row. Reorder crosses four rows and four columns, or six columns on mixed grids. Resize uses the southeast handle to grow by three columns and one row.
- FPS divides the number of callback intervals by their combined elapsed time, from the first requestAnimationFrame callback after press through the first after release. Callback cadence can exceed 60 on short runs. It cannot prove hardware presentation rate or input-to-photon latency. A high average can hide a stalled frame or a resize edge that jumps by whole cells.
- The release measurement excludes the rest of the 200 ms easing. The separate glide test checks the actual neighbor transition, Anarki timing, interruption, cancellation, live readings and reduced motion.

## Scaling limits

Hemogrid validates packed input in 4,096-record chunks, creates widget elements on demand and solves only the affected rows when the remaining column stacks can move together. Exact occupied swaps use the local index. A resize still updates every affected record on release. Distant irregular edits, locks and unsupported layouts can require a full solve. Accessing every element or traversing every row increases retained memory.

Run `npm run build`, `npm run motion`, `npm run motion -- --mixed`, `npm run motion -- --sustained` and `npm run motion-report` in order. Run `npm run glide` and `npm run lanes` for regression checks. The archived before run used the local pre-change snapshot with `--before`.

[Harness](../tests/motion.mjs) · [Before traces](motion-before.json) · [Uniform traces](motion.json) · [Mixed traces](motion-mixed.json) · [Repeated traces](motion-sustained.json)

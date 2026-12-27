# Browser benchmarks

Apple M5 Pro / darwin / arm64 / Chromium 153.0.8010.12

All values are milliseconds. Lower is faster. Each row uses 20 measured runs after 3 warmups.

| Operation · widgets | Blood median | Blood p95 | GridStack 14.1.2 median | GridStack p95 |
|---|---:|---:|---:|---:|
| Load · 100 | 1.12 | 2.20 | 1.97 | 2.39 |
| Update · 100 | 0.16 | 0.24 | 0.74 | 0.91 |
| Compact · 100 | 0.22 | 0.28 | 0.65 | 0.91 |
| 12 → 6 columns · 100 | 0.49 | 0.79 | 6.30 | 7.01 |
| 6 → 12 columns · 100 | 0.53 | 0.81 | 1.61 | 2.11 |
| Save JSON · 100 | 0.03 | 0.04 | 0.12 | 0.15 |
| Remove all · 100 | 0.17 | 0.21 | 0.40 | 0.65 |
| Load · 500 | 4.12 | 5.53 | 13.44 | 15.30 |
| Update · 500 | 0.52 | 0.81 | 5.84 | 6.77 |
| Compact · 500 | 0.98 | 1.46 | 5.94 | 7.87 |
| 12 → 6 columns · 500 | 2.21 | 3.27 | 302.06 | 312.81 |
| 6 → 12 columns · 500 | 2.33 | 3.04 | 13.24 | 14.06 |
| Save JSON · 500 | 0.09 | 0.16 | 0.54 | 0.58 |
| Remove all · 500 | 0.62 | 0.84 | 1.69 | 1.93 |
| Drag · 100 | 148.82 | 150.22 | 149.90 | 150.25 |
| Resize · 100 | 149.53 | 150.07 | 149.20 | 149.56 |

## Method

Run `npm run build && npm run bench`. Headless Chromium uses a 1440 × 1000 viewport, a 960 px grid, 12 columns, 48 px cells, 4 px margins and animations off. The baseline uses the published GridStack browser bundle. Hemogrid uses the streaming WebAssembly module and its DOM adapter. Both load before timing.

Each browser cycle loads explicit 1 × 1 widgets in ten columns, moves and widens one widget, compacts, changes column count twice, serializes the layout and removes all widgets. Timings include DOM changes and a forced layout read. Save JSON averages 20 serializations per sample for timer resolution. Validation runs outside timed sections.

Drag and resize use separate 100-widget grids. Playwright moves a real mouse by 80 px in eight steps. Duration starts at pointerdown and ends at the first animation frame callback after release, including input pacing and layout. The runner checks final geometry and rejects overlaps. These gesture timings include browser and automation scheduling. They do not measure solver time in isolation.

The baseline runs first. These are local observations from one browser and machine. Short operations are subject to timer resolution and p95 is sensitive to scheduling. Raw samples are in [results.json](results.json).

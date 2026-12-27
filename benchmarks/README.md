# Browser benchmarks

Apple M5 Pro / darwin / arm64 / Chromium 153.0.8010.12

All values are milliseconds. Lower is faster. Each row uses 20 measured runs after 3 warmups.

| Operation · widgets | Blood median | Blood p95 | GridStack 14.1.2 median | GridStack p95 |
|---|---:|---:|---:|---:|
| Load · 100 | 0.64 | 0.70 | 1.91 | 2.57 |
| Update · 100 | 0.07 | 0.10 | 0.79 | 0.99 |
| Compact · 100 | 0.14 | 0.17 | 0.67 | 0.93 |
| 12 → 6 columns · 100 | 0.30 | 0.35 | 6.36 | 7.85 |
| 6 → 12 columns · 100 | 0.29 | 0.32 | 1.56 | 2.02 |
| Save JSON · 100 | 0.01 | 0.02 | 0.11 | 0.13 |
| Remove all · 100 | 0.09 | 0.12 | 0.38 | 0.57 |
| Load · 500 | 3.55 | 4.63 | 13.38 | 18.09 |
| Update · 500 | 0.33 | 0.45 | 5.71 | 6.63 |
| Compact · 500 | 0.75 | 0.90 | 6.25 | 7.15 |
| 12 → 6 columns · 500 | 1.64 | 2.00 | 300.23 | 317.85 |
| 6 → 12 columns · 500 | 1.79 | 2.06 | 13.02 | 13.75 |
| Save JSON · 500 | 0.08 | 0.12 | 0.54 | 0.57 |
| Remove all · 500 | 0.49 | 0.63 | 1.59 | 1.79 |
| Drag · 100 | 149.51 | 149.72 | 149.93 | 150.84 |
| Resize · 100 | 149.48 | 149.59 | 149.46 | 149.75 |

## Method

Run `npm run build && npm run bench`. Headless Chromium uses a 1440 × 1000 viewport, a 960 px grid, 12 columns, 48 px cells, 4 px margins and animations off. The baseline uses the published GridStack browser bundle. Hemogrid uses the streaming WebAssembly module and its DOM adapter. Both load before timing.

Each browser cycle loads explicit 1 × 1 widgets in ten columns, moves and widens one widget, compacts, changes column count twice, serializes the layout and removes all widgets. Timings include DOM changes and a forced layout read. Save JSON averages 20 serializations per sample for timer resolution. Validation runs outside timed sections.

Drag and resize use separate 100-widget grids. Playwright moves a real mouse by 80 px in eight steps. Duration starts at pointerdown and ends at the first animation frame callback after release, including input pacing and layout. The runner checks final geometry and rejects overlaps. These gesture timings include browser and automation scheduling. They do not measure solver time in isolation.

The baseline runs first. These are local observations from one browser and machine. Short operations are subject to timer resolution and p95 is sensitive to scheduling. Raw samples are in [results.json](results.json).

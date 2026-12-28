# Browser benchmarks

Apple M5 Pro / darwin / arm64 / Chromium 153.0.8010.12

All values are milliseconds. Lower is faster. Each row uses 20 measured runs after 3 warmups.

| Operation · widgets | Blood median | Blood p95 | GridStack 14.1.2 median | GridStack p95 |
|---|---:|---:|---:|---:|
| Load · 100 | 0.76 | 0.93 | 1.67 | 1.86 |
| Update · 100 | 0.09 | 0.12 | 0.67 | 0.72 |
| Compact · 100 | 0.17 | 0.20 | 0.60 | 0.63 |
| 12 → 6 columns · 100 | 0.38 | 0.48 | 5.58 | 5.90 |
| 6 → 12 columns · 100 | 0.36 | 0.42 | 1.35 | 1.52 |
| Save JSON · 100 | 0.02 | 0.02 | 0.11 | 0.12 |
| Remove all · 100 | 0.10 | 0.12 | 0.24 | 0.37 |
| Load · 500 | 3.32 | 3.63 | 12.80 | 17.08 |
| Update · 500 | 0.32 | 0.38 | 5.51 | 6.74 |
| Compact · 500 | 0.74 | 0.79 | 5.77 | 6.67 |
| 12 → 6 columns · 500 | 1.56 | 1.72 | 292.44 | 308.65 |
| 6 → 12 columns · 500 | 1.65 | 1.85 | 12.86 | 16.21 |
| Save JSON · 500 | 0.09 | 0.09 | 0.53 | 0.68 |
| Remove all · 500 | 0.44 | 0.50 | 1.54 | 1.95 |
| Drag · 100 | 149.11 | 149.97 | 149.99 | 150.97 |
| Resize · 100 | 149.43 | 150.13 | 149.16 | 149.68 |

## Method

Run `npm run build && npm run bench`. Headless Chromium uses a 1440 × 1000 viewport, a 960 px grid, 12 columns, 48 px cells, 4 px margins and animations off. The baseline uses the published GridStack browser bundle. Hemogrid uses the streaming WebAssembly module and its DOM adapter. Both load before timing.

Each browser cycle loads explicit 1 × 1 widgets in ten columns, moves and widens one widget, compacts, changes column count twice, serializes the layout and removes all widgets. Timings include DOM changes and a forced layout read. Save JSON averages 20 serializations per sample for timer resolution. Validation runs outside timed sections.

Drag and resize use separate 100-widget grids. Playwright moves a real mouse by 80 px in eight steps. Duration starts at pointerdown and ends at the first animation frame callback after release, including input pacing and layout. The runner checks final geometry and rejects overlaps. These gesture timings include browser and automation scheduling. They do not measure solver time in isolation.

The baseline runs first. These are local observations from one browser and machine. Short operations are subject to timer resolution and p95 is sensitive to scheduling. Raw samples are in [results.json](results.json).

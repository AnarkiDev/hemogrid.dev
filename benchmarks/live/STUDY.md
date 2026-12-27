# Hemogrid performance study

Apple M5 Pro · Chromium 153.0.8010.12 · Node v26.8.1

All durations are in milliseconds. Lower is faster. Paired values show median / p95. A dash means no sample. [Interactive results and live grid](https://hemogrid.dev/performance.html) are available.

The harness loaded the deployed Hemogrid modules and styles for [engine 6342f0b](api-build.json) over HTTPS. The comparison fixture and reference bundles were served by Playwright. The solver test instantiated the downloaded production Wasm in Node. Previous refers to the saved initial implementation in these tables. See the [production motion report](REPORT.md) for a separate comparison with the previous public release.

## Browser API operations

Hemogrid had a lower median in **109 of 109** paired cases against GridStack 14.1.2 and a lower p95 in **109 of 109**. Against the saved Hemogrid build, 109 of 109 medians were lower. These counts describe the browser API matrix only. They exclude gesture timings, isolated Wasm and unpaired scale tests. Several small differences approach timer resolution.

The matrix uses absolute positioning, 12 columns, 48 px cells, 4 px margins, a 960 px board and animations off. Each engine runs in a separate tab. The runner activates the tab, rotates order across nine rounds and records 45 cycles after two warmups. Each cycle starts fresh. Chromium performs a forced layout after each mutation. Area queries and JSON serialization omit that read. Every size starts with 1 × 1 widgets in ten occupied columns. The move alternates the last widget between the last and first row. Resize alternates widths. Reverse by ID reloads all positions and checks every identity. Validation also checks node count, DOM links, bounds and overlap. Packing strategies can yield different valid placements.

The move and resize samples average nine operations at 10–100 widgets, three at 250–1,000 and one at larger sizes. Cell height averages two operations, serialization averages ⌈500 / count⌉ with a minimum of one. Repeated reflow tests stop at 500 widgets, batch and reorder at 1,000, and stock comparisons at 2,500 to bound synchronous browser work. Results at 5,000 and 10,000 are capacity observations for the full DOM. The p95 is the third-largest of 45 samples. The [nine-sample pilot](../pilot.json) is retained separately because it was insufficient to estimate the tail.

| Operation | Widgets | Hemogrid | Previous | GridStack 14.1.2 |
|---|---:|---:|---:|---:|
| Load | 10 | 0.095 / 0.245 | 0.130 / 0.325 | 0.215 / 0.460 |
| Move | 10 | 0.00833 / 0.019 | 0.022 / 0.028 | 0.024 / 0.056 |
| Resize | 10 | 0.00944 / 0.014 | 0.023 / 0.057 | 0.024 / 0.039 |
| Add at position | 10 | 0.025 / 0.050 | 0.040 / 0.105 | 0.045 / 0.195 |
| Remove one | 10 | 0.010 / 0.030 | 0.025 / 0.040 | 0.025 / 0.060 |
| Auto-place | 10 | 0.020 / 0.035 | 0.035 / 0.105 | 0.040 / 0.095 |
| Area queries ×256 | 10 | 0.01000 / 0.030 | 0.090 / 0.185 | 0.060 / 0.115 |
| Batch add 32 | 10 | 0.240 / 0.420 | 0.305 / 0.525 | 0.605 / 1.100 |
| Batch remove 32 | 10 | 0.050 / 0.125 | 0.075 / 0.180 | 0.115 / 0.455 |
| Reverse by ID | 10 | 0.030 / 0.065 | 0.040 / 0.080 | 0.175 / 0.340 |
| Compact | 10 | 0.00500 / 0.015 | 0.020 / 0.030 | 0.015 / 0.030 |
| List reflow | 10 | 0.00500 / 0.015 | 0.015 / 0.035 | 0.010 / 0.025 |
| Cell height | 10 | 0.030 / 0.050 | 0.037 / 0.060 | 0.057 / 0.090 |
| Narrow to 6 | 10 | 0.045 / 0.065 | 0.055 / 0.115 | 0.180 / 0.420 |
| Restore to 12 | 10 | 0.040 / 0.055 | 0.055 / 0.070 | 0.120 / 0.170 |
| Serialize | 10 | 0.00190 / 0.00440 | 0.00200 / 0.00520 | 0.012 / 0.017 |
| Remove all | 10 | 0.020 / 0.075 | 0.025 / 0.055 | 0.050 / 0.190 |
| Load | 50 | 0.395 / 0.610 | 0.465 / 0.675 | 0.875 / 1.235 |
| Move | 50 | 0.017 / 0.024 | 0.079 / 0.115 | 0.234 / 0.333 |
| Resize | 50 | 0.017 / 0.020 | 0.081 / 0.138 | 0.060 / 0.072 |
| Add at position | 50 | 0.035 / 0.060 | 0.130 / 0.185 | 0.290 / 0.425 |
| Remove one | 50 | 0.020 / 0.035 | 0.090 / 0.120 | 0.055 / 0.075 |
| Auto-place | 50 | 0.030 / 0.035 | 0.100 / 0.125 | 0.250 / 0.350 |
| Area queries ×256 | 50 | 0.01000 / 0.015 | 0.365 / 0.420 | 0.165 / 0.255 |
| Batch add 32 | 50 | 0.260 / 0.335 | 0.435 / 0.715 | 0.885 / 1.310 |
| Batch remove 32 | 50 | 0.075 / 0.095 | 0.185 / 0.260 | 0.160 / 0.320 |
| Reverse by ID | 50 | 0.105 / 0.125 | 0.155 / 0.360 | 0.850 / 1.185 |
| Compact | 50 | 0.075 / 0.090 | 0.095 / 0.110 | 0.275 / 0.405 |
| List reflow | 50 | 0.010 / 0.015 | 0.065 / 0.075 | 0.070 / 0.100 |
| Cell height | 50 | 0.125 / 0.160 | 0.165 / 0.202 | 0.235 / 0.303 |
| Narrow to 6 | 50 | 0.180 / 0.235 | 0.230 / 0.300 | 1.780 / 2.055 |
| Restore to 12 | 50 | 0.165 / 0.235 | 0.220 / 0.290 | 0.610 / 0.755 |
| Serialize | 50 | 0.00900 / 0.011 | 0.010 / 0.017 | 0.059 / 0.124 |
| Remove all | 50 | 0.060 / 0.090 | 0.075 / 0.135 | 0.195 / 0.305 |
| Load | 100 | 0.760 / 1.145 | 0.930 / 1.300 | 1.820 / 2.405 |
| Move | 100 | 0.031 / 0.039 | 0.161 / 0.195 | 0.488 / 0.619 |
| Resize | 100 | 0.029 / 0.035 | 0.158 / 0.197 | 0.129 / 0.153 |
| Add at position | 100 | 0.055 / 0.130 | 0.215 / 0.295 | 0.585 / 0.895 |
| Remove one | 100 | 0.040 / 0.060 | 0.175 / 0.220 | 0.130 / 0.210 |
| Auto-place | 100 | 0.040 / 0.060 | 0.185 / 0.240 | 0.520 / 0.695 |
| Area queries ×256 | 100 | 0.00500 / 0.030 | 0.705 / 0.860 | 0.255 / 0.415 |
| Batch add 32 | 100 | 0.270 / 0.385 | 0.620 / 1.035 | 1.350 / 1.630 |
| Batch remove 32 | 100 | 0.120 / 0.175 | 0.345 / 0.485 | 0.265 / 0.385 |
| Reverse by ID | 100 | 0.205 / 0.310 | 0.325 / 0.415 | 1.945 / 2.340 |
| Compact | 100 | 0.160 / 0.205 | 0.200 / 0.230 | 0.670 / 0.845 |
| List reflow | 100 | 0.025 / 0.045 | 0.130 / 0.170 | 0.175 / 0.205 |
| Cell height | 100 | 0.233 / 0.303 | 0.315 / 0.390 | 0.472 / 0.615 |
| Narrow to 6 | 100 | 0.340 / 0.475 | 0.505 / 0.730 | 6.485 / 7.585 |
| Restore to 12 | 100 | 0.325 / 0.455 | 0.460 / 0.705 | 1.425 / 1.990 |
| Serialize | 100 | 0.019 / 0.030 | 0.023 / 0.033 | 0.122 / 0.163 |
| Remove all | 100 | 0.120 / 0.185 | 0.160 / 0.265 | 0.365 / 0.620 |
| Load | 250 | 1.990 / 5.480 | 2.435 / 5.670 | 5.510 / 7.465 |
| Move | 250 | 0.083 / 0.170 | 0.467 / 1.142 | 1.625 / 2.880 |
| Resize | 250 | 0.065 / 0.105 | 0.440 / 1.022 | 0.558 / 0.655 |
| Add at position | 250 | 0.110 / 0.210 | 0.520 / 1.050 | 1.860 / 2.635 |
| Remove one | 250 | 0.080 / 0.125 | 0.450 / 0.870 | 0.575 / 0.795 |
| Auto-place | 250 | 0.085 / 0.125 | 0.490 / 1.260 | 1.690 / 3.125 |
| Area queries ×256 | 250 | 0.010 / 0.030 | 2.065 / 2.910 | 0.745 / 0.920 |
| Batch add 32 | 250 | 0.380 / 0.855 | 1.250 / 2.455 | 3.140 / 4.205 |
| Batch remove 32 | 250 | 0.245 / 0.410 | 0.885 / 1.420 | 0.790 / 1.150 |
| Reverse by ID | 250 | 0.545 / 1.380 | 0.865 / 1.835 | 6.615 / 8.615 |
| Compact | 250 | 0.410 / 0.915 | 0.555 / 1.265 | 2.440 / 3.680 |
| List reflow | 250 | 0.050 / 0.130 | 0.350 / 0.765 | 0.950 / 1.220 |
| Cell height | 250 | 0.682 / 2.428 | 0.892 / 2.285 | 1.480 / 2.590 |
| Narrow to 6 | 250 | 0.875 / 2.515 | 1.715 / 3.135 | 57.800 / 68.645 |
| Restore to 12 | 250 | 0.900 / 2.640 | 1.325 / 2.700 | 5.215 / 7.410 |
| Serialize | 250 | 0.063 / 0.095 | 0.070 / 0.105 | 0.335 / 0.658 |
| Remove all | 250 | 0.300 / 0.600 | 0.390 / 0.815 | 0.835 / 1.190 |
| Load | 500 | 3.785 / 6.320 | 4.675 / 7.775 | 14.810 / 18.630 |
| Move | 500 | 0.150 / 0.238 | 1.043 / 1.747 | 4.643 / 6.417 |
| Resize | 500 | 0.125 / 0.160 | 0.980 / 1.825 | 1.905 / 2.337 |
| Add at position | 500 | 0.190 / 0.320 | 1.090 / 1.715 | 4.945 / 7.635 |
| Remove one | 500 | 0.150 / 0.215 | 1.005 / 1.435 | 1.910 / 2.240 |
| Auto-place | 500 | 0.155 / 0.215 | 1.060 / 1.470 | 4.705 / 6.190 |
| Area queries ×256 | 500 | 0.020 / 0.045 | 3.810 / 4.535 | 1.070 / 1.335 |
| Batch add 32 | 500 | 0.575 / 1.355 | 2.355 / 3.565 | 7.495 / 8.830 |
| Batch remove 32 | 500 | 0.515 / 0.870 | 1.790 / 2.680 | 2.375 / 2.710 |
| Reverse by ID | 500 | 1.050 / 1.385 | 1.810 / 3.255 | 19.520 / 22.190 |
| Compact | 500 | 0.810 / 1.325 | 1.235 / 1.965 | 6.930 / 8.400 |
| List reflow | 500 | 0.095 / 0.160 | 0.750 / 1.025 | 3.480 / 3.985 |
| Cell height | 500 | 1.465 / 3.580 | 1.702 / 2.535 | 3.453 / 4.235 |
| Narrow to 6 | 500 | 1.960 / 5.570 | 5.460 / 7.070 | 385.445 / 429.370 |
| Restore to 12 | 500 | 1.895 / 3.595 | 2.820 / 4.575 | 14.635 / 17.765 |
| Serialize | 500 | 0.170 / 0.275 | 0.195 / 0.305 | 0.740 / 0.885 |
| Remove all | 500 | 0.545 / 0.810 | 0.980 / 1.405 | 1.725 / 2.235 |
| Load | 1000 | 8.130 / 12.375 | 11.050 / 15.275 | 46.735 / 61.390 |
| Move | 1000 | 0.298 / 0.362 | 2.930 / 3.940 | 14.418 / 18.630 |
| Resize | 1000 | 0.262 / 0.317 | 2.735 / 4.128 | 6.907 / 8.083 |
| Add at position | 1000 | 0.365 / 0.505 | 2.910 / 4.115 | 14.100 / 19.130 |
| Remove one | 1000 | 0.310 / 0.380 | 2.780 / 4.555 | 7.140 / 8.420 |
| Auto-place | 1000 | 0.310 / 0.430 | 2.985 / 4.400 | 13.915 / 18.235 |
| Area queries ×256 | 1000 | 0.020 / 0.040 | 7.655 / 9.950 | 2.065 / 2.210 |
| Batch add 32 | 1000 | 0.935 / 1.460 | 5.205 / 7.700 | 20.830 / 27.260 |
| Batch remove 32 | 1000 | 1.045 / 1.600 | 4.595 / 5.970 | 7.910 / 10.075 |
| Reverse by ID | 1000 | 2.190 / 2.985 | 4.625 / 6.840 | 61.845 / 84.860 |
| Compact | 1000 | 1.770 / 2.210 | 3.420 / 4.545 | 21.575 / 26.265 |
| List reflow | 1000 | 0.210 / 0.295 | 2.085 / 2.795 | 14.115 / 15.440 |
| Cell height | 1000 | 3.528 / 4.928 | 3.965 / 5.372 | 7.618 / 10.115 |
| Serialize | 1000 | 0.305 / 0.460 | 0.490 / 0.750 | 1.650 / 2.690 |
| Remove all | 1000 | 1.135 / 1.340 | 3.295 / 3.870 | 3.285 / 5.635 |
| Load | 2500 | 20.750 / 31.130 | 31.035 / 41.850 | 218.420 / 247.185 |
| Move | 2500 | 1.010 / 1.460 | 11.060 / 12.735 | 69.745 / 81.250 |
| Resize | 2500 | 0.720 / 0.955 | 10.995 / 12.570 | 41.185 / 44.695 |
| Add at position | 2500 | 0.870 / 1.610 | 11.275 / 13.355 | 68.880 / 81.075 |
| Remove one | 2500 | 0.810 / 1.285 | 10.805 / 13.105 | 41.715 / 45.585 |
| Auto-place | 2500 | 0.805 / 2.075 | 11.030 / 13.335 | 69.750 / 86.960 |
| Area queries ×256 | 2500 | 0.020 / 0.040 | 18.455 / 21.695 | 4.375 / 5.035 |
| Serialize | 2500 | 0.685 / 1.145 | 1.060 / 1.290 | 2.545 / 4.450 |
| Remove all | 2500 | 2.735 / 3.540 | 3.115 / 3.665 | 8.675 / 13.850 |
| Load | 5000 | 39.015 / 52.410 | — | — |
| Move | 5000 | 1.915 / 3.280 | — | — |
| Resize | 5000 | 1.520 / 2.730 | — | — |
| Add at position | 5000 | 1.900 / 3.060 | — | — |
| Remove one | 5000 | 1.755 / 2.615 | — | — |
| Auto-place | 5000 | 1.635 / 2.515 | — | — |
| Area queries ×256 | 5000 | 0.020 / 0.035 | — | — |
| Serialize | 5000 | 1.125 / 1.570 | — | — |
| Remove all | 5000 | 5.135 / 5.820 | — | — |
| Load | 10000 | 85.535 / 114.670 | — | — |
| Move | 10000 | 6.380 / 7.580 | — | — |
| Resize | 10000 | 5.465 / 18.005 | — | — |
| Add at position | 10000 | 6.285 / 8.595 | — | — |
| Remove one | 10000 | 7.210 / 12.620 | — | — |
| Auto-place | 10000 | 6.555 / 8.840 | — | — |
| Area queries ×256 | 10000 | 0.025 / 0.040 | — | — |
| Serialize | 10000 | 2.520 / 3.295 | — | — |
| Remove all | 10000 | 11.035 / 13.170 | — | — |

## Mixed layouts and collision stress

Hemogrid had a lower median in **21 of 21** paired cases and a lower p95 in **21 of 21**. Each size uses 24 samples after two warmup cycles per round. Four rounds alternate implementation order. The first grid fills all rows with variable-width, variable-height widgets, locks every seventeenth and uses RTL. The suite checks that the next automatic widget cannot fit, then parses and reloads the serialized state. The second grid grows the first full-width widget to push all its neighbors down, then removes the first widget. The final grid switches from sparse float placement to top gravity. Geometry assertions run outside the timers.

| Operation | Widgets | Hemogrid | GridStack 14.1.2 |
|---|---:|---:|---:|
| RTL mixed load | 20 | 0.183 / 0.245 | 0.325 / 0.685 |
| Reject over capacity | 20 | 0.00500 / 0.010 | 0.035 / 0.040 |
| Reload serialized state | 20 | 0.020 / 0.030 | 0.210 / 0.245 |
| Resize through stack | 20 | 0.053 / 0.085 | 0.178 / 0.205 |
| Remove stack head | 20 | 0.050 / 0.075 | 0.135 / 0.150 |
| Sparse float load | 20 | 0.145 / 0.205 | 0.290 / 0.350 |
| Enable gravity | 20 | 0.030 / 0.040 | 0.070 / 0.110 |
| RTL mixed load | 100 | 0.767 / 0.955 | 1.607 / 1.780 |
| Reject over capacity | 100 | 0.015 / 0.025 | 0.330 / 0.365 |
| Reload serialized state | 100 | 0.065 / 0.085 | 3.542 / 4.485 |
| Resize through stack | 100 | 0.193 / 0.250 | 1.213 / 1.355 |
| Remove stack head | 100 | 0.190 / 0.230 | 0.910 / 1.020 |
| Sparse float load | 100 | 0.635 / 0.715 | 1.520 / 1.815 |
| Enable gravity | 100 | 0.160 / 0.205 | 2.092 / 2.855 |
| RTL mixed load | 200 | 1.567 / 1.875 | 3.975 / 5.335 |
| Reject over capacity | 200 | 0.045 / 0.060 | 0.890 / 1.060 |
| Reload serialized state | 200 | 0.128 / 0.185 | 13.900 / 15.800 |
| Resize through stack | 200 | 0.383 / 0.485 | 3.938 / 4.370 |
| Remove stack head | 200 | 0.350 / 0.460 | 2.635 / 5.340 |
| Sparse float load | 200 | 1.180 / 1.435 | 3.722 / 4.330 |
| Enable gravity | 200 | 0.328 / 0.490 | 11.857 / 16.495 |

## Real mouse gestures

Ten gestures after two warmups. Each Playwright gesture moves 80 pixels in eight steps. The probe sits beside the other widgets in a 980 × 780 px scroll parent. Alternating directions verify the final position and size each time. Duration includes automation and browser pacing. Release spans pointerup to the first animation frame callback with a layout read. Gaps count intervals longer than 25 ms between consecutive delivered pointer moves. These are input delivery gaps, not dropped-frame counts.

| Engine | Widgets | Action | Duration | Release | Move spacing | Gaps >25 ms |
|---|---:|---:|---:|---:|---:|---:|
| GridStack | 100 | Drag | 149.463 / 149.635 | 15.508 / 15.790 | 16.658 / 17.555 | 0 / 70 |
| GridStack | 100 | Resize | 149.687 / 150.145 | 15.245 / 16.055 | 16.705 / 17.495 | 0 / 70 |
| Previous | 100 | Drag | 149.298 / 182.480 | 14.905 / 16.210 | 16.648 / 17.680 | 1 / 70 |
| Previous | 100 | Resize | 149.360 / 150.085 | 14.517 / 15.205 | 16.740 / 17.665 | 0 / 70 |
| Hemogrid | 100 | Drag | 149.678 / 150.070 | 15.910 / 16.375 | 16.653 / 17.335 | 0 / 70 |
| Hemogrid | 100 | Resize | 149.438 / 150.245 | 15.200 / 16.605 | 16.668 / 17.570 | 0 / 70 |
| Previous | 1000 | Drag | 149.625 / 150.640 | 12.028 / 13.160 | 16.705 / 17.395 | 0 / 70 |
| Previous | 1000 | Resize | 149.515 / 150.255 | 13.678 / 14.345 | 16.723 / 17.440 | 0 / 70 |
| Hemogrid | 1000 | Drag | 149.400 / 150.055 | 13.365 / 15.075 | 16.695 / 17.785 | 0 / 70 |
| Hemogrid | 1000 | Resize | 149.115 / 149.650 | 11.670 / 12.295 | 16.697 / 17.890 | 0 / 70 |
| GridStack | 1000 | Drag | 148.840 / 149.675 | 14.655 / 15.415 | 16.618 / 17.635 | 0 / 70 |
| GridStack | 1000 | Resize | 149.445 / 150.090 | 13.455 / 13.800 | 16.650 / 17.435 | 0 / 70 |
| Hemogrid | 10000 | Drag | 349.535 / 369.415 | 24.797 / 28.075 | 33.467 / 73.020 | 70 / 70 |
| Hemogrid | 10000 | Resize | 351.517 / 487.960 | 17.490 / 19.730 | 39.152 / 62.195 | 70 / 70 |
| Windowed | 10000 | Drag | 149.957 / 150.495 | 15.523 / 16.055 | 16.675 / 17.565 | 0 / 70 |
| Windowed | 10000 | Resize | 149.397 / 150.270 | 14.777 / 16.005 | 16.650 / 17.570 | 0 / 70 |
| Windowed | 100000 | Drag | 149.443 / 150.555 | 15.710 / 16.335 | 16.643 / 17.455 | 0 / 70 |
| Windowed | 100000 | Resize | 149.608 / 150.335 | 14.822 / 15.980 | 16.678 / 17.545 | 0 / 70 |

### Swapping occupied cells

Ten windowed mouse gestures after two warmups move the first widget into an occupied adjacent cell and back. The runner verifies both widget identities after every swap. These measurements include input pacing.

| Widgets | Windowed swap |
|---|---:|
| 1000 | 149.415 / 149.715 |
| 10000 | 149.578 / 150.295 |
| 100000 | 149.147 / 149.765 |

## Windowing and scroll correctness

An independent browser pass checks 24 jumps across the grid, tests DOM identity after a return trip, verifies saved content and performs real drag and resize. Load, save and clear are single observations per size. Resize includes 32 alternating edits to the final widget. Peak mounted is the highest sampled count after each scroll jump. The implementation creates elements on demand and retains previously visited elements when they scroll out of view. It does not bound total memory independently of widget count.

| Widgets | Load | Peak mounted | Resize | Save | Clear |
|---|---:|---:|---:|---:|---:|
| 1000 | 6.840 | 320 | 0.070 / 0.270 | 0.495 | 0.805 |
| 10000 | 10.440 | 320 | 0.075 / 0.135 | 2.060 | 1.440 |
| 50000 | 14.550 | 320 | 0.075 / 0.160 | 4.880 | 2.050 |
| 100000 | 31.940 | 320 | 0.080 / 0.165 | 9.585 | 3.655 |

## Blood WebAssembly solver

Node instantiates the compiled module directly. Each transaction includes copying ten 32-bit fields per widget and calling grid_layout. It excludes DOM, serialization and fixture generation. The harness warms the module, calibrates repetitions per sample, discards three warmups and measures 20 samples. It checks bounds and overlaps, and compares output bytes where the previous build was measured. For expensive cases the old build stops at 1,000 widgets or 500 for identical origins and one-column collapse. Mixed profiles stop at 10,000. The stable-layout path validates in place when no movement is necessary. A pile gives every widget the same position, a chain grows the first widget into a stack, and a mosaic requests first-fit placement for variable widths and heights.

| Workload | Widgets | Hemogrid | Previous |
|---|---:|---:|---:|
| Packed grid | 10 | 0.00023 / 0.00050 | 0.00126 / 0.00383 |
| Sparse rows | 10 | 0.00017 / 0.00023 | 0.00050 / 0.00075 |
| Locked obstacles | 10 | 0.00014 / 0.00020 | 0.00060 / 0.00069 |
| Automatic placement | 10 | 0.00057 / 0.00067 | 0.00062 / 0.00077 |
| Mixed-size auto-placement | 10 | 0.00081 / 0.00087 | 0.00075 / 0.00090 |
| Random sizes and locks | 10 | 0.00097 / 0.00114 | 0.00085 / 0.00100 |
| Compact | 10 | 0.00052 / 0.00060 | 0.00061 / 0.00077 |
| List reflow | 10 | 0.00052 / 0.00059 | 0.00047 / 0.00062 |
| Collision chain | 10 | 0.00043 / 0.00051 | 0.00055 / 0.00062 |
| Identical origins | 10 | 0.00044 / 0.00055 | 0.00086 / 0.00097 |
| 12 → 1 column | 10 | 0.00041 / 0.00057 | 0.00087 / 0.00101 |
| Packed grid | 100 | 0.00045 / 0.00056 | 0.013 / 0.014 |
| Sparse rows | 100 | 0.00333 / 0.00382 | 0.014 / 0.015 |
| Locked obstacles | 100 | 0.00045 / 0.00063 | 0.014 / 0.016 |
| Automatic placement | 100 | 0.00285 / 0.00312 | 0.021 / 0.023 |
| Mixed-size auto-placement | 100 | 0.00999 / 0.013 | 0.143 / 0.170 |
| Random sizes and locks | 100 | 0.00995 / 0.012 | 0.053 / 0.066 |
| Compact | 100 | 0.00330 / 0.00380 | 0.019 / 0.022 |
| List reflow | 100 | 0.00362 / 0.00423 | 0.011 / 0.012 |
| Collision chain | 100 | 0.00279 / 0.00317 | 0.024 / 0.028 |
| Identical origins | 100 | 0.00285 / 0.00322 | 0.498 / 0.579 |
| 12 → 1 column | 100 | 0.00279 / 0.00310 | 0.454 / 0.531 |
| Packed grid | 500 | 0.00179 / 0.00207 | 0.276 / 0.278 |
| Sparse rows | 500 | 0.016 / 0.018 | 0.277 / 0.284 |
| Locked obstacles | 500 | 0.00175 / 0.00195 | 0.291 / 0.306 |
| Automatic placement | 500 | 0.015 / 0.016 | 0.477 / 0.533 |
| Mixed-size auto-placement | 500 | 0.057 / 0.092 | 10.310 / 11.413 |
| Random sizes and locks | 500 | 0.104 / 0.169 | 5.238 / 5.409 |
| Compact | 500 | 0.017 / 0.020 | 0.386 / 0.425 |
| List reflow | 500 | 0.015 / 0.017 | 0.194 / 0.217 |
| Collision chain | 500 | 0.011 / 0.012 | 0.478 / 0.585 |
| Identical origins | 500 | 0.015 / 0.022 | 48.526 / 55.530 |
| 12 → 1 column | 500 | 0.012 / 0.018 | 46.146 / 64.106 |
| Packed grid | 1000 | 0.00397 / 0.012 | 1.209 / 1.652 |
| Sparse rows | 1000 | 0.030 / 0.041 | 1.230 / 1.634 |
| Locked obstacles | 1000 | 0.00334 / 0.00453 | 1.082 / 1.432 |
| Automatic placement | 1000 | 0.024 / 0.027 | 1.539 / 1.908 |
| Mixed-size auto-placement | 1000 | 0.093 / 0.182 | 58.287 / 61.984 |
| Random sizes and locks | 1000 | 0.271 / 0.436 | 41.061 / 41.772 |
| Compact | 1000 | 0.025 / 0.029 | 1.093 / 1.165 |
| List reflow | 1000 | 0.026 / 0.032 | 0.552 / 0.557 |
| Collision chain | 1000 | 0.019 / 0.022 | 1.587 / 1.796 |
| Identical origins | 1000 | 0.019 / 0.020 | — |
| 12 → 1 column | 1000 | 0.021 / 0.024 | — |
| Packed grid | 2500 | 0.00737 / 0.00954 | — |
| Sparse rows | 2500 | 0.076 / 0.077 | — |
| Locked obstacles | 2500 | 0.00737 / 0.00811 | — |
| Automatic placement | 2500 | 0.056 / 0.074 | — |
| Mixed-size auto-placement | 2500 | 0.476 / 0.524 | — |
| Random sizes and locks | 2500 | 1.265 / 1.425 | — |
| Compact | 2500 | 0.064 / 0.084 | — |
| List reflow | 2500 | 0.065 / 0.084 | — |
| Collision chain | 2500 | 0.049 / 0.062 | — |
| Identical origins | 2500 | 0.049 / 0.052 | — |
| 12 → 1 column | 2500 | 0.052 / 0.061 | — |
| Packed grid | 5000 | 0.015 / 0.015 | — |
| Sparse rows | 5000 | 0.164 / 0.169 | — |
| Locked obstacles | 5000 | 0.015 / 0.015 | — |
| Automatic placement | 5000 | 0.113 / 0.135 | — |
| Mixed-size auto-placement | 5000 | 1.047 / 1.164 | — |
| Random sizes and locks | 5000 | 3.273 / 3.484 | — |
| Compact | 5000 | 0.127 / 0.171 | — |
| List reflow | 5000 | 0.135 / 0.139 | — |
| Collision chain | 5000 | 0.100 / 0.110 | — |
| Identical origins | 5000 | 0.102 / 0.106 | — |
| 12 → 1 column | 5000 | 0.110 / 0.130 | — |
| Packed grid | 10000 | 0.029 / 0.030 | — |
| Sparse rows | 10000 | 0.331 / 0.372 | — |
| Locked obstacles | 10000 | 0.028 / 0.033 | — |
| Automatic placement | 10000 | 0.223 / 0.229 | — |
| Mixed-size auto-placement | 10000 | 2.497 / 2.917 | — |
| Random sizes and locks | 10000 | 7.598 / 7.916 | — |
| Compact | 10000 | 0.251 / 0.268 | — |
| List reflow | 10000 | 0.256 / 0.307 | — |
| Collision chain | 10000 | 0.188 / 0.240 | — |
| Identical origins | 10000 | 0.191 / 0.233 | — |
| 12 → 1 column | 10000 | 0.205 / 0.218 | — |
| Packed grid | 25000 | 0.071 / 0.074 | — |
| Sparse rows | 25000 | 0.950 / 1.027 | — |
| Locked obstacles | 25000 | 0.072 / 0.080 | — |
| Automatic placement | 25000 | 0.557 / 0.580 | — |
| Compact | 25000 | 0.628 / 0.645 | — |
| List reflow | 25000 | 0.637 / 0.919 | — |
| Collision chain | 25000 | 0.485 / 0.631 | — |
| Identical origins | 25000 | 0.511 / 0.591 | — |
| 12 → 1 column | 25000 | 0.545 / 0.727 | — |
| Packed grid | 50000 | 0.156 / 0.200 | — |
| Sparse rows | 50000 | 1.922 / 2.533 | — |
| Locked obstacles | 50000 | 0.154 / 0.208 | — |
| Automatic placement | 50000 | 1.185 / 1.240 | — |
| Compact | 50000 | 1.341 / 1.394 | — |
| List reflow | 50000 | 1.381 / 1.512 | — |
| Collision chain | 50000 | 1.004 / 1.120 | — |
| Identical origins | 50000 | 0.994 / 1.210 | — |
| 12 → 1 column | 50000 | 1.119 / 1.398 | — |
| Packed grid | 100000 | 0.310 / 0.328 | — |
| Sparse rows | 100000 | 4.289 / 4.929 | — |
| Locked obstacles | 100000 | 0.303 / 0.384 | — |
| Automatic placement | 100000 | 2.450 / 2.785 | — |
| Compact | 100000 | 2.814 / 3.659 | — |
| List reflow | 100000 | 2.808 / 3.060 | — |
| Collision chain | 100000 | 2.160 / 2.476 | — |
| Identical origins | 100000 | 2.093 / 2.446 | — |
| 12 → 1 column | 100000 | 2.261 / 2.547 | — |

## Reproduction

Run `npm run build && npm run live && npm run live-report`. The initial Hemogrid comparison requires the archived artifacts under .reference/initial.

Raw data includes [matrix](matrix.json), [mixed and collision](scenarios.json), [gestures](interactions.json), [swaps](dense.json), [windowed](windowed.json), [solver](solver.json). The [original benchmark protocol](README.md) runs separately for continuity. The measurements are workload-specific and do not establish a world record or a general speed guarantee.

# Hemogrid performance study

Apple M5 Pro · Chromium 153.0.8010.12 · Node v26.8.1

All durations are in milliseconds. Lower is faster. Paired values show median / p95. A dash means no sample. [Interactive results and live grid](https://hemogrid.dev/performance.html) are available.

The harness loaded the deployed Hemogrid modules and styles for [engine 0c44e2d](api-build.json) over HTTPS. The comparison fixture and reference bundles were served by Playwright. The solver test instantiated the downloaded production Wasm in Node. Previous refers to the saved initial implementation in these tables. See the [production motion report](REPORT.md) for a separate comparison with the previous public release.

## Browser API operations

Hemogrid had a lower median in **109 of 109** paired cases against GridStack 14.1.2 and a lower p95 in **109 of 109**. Against the saved Hemogrid build, 109 of 109 medians were lower. These counts describe the browser API matrix only. They exclude gesture timings, isolated Wasm and unpaired scale tests. Several small differences approach timer resolution.

The matrix uses absolute positioning, 12 columns, 48 px cells, 4 px margins, a 960 px board and animations off. Each engine runs in a separate tab. The runner activates the tab, rotates order across nine rounds and records 45 cycles after two warmups. Each cycle starts fresh. Chromium performs a forced layout after each mutation. Area queries and JSON serialization omit that read. Every size starts with 1 × 1 widgets in ten occupied columns. The move alternates the last widget between the last and first row. Resize alternates widths. Reverse by ID reloads all positions and checks every identity. Validation also checks node count, DOM links, bounds and overlap. Packing strategies can yield different valid placements.

The move and resize samples average nine operations at 10–100 widgets, three at 250–1,000 and one at larger sizes. Cell height averages two operations, serialization averages ⌈500 / count⌉ with a minimum of one. Repeated reflow tests stop at 500 widgets, batch and reorder at 1,000, and stock comparisons at 2,500 to bound synchronous browser work. Results at 5,000 and 10,000 are capacity observations for the full DOM. The p95 is the third-largest of 45 samples. The [nine-sample pilot](../pilot.json) is retained separately because it was insufficient to estimate the tail.

| Operation | Widgets | Hemogrid | Previous | GridStack 14.1.2 |
|---|---:|---:|---:|---:|
| Load | 10 | 0.085 / 0.175 | 0.095 / 0.205 | 0.170 / 0.315 |
| Move | 10 | 0.00722 / 0.011 | 0.019 / 0.024 | 0.022 / 0.031 |
| Resize | 10 | 0.00889 / 0.011 | 0.021 / 0.029 | 0.023 / 0.025 |
| Add at position | 10 | 0.020 / 0.030 | 0.030 / 0.045 | 0.035 / 0.050 |
| Remove one | 10 | 0.01000 / 0.015 | 0.020 / 0.030 | 0.025 / 0.040 |
| Auto-place | 10 | 0.015 / 0.025 | 0.030 / 0.035 | 0.035 / 0.045 |
| Area queries ×256 | 10 | 0.01000 / 0.020 | 0.085 / 0.095 | 0.060 / 0.070 |
| Batch add 32 | 10 | 0.215 / 0.245 | 0.265 / 0.300 | 0.545 / 0.850 |
| Batch remove 32 | 10 | 0.045 / 0.060 | 0.065 / 0.090 | 0.095 / 0.275 |
| Reverse by ID | 10 | 0.025 / 0.040 | 0.035 / 0.045 | 0.150 / 0.190 |
| Compact | 10 | 0.00500 / 0.010 | 0.015 / 0.020 | 0.015 / 0.025 |
| List reflow | 10 | 0.00500 / 0.010 | 0.015 / 0.020 | 0.010 / 0.015 |
| Cell height | 10 | 0.027 / 0.035 | 0.035 / 0.038 | 0.050 / 0.055 |
| Narrow to 6 | 10 | 0.040 / 0.055 | 0.050 / 0.085 | 0.160 / 0.185 |
| Restore to 12 | 10 | 0.040 / 0.050 | 0.050 / 0.070 | 0.110 / 0.125 |
| Serialize | 10 | 0.00170 / 0.00210 | 0.00180 / 0.00460 | 0.011 / 0.015 |
| Remove all | 10 | 0.015 / 0.025 | 0.020 / 0.035 | 0.035 / 0.065 |
| Load | 50 | 0.375 / 0.550 | 0.430 / 0.670 | 0.795 / 1.125 |
| Move | 50 | 0.016 / 0.021 | 0.077 / 0.093 | 0.222 / 0.304 |
| Resize | 50 | 0.017 / 0.019 | 0.078 / 0.109 | 0.056 / 0.073 |
| Add at position | 50 | 0.030 / 0.045 | 0.100 / 0.145 | 0.255 / 0.385 |
| Remove one | 50 | 0.020 / 0.025 | 0.080 / 0.115 | 0.060 / 0.115 |
| Auto-place | 50 | 0.025 / 0.030 | 0.090 / 0.110 | 0.235 / 0.335 |
| Area queries ×256 | 50 | 0.00500 / 0.015 | 0.360 / 0.405 | 0.140 / 0.160 |
| Batch add 32 | 50 | 0.240 / 0.385 | 0.395 / 0.630 | 0.815 / 1.100 |
| Batch remove 32 | 50 | 0.070 / 0.100 | 0.170 / 0.235 | 0.150 / 0.205 |
| Reverse by ID | 50 | 0.100 / 0.120 | 0.145 / 0.280 | 0.795 / 1.010 |
| Compact | 50 | 0.075 / 0.085 | 0.090 / 0.100 | 0.260 / 0.315 |
| List reflow | 50 | 0.010 / 0.015 | 0.060 / 0.075 | 0.070 / 0.075 |
| Cell height | 50 | 0.120 / 0.175 | 0.148 / 0.175 | 0.220 / 0.317 |
| Narrow to 6 | 50 | 0.170 / 0.215 | 0.220 / 0.280 | 1.655 / 2.110 |
| Restore to 12 | 50 | 0.165 / 0.230 | 0.210 / 0.265 | 0.565 / 0.750 |
| Serialize | 50 | 0.00850 / 0.013 | 0.00900 / 0.013 | 0.056 / 0.106 |
| Remove all | 50 | 0.050 / 0.105 | 0.060 / 0.105 | 0.165 / 0.240 |
| Load | 100 | 0.770 / 1.070 | 0.935 / 1.340 | 1.895 / 2.415 |
| Move | 100 | 0.031 / 0.038 | 0.171 / 0.209 | 0.523 / 0.651 |
| Resize | 100 | 0.029 / 0.034 | 0.164 / 0.204 | 0.138 / 0.163 |
| Add at position | 100 | 0.060 / 0.095 | 0.225 / 0.285 | 0.620 / 0.735 |
| Remove one | 100 | 0.040 / 0.050 | 0.180 / 0.235 | 0.150 / 0.185 |
| Auto-place | 100 | 0.045 / 0.055 | 0.190 / 0.250 | 0.545 / 0.715 |
| Area queries ×256 | 100 | 0.00500 / 0.025 | 0.745 / 0.835 | 0.270 / 0.310 |
| Batch add 32 | 100 | 0.285 / 0.435 | 0.675 / 1.015 | 1.360 / 1.660 |
| Batch remove 32 | 100 | 0.125 / 0.180 | 0.370 / 0.505 | 0.295 / 0.420 |
| Reverse by ID | 100 | 0.220 / 0.295 | 0.340 / 0.450 | 2.090 / 2.710 |
| Compact | 100 | 0.165 / 0.225 | 0.210 / 0.275 | 0.720 / 0.880 |
| List reflow | 100 | 0.025 / 0.035 | 0.135 / 0.170 | 0.195 / 0.220 |
| Cell height | 100 | 0.245 / 0.307 | 0.322 / 0.423 | 0.508 / 0.655 |
| Narrow to 6 | 100 | 0.345 / 0.455 | 0.535 / 0.755 | 6.790 / 7.430 |
| Restore to 12 | 100 | 0.335 / 0.435 | 0.480 / 0.690 | 1.515 / 1.895 |
| Serialize | 100 | 0.021 / 0.030 | 0.024 / 0.032 | 0.128 / 0.147 |
| Remove all | 100 | 0.120 / 0.190 | 0.165 / 0.225 | 0.365 / 0.525 |
| Load | 250 | 1.880 / 3.040 | 2.275 / 3.270 | 5.750 / 7.860 |
| Move | 250 | 0.080 / 0.103 | 0.467 / 0.663 | 1.762 / 2.570 |
| Resize | 250 | 0.067 / 0.083 | 0.437 / 0.625 | 0.580 / 0.758 |
| Add at position | 250 | 0.095 / 0.140 | 0.490 / 0.830 | 1.800 / 2.425 |
| Remove one | 250 | 0.080 / 0.105 | 0.445 / 0.670 | 0.575 / 0.795 |
| Auto-place | 250 | 0.080 / 0.115 | 0.475 / 0.685 | 1.720 / 2.260 |
| Area queries ×256 | 250 | 0.01000 / 0.025 | 2.100 / 2.815 | 0.625 / 0.775 |
| Batch add 32 | 250 | 0.365 / 0.555 | 1.185 / 2.235 | 3.170 / 4.040 |
| Batch remove 32 | 250 | 0.245 / 0.380 | 0.875 / 1.260 | 0.830 / 1.115 |
| Reverse by ID | 250 | 0.510 / 0.680 | 0.860 / 1.275 | 6.940 / 8.860 |
| Compact | 250 | 0.415 / 0.505 | 0.550 / 0.740 | 2.480 / 3.240 |
| List reflow | 250 | 0.050 / 0.095 | 0.350 / 0.500 | 0.990 / 1.270 |
| Cell height | 250 | 0.638 / 0.973 | 0.840 / 1.227 | 1.467 / 1.973 |
| Narrow to 6 | 250 | 0.850 / 1.205 | 1.650 / 2.370 | 60.795 / 78.245 |
| Restore to 12 | 250 | 0.885 / 1.225 | 1.255 / 1.875 | 5.280 / 7.525 |
| Serialize | 250 | 0.055 / 0.087 | 0.065 / 0.098 | 0.340 / 0.447 |
| Remove all | 250 | 0.260 / 0.365 | 0.395 / 0.630 | 0.795 / 1.045 |
| Load | 500 | 3.680 / 7.455 | 4.380 / 5.880 | 13.700 / 15.750 |
| Move | 500 | 0.145 / 0.182 | 0.962 / 1.267 | 4.135 / 5.853 |
| Resize | 500 | 0.122 / 0.140 | 0.950 / 1.245 | 1.775 / 1.938 |
| Add at position | 500 | 0.175 / 0.235 | 1.010 / 1.310 | 4.270 / 5.210 |
| Remove one | 500 | 0.140 / 0.275 | 0.940 / 1.185 | 1.780 / 1.985 |
| Auto-place | 500 | 0.145 / 0.350 | 0.960 / 1.215 | 4.060 / 4.755 |
| Area queries ×256 | 500 | 0.015 / 0.030 | 3.600 / 5.000 | 1.035 / 1.115 |
| Batch add 32 | 500 | 0.510 / 0.795 | 2.090 / 2.705 | 6.705 / 7.730 |
| Batch remove 32 | 500 | 0.495 / 0.645 | 1.685 / 2.075 | 2.160 / 2.565 |
| Reverse by ID | 500 | 0.990 / 1.525 | 1.670 / 2.825 | 17.495 / 20.085 |
| Compact | 500 | 0.795 / 0.975 | 1.145 / 1.830 | 6.215 / 7.290 |
| List reflow | 500 | 0.100 / 0.160 | 0.720 / 0.955 | 3.270 / 3.555 |
| Cell height | 500 | 1.322 / 3.587 | 1.642 / 2.903 | 3.067 / 4.705 |
| Narrow to 6 | 500 | 1.750 / 4.260 | 5.110 / 6.195 | 362.590 / 384.835 |
| Restore to 12 | 500 | 1.875 / 3.660 | 2.555 / 3.680 | 13.085 / 15.130 |
| Serialize | 500 | 0.145 / 0.200 | 0.170 / 0.255 | 0.670 / 0.730 |
| Remove all | 500 | 0.510 / 0.655 | 0.935 / 1.155 | 1.450 / 1.680 |
| Load | 1000 | 7.245 / 9.400 | 9.005 / 11.015 | 41.550 / 46.730 |
| Move | 1000 | 0.248 / 0.302 | 2.337 / 3.117 | 12.408 / 15.123 |
| Resize | 1000 | 0.232 / 0.260 | 2.235 / 3.110 | 6.372 / 7.033 |
| Add at position | 1000 | 0.295 / 0.365 | 2.325 / 2.760 | 12.200 / 15.170 |
| Remove one | 1000 | 0.265 / 0.300 | 2.230 / 2.675 | 6.455 / 7.055 |
| Auto-place | 1000 | 0.265 / 0.300 | 2.280 / 2.720 | 12.090 / 15.375 |
| Area queries ×256 | 1000 | 0.015 / 0.030 | 6.695 / 7.965 | 1.925 / 2.025 |
| Batch add 32 | 1000 | 0.760 / 1.060 | 4.195 / 4.790 | 18.655 / 21.545 |
| Batch remove 32 | 1000 | 0.840 / 1.075 | 3.635 / 4.295 | 7.180 / 7.960 |
| Reverse by ID | 1000 | 1.845 / 2.350 | 3.770 / 4.595 | 54.430 / 59.895 |
| Compact | 1000 | 1.495 / 1.745 | 2.805 / 3.470 | 19.030 / 20.690 |
| List reflow | 1000 | 0.180 / 0.280 | 1.680 / 1.895 | 12.715 / 13.820 |
| Cell height | 1000 | 2.563 / 3.947 | 3.165 / 3.803 | 6.322 / 8.125 |
| Serialize | 1000 | 0.275 / 0.355 | 0.380 / 0.515 | 1.380 / 1.575 |
| Remove all | 1000 | 0.885 / 1.045 | 2.700 / 3.110 | 2.745 / 3.935 |
| Load | 2500 | 18.640 / 26.730 | 26.905 / 36.460 | 193.535 / 215.455 |
| Move | 2500 | 0.790 / 1.090 | 9.755 / 11.935 | 62.270 / 73.455 |
| Resize | 2500 | 0.640 / 0.850 | 9.325 / 11.965 | 38.100 / 41.825 |
| Add at position | 2500 | 0.765 / 0.930 | 9.280 / 10.455 | 61.695 / 70.525 |
| Remove one | 2500 | 0.725 / 0.885 | 9.110 / 10.475 | 38.100 / 41.515 |
| Auto-place | 2500 | 0.715 / 2.095 | 9.360 / 10.860 | 62.210 / 70.300 |
| Area queries ×256 | 2500 | 0.015 / 0.035 | 16.500 / 17.850 | 3.875 / 4.175 |
| Serialize | 2500 | 0.580 / 0.850 | 0.920 / 1.070 | 2.180 / 3.480 |
| Remove all | 2500 | 2.280 / 2.705 | 2.950 / 3.375 | 7.600 / 14.455 |
| Load | 5000 | 38.360 / 46.425 | — | — |
| Move | 5000 | 1.885 / 2.835 | — | — |
| Resize | 5000 | 1.470 / 1.760 | — | — |
| Add at position | 5000 | 1.565 / 2.085 | — | — |
| Remove one | 5000 | 1.565 / 2.045 | — | — |
| Auto-place | 5000 | 1.500 / 2.210 | — | — |
| Area queries ×256 | 5000 | 0.015 / 0.035 | — | — |
| Serialize | 5000 | 1.075 / 1.455 | — | — |
| Remove all | 5000 | 4.650 / 5.240 | — | — |
| Load | 10000 | 78.305 / 103.975 | — | — |
| Move | 10000 | 4.325 / 6.130 | — | — |
| Resize | 10000 | 3.320 / 4.460 | — | — |
| Add at position | 10000 | 3.850 / 5.875 | — | — |
| Remove one | 10000 | 3.990 / 5.755 | — | — |
| Auto-place | 10000 | 3.880 / 8.465 | — | — |
| Area queries ×256 | 10000 | 0.020 / 0.035 | — | — |
| Serialize | 10000 | 2.095 / 2.935 | — | — |
| Remove all | 10000 | 9.345 / 10.250 | — | — |

## Mixed layouts and collision stress

Hemogrid had a lower median in **21 of 21** paired cases and a lower p95 in **21 of 21**. Each size uses 24 samples after two warmup cycles per round. Four rounds alternate implementation order. The first grid fills all rows with variable-width, variable-height widgets, locks every seventeenth and uses RTL. The suite checks that the next automatic widget cannot fit, then parses and reloads the serialized state. The second grid grows the first full-width widget to push all its neighbors down, then removes the first widget. The final grid switches from sparse float placement to top gravity. Geometry assertions run outside the timers.

| Operation | Widgets | Hemogrid | GridStack 14.1.2 |
|---|---:|---:|---:|
| RTL mixed load | 20 | 0.195 / 0.320 | 0.342 / 0.675 |
| Reject over capacity | 20 | 0.00500 / 0.010 | 0.035 / 0.040 |
| Reload serialized state | 20 | 0.025 / 0.040 | 0.223 / 0.280 |
| Resize through stack | 20 | 0.065 / 0.095 | 0.183 / 0.225 |
| Remove stack head | 20 | 0.060 / 0.090 | 0.135 / 0.160 |
| Sparse float load | 20 | 0.167 / 0.250 | 0.300 / 0.350 |
| Enable gravity | 20 | 0.035 / 0.055 | 0.070 / 0.400 |
| RTL mixed load | 100 | 0.908 / 1.215 | 1.745 / 2.735 |
| Reject over capacity | 100 | 0.023 / 0.030 | 0.338 / 0.460 |
| Reload serialized state | 100 | 0.078 / 0.115 | 3.723 / 5.240 |
| Resize through stack | 100 | 0.227 / 0.310 | 1.355 / 2.350 |
| Remove stack head | 100 | 0.212 / 0.360 | 0.983 / 1.200 |
| Sparse float load | 100 | 0.713 / 1.165 | 1.680 / 2.460 |
| Enable gravity | 100 | 0.175 / 0.275 | 2.148 / 2.450 |
| RTL mixed load | 200 | 1.713 / 2.175 | 3.625 / 4.740 |
| Reject over capacity | 200 | 0.030 / 0.045 | 0.832 / 1.190 |
| Reload serialized state | 200 | 0.125 / 0.195 | 12.645 / 13.920 |
| Resize through stack | 200 | 0.393 / 0.490 | 3.590 / 5.045 |
| Remove stack head | 200 | 0.375 / 0.480 | 2.433 / 2.925 |
| Sparse float load | 200 | 1.313 / 1.580 | 3.428 / 4.135 |
| Enable gravity | 200 | 0.340 / 0.420 | 11.103 / 13.930 |

## Real mouse gestures

Ten gestures after two warmups. Each Playwright gesture moves 80 pixels in eight steps. The probe sits beside the other widgets in a 980 × 780 px scroll parent. Alternating directions verify the final position and size each time. Duration includes automation and browser pacing. Release spans pointerup to the first animation frame callback with a layout read. Gaps count intervals longer than 25 ms between consecutive delivered pointer moves. These are input delivery gaps, not dropped-frame counts.

| Engine | Widgets | Action | Duration | Release | Move spacing | Gaps >25 ms |
|---|---:|---:|---:|---:|---:|---:|
| GridStack | 100 | Drag | 149.313 / 149.950 | 14.443 / 15.980 | 16.660 / 17.000 | 0 / 70 |
| GridStack | 100 | Resize | 149.332 / 150.250 | 14.345 / 15.030 | 16.675 / 17.480 | 0 / 70 |
| Previous | 100 | Drag | 149.060 / 150.440 | 13.685 / 15.485 | 16.683 / 17.505 | 0 / 70 |
| Previous | 100 | Resize | 149.610 / 150.265 | 15.120 / 15.885 | 16.678 / 17.165 | 0 / 70 |
| Hemogrid | 100 | Drag | 149.055 / 150.140 | 15.628 / 16.370 | 16.678 / 17.390 | 0 / 70 |
| Hemogrid | 100 | Resize | 149.077 / 150.645 | 13.767 / 16.055 | 16.700 / 17.560 | 0 / 70 |
| Previous | 1000 | Drag | 149.662 / 150.340 | 12.148 / 12.415 | 16.735 / 17.485 | 0 / 70 |
| Previous | 1000 | Resize | 158.082 / 166.635 | 13.630 / 13.950 | 16.678 / 33.820 | 5 / 70 |
| Hemogrid | 1000 | Drag | 149.617 / 150.430 | 11.995 / 12.340 | 16.692 / 17.555 | 0 / 70 |
| Hemogrid | 1000 | Resize | 149.533 / 150.025 | 11.682 / 12.535 | 16.655 / 17.730 | 0 / 70 |
| GridStack | 1000 | Drag | 148.932 / 149.530 | 14.860 / 15.850 | 16.635 / 17.670 | 0 / 70 |
| GridStack | 1000 | Resize | 149.372 / 149.930 | 13.793 / 14.440 | 16.660 / 16.875 | 0 / 70 |
| Hemogrid | 10000 | Drag | 323.572 / 336.385 | 14.965 / 17.290 | 33.617 / 58.335 | 70 / 70 |
| Hemogrid | 10000 | Resize | 302.435 / 366.475 | 7.682 / 16.970 | 33.808 / 50.555 | 70 / 70 |
| Windowed | 10000 | Drag | 149.640 / 150.330 | 13.450 / 15.250 | 16.685 / 17.230 | 0 / 70 |
| Windowed | 10000 | Resize | 149.567 / 149.720 | 12.245 / 13.000 | 16.695 / 17.120 | 0 / 70 |
| Windowed | 100000 | Drag | 149.658 / 150.190 | 13.493 / 15.385 | 16.735 / 17.685 | 0 / 70 |
| Windowed | 100000 | Resize | 149.750 / 150.725 | 12.713 / 13.475 | 16.690 / 17.555 | 0 / 70 |

### Swapping occupied cells

Ten windowed mouse gestures after two warmups move the first widget into an occupied adjacent cell and back. The runner verifies both widget identities after every swap. These measurements include input pacing.

| Widgets | Windowed swap |
|---|---:|
| 1000 | 149.547 / 150.315 |
| 10000 | 149.402 / 149.660 |
| 100000 | 149.528 / 149.890 |

## Windowing and scroll correctness

An independent browser pass checks 24 jumps across the grid, tests DOM identity after a return trip, verifies saved content and performs real drag and resize. Load, save and clear are single observations per size. Resize includes 32 alternating edits to the final widget. Peak mounted is the highest sampled count after each scroll jump. The implementation creates elements on demand and retains previously visited elements when they scroll out of view. It does not bound total memory independently of widget count.

| Widgets | Load | Peak mounted | Resize | Save | Clear |
|---|---:|---:|---:|---:|---:|
| 1000 | 11.220 | 320 | 0.100 / 0.330 | 0.635 | 0.560 |
| 10000 | 10.060 | 320 | 0.100 / 0.155 | 2.685 | 2.670 |
| 50000 | 21.175 | 320 | 0.100 / 0.150 | 5.680 | 3.645 |
| 100000 | 37.160 | 320 | 0.095 / 0.150 | 9.495 | 3.825 |

## Blood WebAssembly solver

Node instantiates the compiled module directly. Each transaction includes copying ten 32-bit fields per widget and calling grid_layout. It excludes DOM, serialization and fixture generation. The harness warms the module, calibrates repetitions per sample, discards three warmups and measures 20 samples. It checks bounds and overlaps, and compares output bytes where the previous build was measured. For expensive cases the old build stops at 1,000 widgets or 500 for identical origins and one-column collapse. Mixed profiles stop at 10,000. The stable-layout path validates in place when no movement is necessary. A pile gives every widget the same position, a chain grows the first widget into a stack, and a mosaic requests first-fit placement for variable widths and heights.

| Workload | Widgets | Hemogrid | Previous |
|---|---:|---:|---:|
| Packed grid | 10 | 0.00020 / 0.00041 | 0.00101 / 0.00232 |
| Sparse rows | 10 | 0.00013 / 0.00017 | 0.00038 / 0.00045 |
| Locked obstacles | 10 | 0.00012 / 0.00016 | 0.00048 / 0.00054 |
| Automatic placement | 10 | 0.00047 / 0.00053 | 0.00050 / 0.00055 |
| Mixed-size auto-placement | 10 | 0.00062 / 0.00067 | 0.00061 / 0.00071 |
| Random sizes and locks | 10 | 0.00083 / 0.00093 | 0.00065 / 0.00073 |
| Compact | 10 | 0.00055 / 0.00091 | 0.00050 / 0.00059 |
| List reflow | 10 | 0.00060 / 0.00093 | 0.00045 / 0.00080 |
| Collision chain | 10 | 0.00040 / 0.00094 | 0.00055 / 0.00083 |
| Identical origins | 10 | 0.00038 / 0.00046 | 0.00073 / 0.00086 |
| 12 → 1 column | 10 | 0.00035 / 0.00041 | 0.00075 / 0.00082 |
| Packed grid | 100 | 0.00037 / 0.00046 | 0.011 / 0.013 |
| Sparse rows | 100 | 0.00258 / 0.00272 | 0.011 / 0.011 |
| Locked obstacles | 100 | 0.00036 / 0.00042 | 0.012 / 0.012 |
| Automatic placement | 100 | 0.00245 / 0.00252 | 0.017 / 0.018 |
| Mixed-size auto-placement | 100 | 0.00818 / 0.00935 | 0.111 / 0.131 |
| Random sizes and locks | 100 | 0.00772 / 0.00788 | 0.042 / 0.047 |
| Compact | 100 | 0.00269 / 0.00284 | 0.015 / 0.015 |
| List reflow | 100 | 0.00275 / 0.00291 | 0.00869 / 0.00889 |
| Collision chain | 100 | 0.00208 / 0.00218 | 0.018 / 0.018 |
| Identical origins | 100 | 0.00209 / 0.00222 | 0.367 / 0.377 |
| 12 → 1 column | 100 | 0.00221 / 0.00232 | 0.331 / 0.342 |
| Packed grid | 500 | 0.00144 / 0.00152 | 0.223 / 0.226 |
| Sparse rows | 500 | 0.014 / 0.014 | 0.220 / 0.223 |
| Locked obstacles | 500 | 0.00143 / 0.00152 | 0.239 / 0.245 |
| Automatic placement | 500 | 0.011 / 0.011 | 0.364 / 0.373 |
| Mixed-size auto-placement | 500 | 0.044 / 0.045 | 7.759 / 7.949 |
| Random sizes and locks | 500 | 0.080 / 0.081 | 4.252 / 4.355 |
| Compact | 500 | 0.013 / 0.013 | 0.298 / 0.302 |
| List reflow | 500 | 0.013 / 0.014 | 0.153 / 0.157 |
| Collision chain | 500 | 0.00978 / 0.014 | 0.406 / 0.422 |
| Identical origins | 500 | 0.00955 / 0.00989 | 42.103 / 42.553 |
| 12 → 1 column | 500 | 0.010 / 0.011 | 38.867 / 40.178 |
| Packed grid | 1000 | 0.00276 / 0.00294 | 0.868 / 0.894 |
| Sparse rows | 1000 | 0.027 / 0.029 | 0.868 / 0.888 |
| Locked obstacles | 1000 | 0.00276 / 0.00279 | 0.934 / 0.947 |
| Automatic placement | 1000 | 0.023 / 0.023 | 1.419 / 1.461 |
| Mixed-size auto-placement | 1000 | 0.091 / 0.120 | 55.704 / 56.564 |
| Random sizes and locks | 1000 | 0.246 / 0.433 | 39.910 / 40.489 |
| Compact | 1000 | 0.025 / 0.026 | 1.139 / 1.158 |
| List reflow | 1000 | 0.025 / 0.026 | 0.573 / 0.583 |
| Collision chain | 1000 | 0.019 / 0.019 | 1.562 / 1.601 |
| Identical origins | 1000 | 0.019 / 0.020 | — |
| 12 → 1 column | 1000 | 0.021 / 0.021 | — |
| Packed grid | 2500 | 0.00748 / 0.00777 | — |
| Sparse rows | 2500 | 0.077 / 0.078 | — |
| Locked obstacles | 2500 | 0.00738 / 0.00775 | — |
| Automatic placement | 2500 | 0.056 / 0.057 | — |
| Mixed-size auto-placement | 2500 | 0.432 / 0.542 | — |
| Random sizes and locks | 2500 | 1.240 / 1.337 | — |
| Compact | 2500 | 0.063 / 0.065 | — |
| List reflow | 2500 | 0.064 / 0.067 | — |
| Collision chain | 2500 | 0.047 / 0.050 | — |
| Identical origins | 2500 | 0.048 / 0.049 | — |
| 12 → 1 column | 2500 | 0.052 / 0.053 | — |
| Packed grid | 5000 | 0.015 / 0.015 | — |
| Sparse rows | 5000 | 0.158 / 0.170 | — |
| Locked obstacles | 5000 | 0.015 / 0.015 | — |
| Automatic placement | 5000 | 0.114 / 0.117 | — |
| Mixed-size auto-placement | 5000 | 1.010 / 1.043 | — |
| Random sizes and locks | 5000 | 3.191 / 3.393 | — |
| Compact | 5000 | 0.127 / 0.130 | — |
| List reflow | 5000 | 0.129 / 0.133 | — |
| Collision chain | 5000 | 0.095 / 0.097 | — |
| Identical origins | 5000 | 0.096 / 0.097 | — |
| 12 → 1 column | 5000 | 0.103 / 0.105 | — |
| Packed grid | 10000 | 0.029 / 0.030 | — |
| Sparse rows | 10000 | 0.355 / 0.363 | — |
| Locked obstacles | 10000 | 0.028 / 0.029 | — |
| Automatic placement | 10000 | 0.224 / 0.228 | — |
| Mixed-size auto-placement | 10000 | 2.449 / 2.496 | — |
| Random sizes and locks | 10000 | 7.372 / 7.526 | — |
| Compact | 10000 | 0.255 / 0.268 | — |
| List reflow | 10000 | 0.253 / 0.258 | — |
| Collision chain | 10000 | 0.189 / 0.193 | — |
| Identical origins | 10000 | 0.191 / 0.195 | — |
| 12 → 1 column | 10000 | 0.204 / 0.208 | — |
| Packed grid | 25000 | 0.072 / 0.121 | — |
| Sparse rows | 25000 | 0.984 / 1.028 | — |
| Locked obstacles | 25000 | 0.070 / 0.072 | — |
| Automatic placement | 25000 | 0.553 / 0.566 | — |
| Compact | 25000 | 0.628 / 0.646 | — |
| List reflow | 25000 | 0.637 / 0.648 | — |
| Collision chain | 25000 | 0.474 / 0.484 | — |
| Identical origins | 25000 | 0.476 / 0.489 | — |
| 12 → 1 column | 25000 | 0.509 / 0.518 | — |
| Packed grid | 50000 | 0.143 / 0.147 | — |
| Sparse rows | 50000 | 2.131 / 2.171 | — |
| Locked obstacles | 50000 | 0.141 / 0.144 | — |
| Automatic placement | 50000 | 1.119 / 1.142 | — |
| Compact | 50000 | 1.260 / 1.327 | — |
| List reflow | 50000 | 1.283 / 1.319 | — |
| Collision chain | 50000 | 0.950 / 0.960 | — |
| Identical origins | 50000 | 0.963 / 0.982 | — |
| 12 → 1 column | 50000 | 1.081 / 1.112 | — |
| Packed grid | 100000 | 0.308 / 0.323 | — |
| Sparse rows | 100000 | 3.628 / 5.011 | — |
| Locked obstacles | 100000 | 0.287 / 0.294 | — |
| Automatic placement | 100000 | 2.242 / 2.264 | — |
| Compact | 100000 | 2.504 / 2.557 | — |
| List reflow | 100000 | 2.576 / 2.594 | — |
| Collision chain | 100000 | 1.936 / 2.021 | — |
| Identical origins | 100000 | 1.980 / 2.041 | — |
| 12 → 1 column | 100000 | 2.091 / 2.110 | — |

## Reproduction

Run `npm run build && npm run live && npm run live-report`. The initial Hemogrid comparison requires the archived artifacts under .reference/initial.

Raw data includes [matrix](matrix.json), [mixed and collision](scenarios.json), [gestures](interactions.json), [swaps](dense.json), [windowed](windowed.json), [solver](solver.json). The [original benchmark protocol](README.md) runs separately for continuity. The measurements are workload-specific and do not establish a world record or a general speed guarantee.

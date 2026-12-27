# Hemogrid performance study

Apple M5 Pro · Chromium 153.0.8010.12 · Node v26.8.1

All durations are in milliseconds. Lower is faster. Paired values show median / p95. A dash means no sample. [Interactive results and live grid](http://127.0.0.1:4719/performance.html) are available while the demo runs.

## Browser API operations

Hemogrid had a lower median in **109 of 109** paired cases against GridStack 14.1.2 and a lower p95 in **109 of 109**. Against the saved Hemogrid build, 108 of 109 medians were lower. These counts describe the browser API matrix only. They exclude gesture timings, isolated Wasm and unpaired scale tests. Several small differences approach timer resolution.

The matrix uses absolute positioning, 12 columns, 48 px cells, 4 px margins, a 960 px board and animations off. Each engine runs in a separate tab. The runner activates the tab, rotates order across nine rounds and records 45 cycles after two warmups. Each cycle starts fresh. Chromium performs a forced layout after each mutation. Area queries and JSON serialization omit that read. Every size starts with 1 × 1 widgets in ten occupied columns. The move alternates the last widget between the last and first row. Resize alternates widths. Reverse by ID reloads all positions and checks every identity. Validation also checks node count, DOM links, bounds and overlap. Packing strategies can yield different valid placements.

The move and resize samples average nine operations at 10–100 widgets, three at 250–1,000 and one at larger sizes. Cell height averages two operations, serialization averages ⌈500 / count⌉ with a minimum of one. Repeated reflow tests stop at 500 widgets, batch and reorder at 1,000, and stock comparisons at 2,500 to bound synchronous browser work. Results at 5,000 and 10,000 are capacity observations for the full DOM. The p95 is the third-largest of 45 samples. The [nine-sample pilot](pilot.json) is retained separately because it was insufficient to estimate the tail.

| Operation | Widgets | Hemogrid | Previous | GridStack 14.1.2 |
|---|---:|---:|---:|---:|
| Load | 10 | 0.085 / 0.185 | 0.100 / 0.230 | 0.170 / 0.325 |
| Move | 10 | 0.00722 / 0.011 | 0.019 / 0.024 | 0.021 / 0.027 |
| Resize | 10 | 0.00833 / 0.01000 | 0.021 / 0.035 | 0.022 / 0.029 |
| Add at position | 10 | 0.020 / 0.030 | 0.035 / 0.050 | 0.040 / 0.055 |
| Remove one | 10 | 0.010 / 0.020 | 0.025 / 0.030 | 0.020 / 0.030 |
| Auto-place | 10 | 0.015 / 0.020 | 0.030 / 0.040 | 0.035 / 0.050 |
| Area queries ×256 | 10 | 0.00500 / 0.020 | 0.085 / 0.115 | 0.055 / 0.070 |
| Batch add 32 | 10 | 0.215 / 0.265 | 0.270 / 0.410 | 0.540 / 0.805 |
| Batch remove 32 | 10 | 0.045 / 0.070 | 0.070 / 0.085 | 0.100 / 0.235 |
| Reverse by ID | 10 | 0.025 / 0.035 | 0.035 / 0.045 | 0.150 / 0.185 |
| Compact | 10 | 0.00500 / 0.010 | 0.015 / 0.020 | 0.015 / 0.020 |
| List reflow | 10 | 0.00500 / 0.010 | 0.015 / 0.020 | 0.010 / 0.020 |
| Cell height | 10 | 0.027 / 0.033 | 0.035 / 0.047 | 0.050 / 0.060 |
| Narrow to 6 | 10 | 0.040 / 0.055 | 0.050 / 0.065 | 0.155 / 0.180 |
| Restore to 12 | 10 | 0.040 / 0.050 | 0.050 / 0.060 | 0.110 / 0.130 |
| Serialize | 10 | 0.00170 / 0.00460 | 0.00180 / 0.00460 | 0.011 / 0.016 |
| Remove all | 10 | 0.020 / 0.050 | 0.020 / 0.060 | 0.040 / 0.075 |
| Load | 50 | 0.355 / 0.620 | 0.420 / 0.665 | 0.790 / 1.105 |
| Move | 50 | 0.016 / 0.021 | 0.074 / 0.090 | 0.222 / 0.285 |
| Resize | 50 | 0.016 / 0.018 | 0.073 / 0.094 | 0.055 / 0.067 |
| Add at position | 50 | 0.030 / 0.045 | 0.095 / 0.135 | 0.265 / 0.365 |
| Remove one | 50 | 0.015 / 0.030 | 0.075 / 0.095 | 0.055 / 0.085 |
| Auto-place | 50 | 0.025 / 0.030 | 0.090 / 0.100 | 0.230 / 0.320 |
| Area queries ×256 | 50 | 0.00500 / 0.010 | 0.350 / 0.380 | 0.165 / 0.220 |
| Batch add 32 | 50 | 0.225 / 0.300 | 0.385 / 0.580 | 0.785 / 1.100 |
| Batch remove 32 | 50 | 0.060 / 0.070 | 0.165 / 0.230 | 0.145 / 0.215 |
| Reverse by ID | 50 | 0.090 / 0.115 | 0.145 / 0.175 | 0.765 / 0.920 |
| Compact | 50 | 0.070 / 0.080 | 0.090 / 0.100 | 0.250 / 0.300 |
| List reflow | 50 | 0.010 / 0.015 | 0.060 / 0.070 | 0.065 / 0.080 |
| Cell height | 50 | 0.115 / 0.125 | 0.145 / 0.165 | 0.217 / 0.265 |
| Narrow to 6 | 50 | 0.165 / 0.200 | 0.220 / 0.405 | 1.550 / 1.935 |
| Restore to 12 | 50 | 0.155 / 0.185 | 0.210 / 0.275 | 0.540 / 0.690 |
| Serialize | 50 | 0.00800 / 0.00950 | 0.00900 / 0.013 | 0.055 / 0.102 |
| Remove all | 50 | 0.050 / 0.070 | 0.060 / 0.090 | 0.145 / 0.230 |
| Load | 100 | 0.635 / 0.790 | 0.805 / 1.125 | 1.560 / 2.245 |
| Move | 100 | 0.026 / 0.029 | 0.144 / 0.176 | 0.448 / 0.684 |
| Resize | 100 | 0.026 / 0.028 | 0.141 / 0.173 | 0.118 / 0.137 |
| Add at position | 100 | 0.040 / 0.065 | 0.190 / 0.270 | 0.495 / 0.655 |
| Remove one | 100 | 0.035 / 0.040 | 0.155 / 0.225 | 0.115 / 0.155 |
| Auto-place | 100 | 0.035 / 0.045 | 0.165 / 0.220 | 0.455 / 0.630 |
| Area queries ×256 | 100 | 0.00500 / 0.020 | 0.675 / 0.705 | 0.240 / 0.370 |
| Batch add 32 | 100 | 0.235 / 0.280 | 0.520 / 0.890 | 1.135 / 1.680 |
| Batch remove 32 | 100 | 0.090 / 0.125 | 0.300 / 0.435 | 0.240 / 0.385 |
| Reverse by ID | 100 | 0.175 / 0.210 | 0.280 / 0.360 | 1.760 / 2.165 |
| Compact | 100 | 0.145 / 0.155 | 0.180 / 0.225 | 0.590 / 0.860 |
| List reflow | 100 | 0.020 / 0.020 | 0.120 / 0.145 | 0.165 / 0.185 |
| Cell height | 100 | 0.195 / 0.225 | 0.273 / 0.370 | 0.433 / 0.585 |
| Narrow to 6 | 100 | 0.295 / 0.365 | 0.430 / 0.620 | 5.780 / 6.520 |
| Restore to 12 | 100 | 0.290 / 0.435 | 0.400 / 0.570 | 1.255 / 1.510 |
| Serialize | 100 | 0.016 / 0.022 | 0.019 / 0.029 | 0.111 / 0.147 |
| Remove all | 100 | 0.090 / 0.145 | 0.120 / 0.165 | 0.305 / 0.470 |
| Load | 250 | 1.660 / 2.410 | 1.940 / 2.635 | 4.970 / 5.175 |
| Move | 250 | 0.070 / 0.092 | 0.407 / 0.458 | 1.447 / 1.662 |
| Resize | 250 | 0.060 / 0.075 | 0.385 / 0.463 | 0.500 / 0.578 |
| Add at position | 250 | 0.095 / 0.125 | 0.430 / 0.500 | 1.555 / 2.250 |
| Remove one | 250 | 0.075 / 0.100 | 0.400 / 0.480 | 0.490 / 0.610 |
| Auto-place | 250 | 0.080 / 0.100 | 0.415 / 0.480 | 1.420 / 1.770 |
| Area queries ×256 | 250 | 0.01000 / 0.030 | 1.880 / 1.945 | 0.700 / 0.810 |
| Batch add 32 | 250 | 0.325 / 0.460 | 1.030 / 1.395 | 2.795 / 3.065 |
| Batch remove 32 | 250 | 0.185 / 0.250 | 0.735 / 0.960 | 0.740 / 1.050 |
| Reverse by ID | 250 | 0.435 / 0.565 | 0.745 / 1.005 | 6.100 / 6.975 |
| Compact | 250 | 0.365 / 0.525 | 0.480 / 0.560 | 2.120 / 2.730 |
| List reflow | 250 | 0.045 / 0.080 | 0.315 / 0.375 | 0.870 / 0.950 |
| Cell height | 250 | 0.558 / 0.775 | 0.740 / 0.945 | 1.205 / 1.458 |
| Narrow to 6 | 250 | 0.770 / 1.025 | 1.440 / 1.910 | 52.925 / 54.995 |
| Restore to 12 | 250 | 0.785 / 1.160 | 1.095 / 1.415 | 4.415 / 5.145 |
| Serialize | 250 | 0.050 / 0.072 | 0.060 / 0.088 | 0.297 / 0.322 |
| Remove all | 250 | 0.245 / 0.325 | 0.345 / 0.560 | 0.705 / 0.825 |
| Load | 500 | 3.480 / 4.600 | 4.240 / 4.810 | 13.305 / 14.005 |
| Move | 500 | 0.135 / 0.158 | 0.948 / 1.018 | 4.028 / 5.697 |
| Resize | 500 | 0.115 / 0.132 | 0.888 / 1.025 | 1.737 / 1.872 |
| Add at position | 500 | 0.165 / 0.195 | 0.985 / 1.140 | 4.280 / 5.575 |
| Remove one | 500 | 0.145 / 0.180 | 0.925 / 1.170 | 1.755 / 1.990 |
| Auto-place | 500 | 0.150 / 0.190 | 0.940 / 1.070 | 4.085 / 5.155 |
| Area queries ×256 | 500 | 0.015 / 0.030 | 3.485 / 3.805 | 1.025 / 1.440 |
| Batch add 32 | 500 | 0.500 / 0.645 | 2.065 / 2.740 | 6.780 / 8.190 |
| Batch remove 32 | 500 | 0.390 / 0.465 | 1.585 / 2.095 | 2.170 / 2.500 |
| Reverse by ID | 500 | 0.895 / 1.035 | 1.620 / 1.945 | 17.565 / 18.315 |
| Compact | 500 | 0.730 / 0.855 | 1.115 / 1.330 | 6.200 / 7.165 |
| List reflow | 500 | 0.085 / 0.150 | 0.690 / 0.760 | 3.150 / 3.450 |
| Cell height | 500 | 1.215 / 1.473 | 1.557 / 2.210 | 2.975 / 3.342 |
| Narrow to 6 | 500 | 1.545 / 2.335 | 5.185 / 5.920 | 346.295 / 365.355 |
| Restore to 12 | 500 | 1.660 / 2.230 | 2.465 / 3.270 | 12.905 / 13.865 |
| Serialize | 500 | 0.140 / 0.185 | 0.170 / 0.265 | 0.660 / 0.720 |
| Remove all | 500 | 0.500 / 0.750 | 0.880 / 1.120 | 1.385 / 1.795 |
| Load | 1000 | 6.925 / 8.565 | 8.980 / 10.195 | 39.635 / 45.485 |
| Move | 1000 | 0.257 / 0.312 | 2.382 / 3.060 | 12.423 / 14.665 |
| Resize | 1000 | 0.235 / 0.258 | 2.322 / 3.040 | 6.452 / 6.640 |
| Add at position | 1000 | 0.330 / 0.435 | 2.400 / 2.780 | 12.400 / 15.060 |
| Remove one | 1000 | 0.290 / 0.365 | 2.315 / 2.715 | 6.630 / 6.905 |
| Auto-place | 1000 | 0.285 / 0.425 | 2.365 / 2.845 | 12.285 / 15.605 |
| Area queries ×256 | 1000 | 0.015 / 0.035 | 6.685 / 7.695 | 1.935 / 2.040 |
| Batch add 32 | 1000 | 0.780 / 2.040 | 4.435 / 4.670 | 18.880 / 20.310 |
| Batch remove 32 | 1000 | 0.730 / 0.950 | 3.765 / 4.215 | 7.310 / 7.570 |
| Reverse by ID | 1000 | 1.865 / 2.130 | 3.830 / 4.430 | 55.990 / 61.665 |
| Compact | 1000 | 1.510 / 1.890 | 2.845 / 3.380 | 19.120 / 20.525 |
| List reflow | 1000 | 0.165 / 0.190 | 1.710 / 2.105 | 12.440 / 13.565 |
| Cell height | 1000 | 2.648 / 2.995 | 3.243 / 3.545 | 6.710 / 7.910 |
| Serialize | 1000 | 0.255 / 0.345 | 0.420 / 0.555 | 1.450 / 1.615 |
| Remove all | 1000 | 0.970 / 1.120 | 2.770 / 3.060 | 2.915 / 3.475 |
| Load | 2500 | 19.200 / 24.305 | 27.460 / 33.470 | 200.205 / 220.120 |
| Move | 2500 | 0.850 / 1.310 | 10.340 / 12.410 | 64.080 / 71.840 |
| Resize | 2500 | 0.650 / 0.790 | 10.225 / 11.045 | 39.145 / 41.730 |
| Add at position | 2500 | 0.825 / 1.265 | 10.680 / 12.265 | 63.905 / 77.080 |
| Remove one | 2500 | 0.780 / 1.060 | 10.270 / 11.925 | 39.030 / 40.945 |
| Auto-place | 2500 | 0.765 / 0.980 | 10.495 / 11.415 | 64.730 / 69.345 |
| Area queries ×256 | 2500 | 0.015 / 0.040 | 18.320 / 20.440 | 4.075 / 4.435 |
| Serialize | 2500 | 0.595 / 0.840 | 0.990 / 1.155 | 2.240 / 2.555 |
| Remove all | 2500 | 2.585 / 3.125 | 2.895 / 3.415 | 8.125 / 9.205 |
| Load | 5000 | 38.465 / 47.030 | — | — |
| Move | 5000 | 2.085 / 3.165 | — | — |
| Resize | 5000 | 1.425 / 2.120 | — | — |
| Add at position | 5000 | 1.820 / 2.625 | — | — |
| Remove one | 5000 | 1.770 / 2.460 | — | — |
| Auto-place | 5000 | 1.865 / 2.480 | — | — |
| Area queries ×256 | 5000 | 0.020 / 0.035 | — | — |
| Serialize | 5000 | 1.025 / 1.400 | — | — |
| Remove all | 5000 | 5.120 / 5.955 | — | — |
| Load | 10000 | 78.620 / 104.665 | — | — |
| Move | 10000 | 5.575 / 7.065 | — | — |
| Resize | 10000 | 3.730 / 5.620 | — | — |
| Add at position | 10000 | 5.775 / 6.735 | — | — |
| Remove one | 10000 | 6.095 / 9.705 | — | — |
| Auto-place | 10000 | 5.400 / 7.440 | — | — |
| Area queries ×256 | 10000 | 0.025 / 0.040 | — | — |
| Serialize | 10000 | 2.100 / 2.805 | — | — |
| Remove all | 10000 | 10.335 / 11.210 | — | — |

## Mixed layouts and collision stress

Hemogrid had a lower median in **21 of 21** paired cases and a lower p95 in **21 of 21**. Each size uses 24 samples after two warmup cycles per round. Four rounds alternate implementation order. The first grid fills all rows with variable-width, variable-height widgets, locks every seventeenth and uses RTL. The suite checks that the next automatic widget cannot fit, then parses and reloads the serialized state. The second grid grows the first full-width widget to push all its neighbors down, then removes the first widget. The final grid switches from sparse float placement to top gravity. Geometry assertions run outside the timers.

| Operation | Widgets | Hemogrid | GridStack 14.1.2 |
|---|---:|---:|---:|
| RTL mixed load | 20 | 0.163 / 0.185 | 0.312 / 0.480 |
| Reject over capacity | 20 | 0.00500 / 0.010 | 0.030 / 0.040 |
| Reload serialized state | 20 | 0.015 / 0.020 | 0.205 / 0.250 |
| Resize through stack | 20 | 0.050 / 0.060 | 0.170 / 0.200 |
| Remove stack head | 20 | 0.045 / 0.055 | 0.125 / 0.145 |
| Sparse float load | 20 | 0.125 / 0.150 | 0.285 / 0.350 |
| Enable gravity | 20 | 0.027 / 0.030 | 0.070 / 0.365 |
| RTL mixed load | 100 | 0.765 / 0.855 | 1.780 / 2.205 |
| Reject over capacity | 100 | 0.020 / 0.030 | 0.348 / 0.390 |
| Reload serialized state | 100 | 0.067 / 0.110 | 3.835 / 5.020 |
| Resize through stack | 100 | 0.190 / 0.220 | 1.340 / 1.695 |
| Remove stack head | 100 | 0.178 / 0.200 | 1.012 / 1.135 |
| Sparse float load | 100 | 0.592 / 0.655 | 1.673 / 2.145 |
| Enable gravity | 100 | 0.155 / 0.195 | 2.255 / 2.675 |
| RTL mixed load | 200 | 1.465 / 1.590 | 3.757 / 5.195 |
| Reject over capacity | 200 | 0.040 / 0.050 | 0.865 / 0.965 |
| Reload serialized state | 200 | 0.118 / 0.155 | 13.273 / 14.545 |
| Resize through stack | 200 | 0.358 / 0.420 | 3.685 / 4.190 |
| Remove stack head | 200 | 0.325 / 0.375 | 2.445 / 3.060 |
| Sparse float load | 200 | 1.105 / 1.280 | 3.507 / 3.880 |
| Enable gravity | 200 | 0.307 / 0.385 | 11.400 / 15.020 |

## Real mouse gestures

Ten gestures after two warmups. Each Playwright gesture moves 80 pixels in eight steps. The probe sits beside the other widgets in a 980 × 780 px scroll parent. Alternating directions verify the final position and size each time. Duration includes automation and browser pacing. Release spans pointerup to the first animation frame callback with a layout read. Gaps count intervals longer than 25 ms between consecutive delivered pointer moves. These are input delivery gaps, not dropped-frame counts.

| Engine | Widgets | Action | Duration | Release | Move spacing | Gaps >25 ms |
|---|---:|---:|---:|---:|---:|---:|
| GridStack | 100 | Drag | 149.000 / 149.405 | 15.130 / 15.405 | 16.670 / 16.745 | 0 / 70 |
| GridStack | 100 | Resize | 149.480 / 149.610 | 15.140 / 15.895 | 16.670 / 17.310 | 0 / 70 |
| Previous | 100 | Drag | 148.883 / 149.480 | 14.575 / 15.350 | 16.607 / 17.525 | 0 / 70 |
| Previous | 100 | Resize | 149.097 / 150.160 | 14.923 / 15.435 | 16.712 / 17.370 | 0 / 70 |
| Hemogrid | 100 | Drag | 149.338 / 150.365 | 15.525 / 16.175 | 16.622 / 17.655 | 0 / 70 |
| Hemogrid | 100 | Resize | 149.537 / 150.295 | 15.623 / 15.765 | 16.650 / 17.490 | 0 / 70 |
| Previous | 1000 | Drag | 149.647 / 166.215 | 11.685 / 13.210 | 16.717 / 17.805 | 1 / 70 |
| Previous | 1000 | Resize | 149.388 / 150.340 | 14.003 / 14.560 | 16.675 / 17.705 | 0 / 70 |
| Hemogrid | 1000 | Drag | 149.515 / 149.625 | 12.082 / 12.520 | 16.715 / 17.175 | 0 / 70 |
| Hemogrid | 1000 | Resize | 149.580 / 149.635 | 13.642 / 13.990 | 16.683 / 17.165 | 0 / 70 |
| GridStack | 1000 | Drag | 148.858 / 180.565 | 14.505 / 15.230 | 16.575 / 17.810 | 2 / 70 |
| GridStack | 1000 | Resize | 149.122 / 150.205 | 13.170 / 14.410 | 16.653 / 17.660 | 0 / 70 |
| Hemogrid | 10000 | Drag | 558.478 / 677.170 | 70.348 / 134.545 | 50.300 / 123.115 | 70 / 70 |
| Hemogrid | 10000 | Resize | 363.163 / 376.250 | 44.862 / 49.180 | 27.585 / 88.295 | 66 / 70 |
| Windowed | 10000 | Drag | 149.722 / 150.180 | 15.275 / 16.085 | 16.680 / 17.520 | 0 / 70 |
| Windowed | 10000 | Resize | 149.775 / 150.465 | 15.457 / 16.335 | 16.668 / 17.570 | 0 / 70 |
| Windowed | 100000 | Drag | 149.575 / 149.675 | 15.013 / 15.240 | 16.668 / 16.755 | 0 / 70 |
| Windowed | 100000 | Resize | 149.547 / 149.605 | 15.058 / 15.450 | 16.670 / 16.720 | 0 / 70 |

### Swapping occupied cells

Ten windowed mouse gestures after two warmups move the first widget into an occupied adjacent cell and back. The runner verifies both widget identities after every swap. These measurements include input pacing.

| Widgets | Windowed swap |
|---|---:|
| 1000 | 149.422 / 150.385 |
| 10000 | 149.240 / 150.510 |
| 100000 | 149.638 / 150.780 |

## Windowing and scroll correctness

An independent browser pass checks 24 jumps across the grid, tests DOM identity after a return trip, verifies saved content and performs real drag and resize. Load, save and clear are single observations per size. Resize includes 32 alternating edits to the final widget. Peak mounted is the highest sampled count after each scroll jump. The implementation retains one outer element per widget and detaches offscreen elements. It does not bound total memory independently of widget count.

| Widgets | Load | Peak mounted | Resize | Save | Clear |
|---|---:|---:|---:|---:|---:|
| 1000 | 6.575 | 320 | 0.065 / 0.120 | 1.215 | 0.595 |
| 10000 | 7.655 | 320 | 0.075 / 0.125 | 1.585 | 1.485 |
| 50000 | 23.455 | 320 | 0.075 / 0.140 | 4.500 | 4.360 |
| 100000 | 49.070 | 320 | 0.075 / 0.135 | 8.695 | 9.385 |

## Blood WebAssembly solver

Node instantiates the compiled module directly. Each transaction includes copying ten 32-bit fields per widget and calling grid_layout. It excludes DOM, serialization and fixture generation. The harness warms the module, calibrates repetitions per sample, discards three warmups and measures 20 samples. It checks bounds and overlaps, and compares output bytes where the previous build was measured. For expensive cases the old build stops at 1,000 widgets or 500 for identical origins and one-column collapse. Mixed profiles stop at 10,000. The stable-layout path validates in place when no movement is necessary. A pile gives every widget the same position, a chain grows the first widget into a stack, and a mosaic requests first-fit placement for variable widths and heights.

| Workload | Widgets | Hemogrid | Previous |
|---|---:|---:|---:|
| Packed grid | 10 | 0.00052 / 0.00376 | 0.00176 / 0.011 |
| Sparse rows | 10 | 0.00021 / 0.00055 | 0.00124 / 0.00203 |
| Locked obstacles | 10 | 0.00016 / 0.00040 | 0.00086 / 0.00131 |
| Automatic placement | 10 | 0.00100 / 0.00261 | 0.00090 / 0.00206 |
| Mixed-size auto-placement | 10 | 0.00118 / 0.00375 | 0.00108 / 0.00319 |
| Random sizes and locks | 10 | 0.00158 / 0.00360 | 0.00104 / 0.00134 |
| Compact | 10 | 0.00060 / 0.00066 | 0.00080 / 0.00162 |
| List reflow | 10 | 0.00075 / 0.00192 | 0.00058 / 0.00112 |
| Collision chain | 10 | 0.00062 / 0.00076 | 0.00079 / 0.00155 |
| Identical origins | 10 | 0.00062 / 0.00162 | 0.00112 / 0.00147 |
| 12 → 1 column | 10 | 0.00066 / 0.00207 | 0.00102 / 0.00118 |
| Packed grid | 100 | 0.00072 / 0.00111 | 0.022 / 0.033 |
| Sparse rows | 100 | 0.00383 / 0.00454 | 0.017 / 0.019 |
| Locked obstacles | 100 | 0.00060 / 0.00094 | 0.015 / 0.018 |
| Automatic placement | 100 | 0.00361 / 0.00451 | 0.026 / 0.031 |
| Mixed-size auto-placement | 100 | 0.011 / 0.016 | 0.159 / 0.228 |
| Random sizes and locks | 100 | 0.012 / 0.026 | 0.076 / 0.107 |
| Compact | 100 | 0.00382 / 0.00497 | 0.021 / 0.028 |
| List reflow | 100 | 0.00425 / 0.00548 | 0.015 / 0.021 |
| Collision chain | 100 | 0.00363 / 0.00560 | 0.029 / 0.040 |
| Identical origins | 100 | 0.00304 / 0.00465 | 0.559 / 0.719 |
| 12 → 1 column | 100 | 0.00355 / 0.00620 | 0.528 / 0.819 |
| Packed grid | 500 | 0.00283 / 0.00471 | 0.359 / 0.634 |
| Sparse rows | 500 | 0.023 / 0.049 | 0.322 / 0.589 |
| Locked obstacles | 500 | 0.00291 / 0.00463 | 0.348 / 0.537 |
| Automatic placement | 500 | 0.026 / 0.038 | 0.581 / 0.838 |
| Mixed-size auto-placement | 500 | 0.083 / 0.187 | 11.640 / 15.162 |
| Random sizes and locks | 500 | 0.157 / 0.288 | 8.073 / 9.721 |
| Compact | 500 | 0.024 / 0.071 | 0.557 / 0.783 |
| List reflow | 500 | 0.020 / 0.025 | 0.280 / 0.424 |
| Collision chain | 500 | 0.014 / 0.025 | 0.619 / 0.883 |
| Identical origins | 500 | 0.015 / 0.019 | 72.774 / 89.645 |
| 12 → 1 column | 500 | 0.018 / 0.075 | 67.695 / 81.723 |
| Packed grid | 1000 | 0.00648 / 0.00998 | 1.771 / 2.459 |
| Sparse rows | 1000 | 0.046 / 0.172 | 1.514 / 2.328 |
| Locked obstacles | 1000 | 0.00563 / 0.013 | 1.538 / 2.021 |
| Automatic placement | 1000 | 0.037 / 0.065 | 2.405 / 3.578 |
| Mixed-size auto-placement | 1000 | 0.259 / 0.359 | 88.224 / 97.230 |
| Random sizes and locks | 1000 | 0.512 / 0.763 | 65.057 / 68.453 |
| Compact | 1000 | 0.037 / 0.042 | 1.561 / 2.034 |
| List reflow | 1000 | 0.036 / 0.045 | 0.826 / 1.008 |
| Collision chain | 1000 | 0.027 / 0.034 | 2.231 / 2.683 |
| Identical origins | 1000 | 0.027 / 0.035 | — |
| 12 → 1 column | 1000 | 0.029 / 0.039 | — |
| Packed grid | 2500 | 0.012 / 0.015 | — |
| Sparse rows | 2500 | 0.100 / 0.133 | — |
| Locked obstacles | 2500 | 0.011 / 0.016 | — |
| Automatic placement | 2500 | 0.087 / 0.111 | — |
| Mixed-size auto-placement | 2500 | 0.871 / 1.035 | — |
| Random sizes and locks | 2500 | 2.014 / 2.595 | — |
| Compact | 2500 | 0.096 / 0.118 | — |
| List reflow | 2500 | 0.095 / 0.138 | — |
| Collision chain | 2500 | 0.069 / 0.091 | — |
| Identical origins | 2500 | 0.072 / 0.080 | — |
| 12 → 1 column | 2500 | 0.076 / 0.106 | — |
| Packed grid | 5000 | 0.025 / 0.031 | — |
| Sparse rows | 5000 | 0.234 / 0.296 | — |
| Locked obstacles | 5000 | 0.024 / 0.032 | — |
| Automatic placement | 5000 | 0.157 / 0.211 | — |
| Mixed-size auto-placement | 5000 | 1.708 / 1.924 | — |
| Random sizes and locks | 5000 | 5.694 / 12.328 | — |
| Compact | 5000 | 0.232 / 0.286 | — |
| List reflow | 5000 | 0.240 / 0.316 | — |
| Collision chain | 5000 | 0.155 / 0.204 | — |
| Identical origins | 5000 | 0.149 / 0.178 | — |
| 12 → 1 column | 5000 | 0.166 / 0.312 | — |
| Packed grid | 10000 | 0.059 / 0.097 | — |
| Sparse rows | 10000 | 0.553 / 1.070 | — |
| Locked obstacles | 10000 | 0.062 / 0.095 | — |
| Automatic placement | 10000 | 0.512 / 1.366 | — |
| Mixed-size auto-placement | 10000 | 3.421 / 4.388 | — |
| Random sizes and locks | 10000 | 13.058 / 14.886 | — |
| Compact | 10000 | 0.426 / 0.841 | — |
| List reflow | 10000 | 0.451 / 0.664 | — |
| Collision chain | 10000 | 0.353 / 0.680 | — |
| Identical origins | 10000 | 0.303 / 0.622 | — |
| 12 → 1 column | 10000 | 0.450 / 0.789 | — |
| Packed grid | 25000 | 0.147 / 0.322 | — |
| Sparse rows | 25000 | 1.653 / 2.225 | — |
| Locked obstacles | 25000 | 0.154 / 0.201 | — |
| Automatic placement | 25000 | 1.093 / 1.990 | — |
| Compact | 25000 | 1.125 / 1.799 | — |
| List reflow | 25000 | 1.100 / 1.501 | — |
| Collision chain | 25000 | 0.830 / 1.497 | — |
| Identical origins | 25000 | 0.917 / 1.131 | — |
| 12 → 1 column | 25000 | 0.866 / 1.462 | — |
| Packed grid | 50000 | 0.321 / 0.443 | — |
| Sparse rows | 50000 | 3.790 / 4.696 | — |
| Locked obstacles | 50000 | 0.332 / 0.391 | — |
| Automatic placement | 50000 | 2.039 / 2.417 | — |
| Compact | 50000 | 2.279 / 2.654 | — |
| List reflow | 50000 | 2.042 / 2.359 | — |
| Collision chain | 50000 | 1.429 / 1.685 | — |
| Identical origins | 50000 | 1.414 / 1.633 | — |
| 12 → 1 column | 50000 | 1.607 / 1.802 | — |
| Packed grid | 100000 | 0.594 / 0.830 | — |
| Sparse rows | 100000 | 7.029 / 7.958 | — |
| Locked obstacles | 100000 | 0.530 / 0.714 | — |
| Automatic placement | 100000 | 3.693 / 8.196 | — |
| Compact | 100000 | 3.889 / 5.186 | — |
| List reflow | 100000 | 4.159 / 4.506 | — |
| Collision chain | 100000 | 2.920 / 3.372 | — |
| Identical origins | 100000 | 2.933 / 3.307 | — |
| 12 → 1 column | 100000 | 3.129 / 3.328 | — |

## Reproduction

Run `npm run build && npm run performance`. To refresh this report alone use `npm run report`. The saved first build is optional. Its local artifacts are `.reference/initial/gridstack-all.js`, `gridstack.css` and `hemogrid.wasm`. The harness omits previous-build comparisons when those files are absent. The upstream dependency is pinned by package-lock.json.

Raw data includes [matrix](matrix.json), [mixed and collision](scenarios.json), [gestures](interactions.json), [swaps](dense.json), [windowed](windowed.json), [solver](solver.json). The [original benchmark protocol](README.md) runs separately for continuity. The local measurements are workload-specific and do not establish a world record or a general speed guarantee.

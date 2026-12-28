#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export HEMOGRID_LIVE=1
export BENCH_DIR="${BENCH_DIR:-benchmarks/live}"
mkdir -p "$BENCH_DIR" .cache
node scripts/check-production.mjs
SIZES=500000,1000000,2000000,3000000,5000000 npm run motion -- --sustained
SIZES=100000,1000000,2000000,3000000,5000000 npm run motion -- --mixed
SIZES=100000,250000,500000,1000000,2000000,3000000,5000000 npm run motion
cp "$BENCH_DIR/build.json" "$BENCH_DIR/api-build.json"
npm run matrix
npm run scenarios
npm run interactions
npm run dense
npm run windowed
npm run bench
SOLVER_WASM=.cache/live.wasm npm run solver
npm run e2e
npm run scale
npm run glide
npm run landing
npm run retained
npm run motion -- --diagnose
npm run lanes
npm run diff
npm run benchmark-motion
npm run recorded
npm run header

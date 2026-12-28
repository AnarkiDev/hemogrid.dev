#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

# Render serves the prebuilt Blood pages and Wasm. Keep fixtures and sources
# outside the public directory and include the raw browser benchmark download.
mkdir -p .publish
cp web/docs.html web/hemogrid-*.tgz web/index.html web/editor.html web/performance.html web/hemogrid.wasm \
  web/favicon.ico web/favicon.svg web/hemogrid-share.png web/archivo.woff2 web/archivo-license.txt \
  web/*.css web/*.js benchmarks/live/matrix.json benchmarks/live/landing.json .publish/

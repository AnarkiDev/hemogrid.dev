#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

# Render serves the prebuilt Blood pages and Wasm. Keep fixtures and sources
# outside the public directory and include the raw browser benchmark download.
mkdir -p .publish
cp web/docs.html web/hemogrid-*.tgz web/index.html web/editor.html web/performance.html web/hemogrid.wasm \
  web/favicon.ico web/favicon.svg web/hemogrid.svg web/hemogrid-*.png web/manifest.json web/archivo.woff2 web/archivo-license.txt \
  web/*.css web/*.js benchmarks/live/matrix.json benchmarks/live/landing.json .publish/

# Keep immutable release URLs and select the moving alias from the manifest.
version=$(node -p "require('./package.json').version")
archive="web/hemogrid-$version.tgz"
test -f "$archive"
tar -xOzf "$archive" package/package.json | node -e '
  const release = require("./package.json");
  const pkg = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  if (pkg.name !== "hemogrid" || pkg.name !== release.name ||
      pkg.version !== release.version || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    throw Error("Expected the stable Hemogrid release selected by package.json");
  }
'
cp "$archive" .publish/latest.tgz

#!/bin/sh
set -eu
cd "$(dirname "$0")/../engine"
export BLOOD_DB="${BLOOD_DB:-${TMPDIR:-/tmp}/hemogrid-blood-$(id -u)}"
if [ -z "${BLOOD_WASM_LD:-}" ] && ! command -v wasm-ld >/dev/null && command -v rustc >/dev/null; then
    export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/$(rustc -vV | sed -n 's/^host: //p')/bin/gcc-ld/wasm-ld"
    if [ "$(uname -s)" = Darwin ]; then export DYLD_LIBRARY_PATH="$(rustc --print sysroot)/lib${DYLD_LIBRARY_PATH:+:$DYLD_LIBRARY_PATH}"; fi
fi
blood build hemogrid --target wasm32-unknown-unknown --emit cdylib --release -o ../web/hemogrid.wasm

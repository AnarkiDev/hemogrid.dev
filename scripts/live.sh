#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export HEMOGRID_LIVE=1
mkdir -p benchmarks/live .cache
# Keep the isolated Node solver run on the same bytes as the live browser.
node --input-type=module -e '
import {resolve4} from "node:dns/promises";
import {get} from "node:https";
import {readFileSync,writeFileSync} from "node:fs";
const host=process.env.HEMOGRID_IP || (await resolve4("hemogrid.dev"))[0];
get({host,servername:"hemogrid.dev",headers:{Host:"hemogrid.dev"},path:"/hemogrid.wasm"},async response=>{
  const data=[];
  for await (const chunk of response)data.push(chunk);
  const bytes=Buffer.concat(data);
  if(response.statusCode!==200 || !bytes.equals(readFileSync("web/hemogrid.wasm")))throw Error("Production Wasm differs from checkout");
  writeFileSync(".cache/live.wasm",bytes);
});'
SIZES=500000,1000000,2000000,3000000,5000000 npm run motion -- --sustained
SIZES=100000,1000000,2000000,3000000,5000000 npm run motion -- --mixed
SIZES=100000,250000,500000,1000000,2000000,3000000,5000000 npm run motion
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
npm run lanes
npm run diff
npm run benchmark-motion

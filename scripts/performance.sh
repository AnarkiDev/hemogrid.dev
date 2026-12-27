#!/bin/sh
set -eu
npm run solver
npm run matrix
npm run scenarios
npm run interactions
npm run dense
npm run windowed
npm run bench
npm run report
npm run motion
npm run motion -- --mixed
npm run motion -- --sustained
npm run motion-report

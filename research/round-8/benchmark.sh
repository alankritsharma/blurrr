#!/bin/sh
set -eu
cd "$(dirname "$0")"
node check.mjs
node mini/check.mjs w48 w128 w192
cd ../..
set -- original fixed w48 w128 w192
node next/round8/run.mjs "$@"
node next/round8/stress-run.mjs "$@"
node next/round8/report.mjs

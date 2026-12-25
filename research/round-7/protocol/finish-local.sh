#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
round=next/round7
results="$round/results"
node "$round/analyze.mjs" > "$results/ranking.txt"
node "$round/verify.mjs"
node "$round/report.mjs"
node "$round/verify-dashboard.cjs"
node "$round/stream/extension-test.mjs"
node "$round/stream/quality.mjs"
paced=0
node "$round/stream/replay.mjs" || paced=$?
node "$round/stream/report.mjs"
node "$round/report.mjs"
node "$round/verify-dashboard.cjs"
if [ "$paced" -ne 0 ]; then
 printf '%s\n' 'The paced receiver test failed its control. Reports and raw frames are preserved.'
fi

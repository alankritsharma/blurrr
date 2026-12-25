#!/bin/sh
set -eu
export OPENBLAS_NUM_THREADS=3 OMP_NUM_THREADS=3 VECLIB_MAXIMUM_THREADS=3
p=next/round7/fits
node "$p/gate-features.mjs" refit
.venv/bin/python "$p/gate.py" refit
node "$p/dev.mjs"
node "$p/verify.mjs"
node "$p/stages.mjs"

#!/bin/sh
set -eu
cd "$(dirname "$0")"
export ZIG_GLOBAL_CACHE_DIR="$PWD/.cache/zig"
../../byte/.venv/bin/python -m ziglang cc -target wasm32-freestanding -O3 -msimd128 -ffast-math \
  -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=weights -Wl,--export=input \
  -Wl,--export=output -Wl,--export=predict -DWIDTH="$1" -o w"$1".wasm kernel.c

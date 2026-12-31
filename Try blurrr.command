#!/bin/bash
cd "$(dirname "$0")" || exit 1
python3 scripts/rehearsal.py &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 1
if kill -0 "$pid" 2>/dev/null; then
 open -a 'Google Chrome' 'http://127.0.0.1:8791/'
 wait "$pid"
else
 echo 'Could not start the rehearsal. Check Python 3 and port 8791.'
 exit 1
fi

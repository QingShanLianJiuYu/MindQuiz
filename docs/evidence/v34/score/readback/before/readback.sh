#!/bin/bash
set -eu
build=$1
out=$2
mkdir "$out"
failed=0
for factor in 0 1; do
  for engine in chromium webkit; do
    status=0
    prefix="$out/$engine-$factor"
    BIG_TYPE=$factor STALE_SHOTS="$out/$factor" node readback.mjs "$build" "$engine" > "$prefix.jsonl" 2> "$prefix.err" || status=$?
    echo "$status" > "$prefix.exit"
    echo "$engine BIG_TYPE=$factor exit $status"
    if [ "$status" != 0 ]; then failed=1; fi
  done
done
exit "$failed"

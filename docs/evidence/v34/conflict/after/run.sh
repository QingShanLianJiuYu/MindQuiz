#!/bin/bash
set -eu
# source /workspace/work/qa-tools/env before running this file.
build=$1
out=$2
shift 2
mkdir "$out"
failed=0
for engine in chromium webkit; do
  status=0
  STALE_SHOTS="$out" node stale.mjs "$build" "$engine" "$@" > "$out/$engine.jsonl" 2> "$out/$engine.err" || status=$?
  echo "$status" > "$out/$engine.exit"
  echo "$engine exit $status"
  if [ "$status" != 0 ]; then failed=1; fi
done
exit "$failed"

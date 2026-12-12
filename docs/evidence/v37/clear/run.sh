#!/usr/bin/env bash
set -eu
here=$(cd "$(dirname "$0")" && pwd)
build=$(cd "${1:?root containing source/ and artifact}" && pwd)
out=${2:?new log directory}
scope=${3:-a}
mkdir "$out"
pids=()
for engine in chromium webkit;do
  (
    status=0
    node "$here/check.mjs" "$build" "$engine" "$scope" >"$out/$engine.jsonl" 2>"$out/$engine.err" || status=$?
    echo "$status" >"$out/$engine.exit"
    echo "$engine $scope exit $status"
    exit "$status"
  ) &
  pids+=("$!")
done
status=0
for pid in "${pids[@]}";do wait "$pid" || status=1;done
exit "$status"

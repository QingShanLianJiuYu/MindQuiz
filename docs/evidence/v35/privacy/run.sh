#!/usr/bin/env bash
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "${1:?directory containing source a c}" && pwd)
out=${2:?new output folder}
mkdir "$out"
pids=()
for browser in chromium webkit;do
  for scope in a c;do
    (
      log="$out/$browser-$scope"
      status=0
      node "$here/check.mjs" "$root" "$browser" "$scope" > "$log.jsonl" 2> "$log.err" || status=$?
      echo "$status" >"$log.exit"
      echo "$browser $scope status=$status"
      exit "$status"
    ) &
    pids+=("$!")
  done
done
status=0
for pid in "${pids[@]}";do wait "$pid" || status=1;done
exit "$status"

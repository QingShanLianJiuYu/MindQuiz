#!/usr/bin/env bash
set -eu
build=$(cd "${1:?supply a build directory}" && pwd)
mkdir "${2:?supply a new output directory}"
out=$(cd "$2" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
tools=$(cd "$here/../.." && pwd)
: "${QA_BROWSER_DIR:?supply an absolute path to the Playwright project}"
failed=0
record() {
  local log="$out/$1-$engine" status=0
  shift
  node "$@" >"$log.jsonl" 2>"$log.err" || status=$?
  echo "$status" >"$log.exit"
  echo "$log exit $status"
  if [ "$status" != 0 ]; then failed=1; fi
}
cd "$build"
for engine in chromium webkit; do
  for job in verify repeat stress; do
    options=()
    if [ "$job" = verify ]; then options=(--all); fi
    record "$job" "$tools/access/trial/$job.mjs" "$build/source" "$build" "$engine" "$out/$job-$engine" "${options[@]}"
  done
  for job in effects workbench; do
    record "$job" "$tools/final/interactions/$job.mjs" "$build" "$engine"
  done
  record by-id "$here/by-id.mjs" "$engine" "$build"
done
exit "$failed"

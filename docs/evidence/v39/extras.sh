#!/bin/bash
set -eu
root=$(cd "$1" && pwd)
before=$(cd "$2" && pwd)
dest=$3
mkdir -p "$dest"
dest=$(cd "$dest" && pwd)
cd "$(dirname "$0")"
run_check() {
  local output="$1" rc=0
  shift
  "$@" > "$output.jsonl" 2>"$output.err" || rc=$?
  echo "$rc" >"$output.exit"
  echo "$output $rc"
}
run_check "$dest/basis" node content/audit-basis.mjs "$root/a" "$before/a"
for engine in chromium webkit;do
  mkdir -p "$dest/$engine"
  run_check "$dest/$engine/display" node content/audit-display.mjs "$root/a" "$engine" "$dest/$engine"
  for z in 100 200;do
    mkdir -p "$dest/$engine/$z"
    run_check "$dest/$engine/size-$z" node cases/sized.mjs "$root" "$engine" "$dest/$engine/$z" "$z"
  done
  run_check "$dest/$engine/prior" node practices/upgrade.mjs "$before" "$root" "$engine" "$dest/$engine/practices"
done
python3 -c 'import pathlib,sys;items=list(pathlib.Path(sys.argv[1]).rglob("*.exit"));assert len(items)==9 and all(int(p.read_text())==0 for p in items)' "$dest"

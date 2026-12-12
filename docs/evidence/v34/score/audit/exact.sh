#!/usr/bin/env bash
set -uo pipefail
OLD=${1:-../c1fabe2ef}
NEW=${2:-../2d19c625d}
OUTPUT=${3:-exact}
mkdir -p "$OUTPUT"
exec 3>"$OUTPUT/commands.log"
export BASH_XTRACEFD=3
set -x
node --version >"$OUTPUT/node.txt"
node audit.mjs "$OLD/source" "$OLD/a" "$OLD/c" "$OLD/d" "$OLD/shop" >"$OUTPUT/baseline.jsonl" 2>"$OUTPUT/baseline.err"
before=$?
node audit.mjs "$NEW/source" "$NEW/a" "$NEW/c" "$NEW/d" "$NEW/shop" "$OUTPUT/baseline.jsonl" >"$OUTPUT/audit.jsonl" 2>"$OUTPUT/audit.err"
after=$?
node neighbors.mjs "$OLD/source" "$NEW/source" >"$OUTPUT/neighbors.jsonl" 2>"$OUTPUT/neighbors.err"
adjacent=$?
printf 'baseline %s\naudit %s\nneighbors %s\n' "$before" "$after" "$adjacent" >"$OUTPUT/status"
cat "$OUTPUT/status"
tail -1 "$OUTPUT/baseline.jsonl"
tail -1 "$OUTPUT/audit.jsonl"
cat "$OUTPUT/neighbors.jsonl"
cat "$OUTPUT"/*.err
[[ "$before" = 1 && "$after" = 0 && "$adjacent" = 0 ]]

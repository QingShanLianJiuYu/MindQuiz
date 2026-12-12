#!/usr/bin/env bash
set -eo pipefail
out=${1:?use an empty external directory}
evidence=$PWD/docs/evidence/v33
mkdir "$out/source"
git archive 196bec8dbf627c4664da1450e36253f69a8d5d57 | tar -x -C "$out/source"
cd "$out/source"
for item in report-order/minimal report-compat/presentation report-replace/confirm report-concurrency/recheck; do
  git apply --check "$evidence/$item.patch"
  git apply "$evidence/$item.patch"
done
if [ "${2:-}" != "--reproduce" ]; then
  git apply --check "$evidence/combined/projection.patch"
  git apply "$evidence/combined/projection.patch"
fi
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs "$out/trial" > "$out/A.json"
node scripts/build-candidate.mjs --verify "$out/trial" > "$out/A-check.json"
node scripts/build-internal-candidate.mjs --internal-v32 "$out/C" > "$out/C.json"
node scripts/build-internal-candidate.mjs --verify-internal-v32 "$out/C" > "$out/C-check.json"
node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/resume-task.json "$out/D" > "$out/D.json"
node scripts/build-workbench-candidate.mjs --verify "$out/D" > "$out/D-check.json"

#!/usr/bin/env bash
set -eo pipefail
evidence="$PWD/docs/evidence/v33/report-concurrency"
work=${1:?Use an empty external working directory}
mkdir "$work/source"
git archive de88472a6404d957073015675bbe8dde5a4d4f09 js css assets scripts docs | tar -x -C "$work/source"
cd "$work/source"
git apply --check "$evidence/../report-replace/confirm.patch"
git apply "$evidence/../report-replace/confirm.patch"
if [ "${2:-}" = "--guard" ]; then
  git apply --check "$evidence/recheck.patch"
  git apply "$evidence/recheck.patch"
fi
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs "$work/trial" > "$work/build.json"
node scripts/build-candidate.mjs --verify "$work/trial" > "$work/verify.json"
sha256sum "$work/trial/artifact-manifest.json"

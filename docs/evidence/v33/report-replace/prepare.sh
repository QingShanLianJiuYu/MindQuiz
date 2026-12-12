#!/usr/bin/env bash
set -eo pipefail
evidence="$PWD/docs/evidence/v33/report-replace"
work=${1:?Use an empty external working directory}
mkdir "$work/source"
git archive beeb059dc7858e6e59323870e0602913703f7e42 js css assets scripts docs | tar -x -C "$work/source"
cd "$work/source"
git apply --check "$evidence/confirm.patch"
git apply "$evidence/confirm.patch"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs "$work/trial" > "$work/build.json"
node scripts/build-candidate.mjs --verify "$work/trial" > "$work/verify.json"
sha256sum "$work/trial/artifact-manifest.json"

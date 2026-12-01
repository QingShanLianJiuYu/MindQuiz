#!/usr/bin/env bash
set -euo pipefail

repo=${1:?Usage: bash reproduce.sh /path/to/MindQuiz}
repo=$(CDPATH= cd -- "$repo" && pwd -P)
node22=${MQ_NODE22:-node}
node22=$(command -v -- "$node22")
node22=$(CDPATH= cd -- "$(dirname -- "$node22")" && pwd -P)/$(basename -- "$node22")
QA_BROWSER_DIR=$(CDPATH= cd -- "${QA_BROWSER_DIR:?Set QA_BROWSER_DIR to the Playwright installation directory}" && pwd -P)
export QA_BROWSER_DIR
if [[ -n ${MQ_CHROMIUM_EXECUTABLE:-} ]]; then
  browser=$(command -v -- "$MQ_CHROMIUM_EXECUTABLE")
  MQ_CHROMIUM_EXECUTABLE=$(CDPATH= cd -- "$(dirname -- "$browser")" && pwd -P)/$(basename -- "$browser")
  export MQ_CHROMIUM_EXECUTABLE
fi

# The final builder's baseline is 400a979. Its source hashes match the integrated c3bb1db.
evidence=fbbfe03132f3b9543c49760cf9c0a80720decb9c
runtime=c3bb1dbdd4ff2a70805f05cdfbddd0511bdd1ba7
prefix=docs/evidence/mq-v2
git -C "$repo" merge-base --is-ancestor "$runtime" "$evidence"
work=$(mktemp -d "${TMPDIR:-/tmp}/mq-p05-report.XXXXXXXX")
work=$(CDPATH= cd -- "$work" && pwd -P)
printf 'Disposable evidence workspace: %s\n' "$work"
printf 'Evidence ref: %s\nRuntime ref: %s\n' "$evidence" "$runtime" | tee "$work/source-refs.log"
copy_blob() { git -C "$repo" show "$evidence:$prefix/$1" > "$2"; }

cd -- "$work"
for file in build.mjs serve.mjs verify.mjs adapt-inherited.mjs shell.html shell.css reproduce.sh; do
  copy_blob "candidate-closure/$file" "$file"
done
for patch in \
  candidate-closure-modal/reuse-modal.patch \
  candidate-closure-attempt/reuse-attempt.patch \
  candidate-route/artifact-route-reuse.patch \
  candidate-history/artifact-history-reuse.patch \
  share-visit/isolated/artifact-share-actions-corrected.patch \
  candidate-report/artifact-report-presentation.patch; do
  copy_blob "$patch" current.patch
  git apply --check current.patch
  git apply current.patch
  printf 'Applied %s\n' "$patch" | tee -a patch-chain.log
done
copy_blob candidate-report/results/summary.json expected.json
# The reconstructed historical wrapper remains evidence for its fbb5324 stage.
mkdir -- source
git -C "$repo" archive "$runtime" index.html admin.html recharge.html favicon.svg js css assets \
  scripts/stage-public-site.mjs tests/ci/public-files.test.mjs | tar -xf - -C source
"$node22" --expose-internals build.mjs | tee build.jsonl
"$node22" verify.mjs | tee browser-checks.jsonl
"$node22" focus-timing.mjs | tee focus-timing.jsonl
"$node22" source/scripts/stage-public-site.mjs "$work/legacy-stage" > legacy-stage.json
"$node22" --test source/tests/ci/public-files.test.mjs > legacy-public-files.tap
"$node22" --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const artifact = read('artifact-manifest.json');
const expected = read('expected.json');
const observed = read('browser-checks.jsonl');
assert.equal(artifact.pinned, expected.baseRef);
assert.equal(artifact.mainSha256, expected.proposedMainSha256);
assert.equal(artifact.reportPresentationSha256, expected.candidateReportPresentationSha256);
assert.equal(artifact.totalFiles, expected.package.afterFiles);
assert.equal(Object.keys(artifact.closure).length, expected.package.jsClosure);
for (const name of ['http', 'browserSettlements', 'checkedTextFiles', 'pinned']) {
  assert.equal(observed[name], expected.independentPackageVerification[name]);
}
assert.equal(read('legacy-stage.json').files.length, expected.legacyDefault.files);
JS
mkdir -- rebuild
cp -- build.mjs shell.html shell.css rebuild/
ln -s -- ../source rebuild/source
(cd -- rebuild && "$node22" --expose-internals build.mjs) > rebuild.jsonl
cmp -- artifact-manifest.json rebuild/artifact-manifest.json
printf 'Completed evidence workspace: %s\n' "$work"

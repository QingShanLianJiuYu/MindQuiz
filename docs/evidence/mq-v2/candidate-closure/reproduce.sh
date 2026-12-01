#!/usr/bin/env bash
set -euo pipefail
repo=${1:?Usage: bash reproduce.sh /absolute/path/to/MindQuiz}
node22=${MQ_NODE22:-node}
pinned=ce877f6a00beb8b58a00f0ea77cec4167589f6b3
evidence=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
scratch=$(mktemp -d /tmp/mq-p05-candidate.XXXXXXXX)
printf 'Disposable evidence workspace: %s\n' "$scratch"
cp -- "$evidence"/{build.mjs,serve.mjs,verify.mjs,adapt-inherited.mjs,shell.html,shell.css} "$scratch/"
mkdir -- "$scratch/source"
git -C "$repo" archive "$pinned" js css assets tests/ci/product-browser.mjs | tar -xf - -C "$scratch/source"
(
  cd -- "$scratch"
  "$node22" --expose-internals build.mjs
  "$node22" verify.mjs | tee independent-result.json
  # Evidence for cross-build reproducibility and the fail-closed source pin.
  mkdir -- rebuild changed
  cp -- build.mjs shell.html shell.css rebuild/
  ln -s -- ../source rebuild/source
  (cd -- rebuild && "$node22" --expose-internals build.mjs)
  cmp -- artifact-manifest.json rebuild/artifact-manifest.json
  if (cd -- rebuild && "$node22" --expose-internals build.mjs >existing.stdout.log 2>existing.stderr.log); then
    printf 'Unexpected build success for an existing artifact directory\n' >&2
    exit 1
  fi
  grep -q 'EEXIST' rebuild/existing.stderr.log
  cmp -- artifact-manifest.json rebuild/artifact-manifest.json
  cp -- build.mjs changed/
  mkdir -p -- changed/source/js
  cp -- source/js/main.js changed/source/js/
  printf '\n// deliberate scratch drift check\n' >> changed/source/js/main.js
  if (cd -- changed && "$node22" --expose-internals build.mjs >stdout.log 2>stderr.log); then
    printf 'Unexpected build success for modified source fixture\n' >&2
    exit 1
  fi
  test ! -e changed/artifact
  grep -q 'AssertionError' changed/stderr.log
  if [[ ${MQ_SKIP_INHERITED:-0} != 1 ]]; then
    "$node22" adapt-inherited.mjs
    "$node22" browser-inherited.mjs | tee inherited.ndjson
  fi
)
printf 'Completed evidence workspace: %s\n' "$scratch"

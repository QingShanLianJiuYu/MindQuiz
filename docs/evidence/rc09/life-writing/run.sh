#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf '%s\n' 'Usage: bash run.sh <check|serve> <trusted-full-git-commit> [git-checkout]' >&2
  exit 1
}

[[ $# -ge 2 && $# -le 3 ]] || usage
[[ "$1" == check || "$1" == serve ]] || usage
[[ "$2" =~ ^[a-f0-9]{40}$ ]] || usage
mode=$1
commit=$2
tool=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
checkout=$(git --no-replace-objects -C "${3:-$tool}" rev-parse --show-toplevel)

git_read() { git --no-replace-objects -C "$checkout" "$@"; }
if [[ "$(git_read rev-parse --verify "$commit^{commit}")" != "$commit" ]]; then
  printf '%s\n' 'The supplied trusted commit must exist in the specified Git checkout.' >&2
  exit 1
fi

scratch=$(mktemp -d "${TMPDIR:-/tmp}/mindquiz-writing.XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

source_dir="$scratch/source"
before="$scratch/writing-before"
study="$scratch/writing-study"
mkdir -- "$source_dir" "$before" "$study"
writing=docs/evidence/p03-r09/discovery
decision=docs/evidence/p03-r07/checklist/equivalent-control

# Export the named commit, keeping the caller's worktree and historical evidence untouched.
git_read archive --format=tar "$commit" -- index.html favicon.svg assets css js scripts "$writing" "$decision" | tar -xf - -C "$source_dir"
for file in scene.mjs preview.mjs browser.mjs switch.mjs writing.css; do
  cp -- "$source_dir/$writing/$file" "$before/$file"
  cp -- "$source_dir/$writing/$file" "$study/$file"
done
ln -s -- "$source_dir" "$before/source"
ln -s -- "$source_dir" "$study/source"
patch --silent --batch --forward --fuzz=0 -d "$study" -p1 < "$tool/study-task.patch"

printf 'source %s\n' "$commit"
if [[ "$mode" == serve ]]; then
  node --experimental-default-type=module "$study/preview.mjs"
  exit
fi

printf 'node %s\n' "$(node --version)"
printf 'phase %s\n' original-writing
node --experimental-default-type=module "$before/browser.mjs"
printf 'phase %s\n' explicit-writing-task
node --experimental-default-type=module "$study/browser.mjs"

printf 'phase %s\n' decision-comparison
mkdir -- "$scratch/decision"
for file in browser.mjs preview.mjs select.mjs experiment.css; do
  cp -- "$source_dir/$decision/$file" "$scratch/decision/$file"
done
ln -s -- "$source_dir" "$scratch/decision/source"
node --experimental-default-type=module "$scratch/decision/browser.mjs"

printf 'phase %s\n' current-intro-entries
cp -- "$source_dir/$writing/baseline.mjs" "$before/baseline.mjs"
node --experimental-default-type=module "$before/baseline.mjs"

printf 'phase %s\n' legacy-contract
node --experimental-default-type=module "$tool/verify-contract.mjs" "$source_dir"
printf 'phase %s\n' actual-back-chromium
node --experimental-default-type=module "$tool/native-navigation.mjs" "$study"
if [[ "${MQ_WRITING_WEBKIT:-0}" == 1 ]]; then
  printf 'phase %s\n' actual-back-webkit
  MQ_WRITING_BROWSER=webkit node --experimental-default-type=module "$tool/native-navigation.mjs" "$study"
fi

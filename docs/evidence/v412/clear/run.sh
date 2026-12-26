set -eu
: "${SOURCE:?Set SOURCE to the tested checkout}" "${FIVE:?Set FIVE to the matching artifact}" "${OUT:?Set OUT to a new output directory}"
mkdir -p "$OUT"
for engine in chromium webkit; do
  node clear-once.mjs "$SOURCE" "$FIVE" "$OUT" "$engine" > "$OUT/$engine.jsonl"
done

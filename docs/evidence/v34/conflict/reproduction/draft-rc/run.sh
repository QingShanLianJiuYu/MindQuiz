set -eu
for engine in chromium webkit; do
  (
    set +e
    node draft.mjs "$1" "$2" "$engine" >"$3$engine.jsonl" 2>"$3$engine.err"
    echo $? >"$3$engine.exit"
  ) &
done
wait
for engine in chromium webkit; do
  cat "$3$engine.exit" "$3$engine.jsonl" "$3$engine.err"
  test "$(cat "$3$engine.exit")" = 0
done

set -eu
dir=$1
digest=$2
stage=$3
mkdir "$stage"
printf 'bash run.sh %s %s %s\n' "$dir" "$digest" "$stage" >"$stage/command.txt"
for engine in chromium webkit
do
  (
    set +e
    node check.mjs "$dir" "$digest" "$engine" > "$stage/$engine.jsonl" 2> "$stage/$engine.err"
    echo $? >"$stage/$engine.exit"
  ) &
done
wait
status=0
for engine in chromium webkit
do
  cat "$stage/$engine.jsonl" "$stage/$engine.err" "$stage/$engine.exit"
  if [ "$(cat "$stage/$engine.exit")" != 0 ]; then status=1; fi
done
exit "$status"

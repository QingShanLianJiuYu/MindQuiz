source ../work/qa-tools/env
w=/workspace/work/v34; src="$w/fa321db63"; d="$w/ci/test"
mkdir -p "$d"
for engine in chromium webkit; do
(
 for test in verify repeat stress;do
  log="$d/$test-$engine"
  args=""; if test "$test" = verify;then args="--all";fi
  node "$w/long-trial/$test.mjs" "$src/source" "$src" "$engine" "$log" $args >"$log.jsonl" 2> "$log.log"; rc=$?; echo $rc > "$log.exit"; echo "$test $engine $rc"
 done
 cd "$src"
 for test in effects workbench; do
  log="$d/$test-$engine"
  node "$w/access/test/$test.mjs" "$src" "$engine" > "$log.jsonl" 2>"$log.log"; rc=$?;echo "$rc" > "$log.exit"; echo "$test $engine $rc"
 done
)&done
wait

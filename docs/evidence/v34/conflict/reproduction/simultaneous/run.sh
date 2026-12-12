set -u
build=$1
out=$2
mkdir "$out" || exit 1
for spec in '0 chromium' '1 webkit'; do (
 set -- $spec
 MQ_INTERNAL_WEBKIT=$1 node simultaneous.mjs "$build/a" "$build/source" 8 > "$out/$2.jsonl" 2> "$out/$2.err"
 echo $? > "$out/$2.exit"
 tail -1 "$out/$2.jsonl"
)& done
wait

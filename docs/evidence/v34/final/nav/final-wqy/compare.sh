set -eu
source ../work/qa-tools/env
base=$1; label=$2; d=../work/v34/mobile/$label;mkdir -p "$d"
for engine in 0 1;do
 (for artifact in a shop;do
    file="$d/$engine-$artifact"; opt=''; if [ "$artifact" = 'shop' ];then opt=--candidate;fi
    set +e; MQ_INTERNAL_WEBKIT="$engine" node tests/ci/product-short-screen-browser.mjs $opt "$base/$artifact" > "$file.log" 2>&1;rc=$?; echo "$rc" > "$file.exit";echo "$rc $file"
 done)&
done
wait

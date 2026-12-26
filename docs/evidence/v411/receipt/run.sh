set -eu
: "${SOURCE:?Specify the tested checkout}" "${DIST:?Specify the directory containing five and v32}"
mkdir -p proof
node receipt.mjs "$SOURCE" "$DIST/five" proof chromium > proof/chromium-five.jsonl
node receipt.mjs "$SOURCE" "$DIST/v32" proof webkit > proof/webkit-v32.jsonl

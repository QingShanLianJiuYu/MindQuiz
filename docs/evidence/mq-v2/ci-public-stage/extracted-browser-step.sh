# Expose only public UI files in a temporary test directory.
site="$RUNNER_TEMP/mindquiz-site"
node scripts/stage-public-site.mjs "$site" --admin
python3 -m http.server 5500 --bind 127.0.0.1 --directory "$site" >"$RUNNER_TEMP/mindquiz-http.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..20}; do
  if curl --silent --fail http://127.0.0.1:5500/ >/dev/null; then break; fi
  sleep 1
done
curl --silent --fail http://127.0.0.1:5500/ >/dev/null
QA_ALL_QUIZZES=1 node --experimental-default-type=module tests/ci/browser.mjs
node --experimental-default-type=module tests/ci/reliability-browser.mjs
node --experimental-default-type=module tests/ci/admin-browser.mjs

#!/usr/bin/env bash
# One check of SB5 on a fresh database: a walkthrough from tests/e2e, run as its header says, or the screen smoke.
# Writes .github/sb5/out/results/<name>.txt (its output, the server's log and a RESULT line) and, for the smoke,
# the screenshots to .github/sb5/out/shots.
set -u
name="$1"
out=.github/sb5/out
mkdir -p "$out/results"
log="$out/results/$name.txt"
# <check>-on-main runs the same check against main's app and tests, to tell what SB5 changed from what was there
# a trailing ~N runs the same check again in its own job (to tell a timing failure from a real one)
base="${name%~*}"
case "$base" in *-on-main)
  git fetch -q origin main && git checkout -q FETCH_HEAD -- public src tests migrate.js || exit 1
  name_="${base%-on-main}"; shots="" ;;
  *) name_="$base"; shots="$out/shots" ;;
esac
if [ "$name_" = smoke ]; then file=.github/sb5/smoke.js; seed=1; else
  file="tests/e2e/$name_.js"
  seed=0; head -30 "$file" | grep -q 'npm run seed' && seed=1
fi
{
  npm run migrate:fresh || exit 1
  if [ "$seed" = 1 ]; then npm run seed || exit 1; fi
} > "$out/results/$name.setup.txt" 2>&1 || { echo "RESULT $name: FAILED (database setup)" | tee -a "$log"; cat "$out/results/$name.setup.txt"; exit 1; }
npm start > "$out/results/$name.server.txt" 2>&1 &
servers=$!
if [ "$name_" = access-walkthrough ]; then
  PORT=3001 SESSION_IDLE_MINUTES=0.1 SESSION_SERVER_GRACE_SECONDS=20 node src/server.js > "$out/results/$name.idle-server.txt" 2>&1 &
  servers="$servers $!"
fi
for port in 3000 $([ "$name_" = access-walkthrough ] && echo 3001); do
  for i in $(seq 1 60); do curl -sf "http://localhost:$port/index.html" > /dev/null && break; sleep 1; done
done
start=$(date +%s)
if [ "$name_" = smoke ]; then
  NODE_PATH=$(npm root -g) node "$file" $shots > "$log" 2>&1
elif { [ "$name_" = disciplinary-walkthrough ] || [ "$name_" = system-admin-walkthrough ]; } && [ -n "$shots" ]; then
  # the walkthroughs SB5 extends save their pictures (and the Case Sheet's text)
  SHOTS="$shots/$name_" NODE_PATH=$(npm root -g) node "$file" > "$log" 2>&1
else
  NODE_PATH=$(npm root -g) node "$file" > "$log" 2>&1
fi
code=$?
# of System Administration's pictures only the Audit Trail's are kept
[ -d "$out/shots/system-admin-walkthrough" ] && find "$out/shots/system-admin-walkthrough" -type f ! -name 'audit-*' -delete
secs=$(( $(date +%s) - start ))
kill $servers 2>/dev/null
cat "$log"
if [ "$code" -ne 0 ]; then verdict="FAILED (exit $code)"; elif [ "$secs" -gt 300 ]; then verdict="FAILED (over 5 minutes)"; code=1; else verdict=passed; fi
echo "RESULT $name: $verdict in $secs s" | tee -a "$log"
exit $code

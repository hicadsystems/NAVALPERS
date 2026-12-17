#!/usr/bin/env bash
# One check of XF on a fresh database: a walkthrough from tests/e2e, run as its header says.
# Writes .github/xf/out/results/<name>.txt (its output and a RESULT line), with the database setup and the server's log beside it.
set -u
name="$1"
out=.github/xf/out
mkdir -p "$out/results"
log="$out/results/$name.txt"
# a trailing ~N runs the same check again in its own job, on its own fresh database
name_="${name%~*}"
file="tests/e2e/$name_.js"
seed=0; head -30 "$file" | grep -q 'npm run seed' && seed=1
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
NODE_PATH=$(npm root -g) node "$file" > "$log" 2>&1
code=$?
secs=$(( $(date +%s) - start ))
kill $servers 2>/dev/null
cat "$log"
if [ "$code" -ne 0 ]; then verdict="FAILED (exit $code)"; elif [ "$secs" -gt 300 ]; then verdict="FAILED (over 5 minutes)"; code=1; else verdict=passed; fi
echo "RESULT $name: $verdict in $secs s" | tee -a "$log"
exit $code

#!/usr/bin/env bash
# One walkthrough of F2 on a fresh database (LB3's runner, renamed): tests/e2e/<name>.js, run as its header says.
# Writes .github/f2/out/results/<name>.txt (its output, the server's log and a RESULT line).
set -u
name="$1"
out=.github/f2/out
mkdir -p "$out/results"
log="$out/results/$name.txt"
file="tests/e2e/$name.js"
seed=0; head -30 "$file" | grep -q 'npm run seed' && seed=1
{
  npm run migrate:fresh || exit 1
  if [ "$seed" = 1 ]; then npm run seed || exit 1; fi
} > "$out/results/$name.setup.txt" 2>&1 || { echo "RESULT $name: FAILED (database setup)" | tee -a "$log"; cat "$out/results/$name.setup.txt"; exit 1; }
npm start > "$out/results/$name.server.txt" 2>&1 &
server=$!
for i in $(seq 1 60); do curl -sf "http://localhost:3000/index.html" > /dev/null && break; sleep 1; done
start=$(date +%s)
NODE_PATH=$(npm root -g) node "$file" > "$log" 2>&1
code=$?
secs=$(( $(date +%s) - start ))
kill $server 2>/dev/null
cat "$log"
if [ "$code" -ne 0 ]; then verdict="FAILED (exit $code)"; elif [ "$secs" -gt 300 ]; then verdict="FAILED (over 5 minutes)"; code=1; else verdict=passed; fi
echo "RESULT $name: $verdict in $secs s" | tee -a "$log"
exit $code

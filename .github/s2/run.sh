#!/usr/bin/env bash
# One check of S2 on a fresh database: a walkthrough from tests/e2e, run as its header says, or the worked example.
# Writes .github/s2/out/results/<name>.txt (its output, the server's log and a RESULT line) and, for the S2
# walkthrough, its screenshots to .github/s2/out/shots.
set -u
name="$1"
out=.github/s2/out
mkdir -p "$out/results"
log="$out/results/$name.txt"
base="${name%~*}"
if [ "$base" = appointment-api-flow ]; then file=docs/examples/appointment-flow/appointment-api-flow.js; seed=0
elif [ "$base" = guide-shots ]; then file=scripts/guide/shoot.js; seed=1; else
  file="tests/e2e/$base.js"
  seed=0; head -30 "$file" | grep -q 'npm run seed' && seed=1
fi
{
  npm run migrate:fresh || exit 1
  if [ "$seed" = 1 ]; then npm run seed || exit 1; fi
} > "$out/results/$name.setup.txt" 2>&1 || { echo "RESULT $name: FAILED (database setup)" | tee -a "$log"; cat "$out/results/$name.setup.txt"; exit 1; }
npm start > "$out/results/$name.server.txt" 2>&1 &
servers=$!
if [ "$base" = access-walkthrough ]; then
  PORT=3001 SESSION_IDLE_MINUTES=0.1 SESSION_SERVER_GRACE_SECONDS=20 node src/server.js > "$out/results/$name.idle-server.txt" 2>&1 &
  servers="$servers $!"
fi
for port in 3000 $([ "$base" = access-walkthrough ] && echo 3001); do
  for i in $(seq 1 60); do curl -sf "http://localhost:$port/index.html" > /dev/null && break; sleep 1; done
done
start=$(date +%s)
if [ "$base" = two-step-walkthrough ]; then
  SHOTS="$out/shots" NODE_PATH=$(npm root -g) node "$file" > "$log" 2>&1
elif [ "$base" = guide-shots ]; then
  # the guide's pictures whose spec or screen changed (the sign-in page, the account menu), kept for the branch
  # (--stale goes by file times, which a fresh checkout does not keep, so the pictures of the screens S2 changed are named)
  code_=0
  for shot in getting-started-sign-in-page getting-started-account-menu admin-users-list admin-settings-page; do
    NODE_PATH=$(npm root -g) node "$file" --shot "$shot" >> "$log" 2>&1 || code_=1
  done
  git status --porcelain docs/manual/img | awk '{print $2}' | while read -r f; do
    mkdir -p "$out/manual-img/$(dirname "${f#docs/manual/img/}")" && cp "$f" "$out/manual-img/${f#docs/manual/img/}"
  done
  (exit $code_)
else
  NODE_PATH=$(npm root -g) node "$file" > "$log" 2>&1
fi
code=$?
secs=$(( $(date +%s) - start ))
kill $servers 2>/dev/null
sleep 1
cat "$log"
# no six-digit code, recovery code or key may reach the server's log (the server never prints one)
if grep -Eq '\b[A-Z2-9]{4}-[A-Z2-9]{4}\b|\b[A-Z2-7]{32}\b' "$out/results/$name.server.txt"; then
  echo "the server's log holds what looks like a recovery code or a key" | tee -a "$log"; code=1
fi
if [ "$code" -ne 0 ]; then verdict="FAILED (exit $code)"; elif [ "$secs" -gt 300 ]; then verdict="FAILED (over 5 minutes)"; code=1; else verdict=passed; fi
echo "RESULT $name: $verdict in $secs s" | tee -a "$log"
exit $code

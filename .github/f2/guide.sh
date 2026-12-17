#!/usr/bin/env bash
# F2's guide check on a fresh database with every seed: every picture of the user guide retaken (npm run guide:shots),
# npm run guide:check, and the PDF book (Download PDF) built in each layout through the app, as the guide page asks
# for it. Writes .github/f2/out/results (the logs, each book's text and page count, its cover as a picture) and
# leaves the new pictures in docs/manual/img.
set -u
out=.github/f2/out
res="$out/results"
mkdir -p "$res"
fail=0
{ npm run migrate:fresh && npm run seed; } > "$res/guide.setup.txt" 2>&1 || { echo "RESULT guide: FAILED (database setup)" | tee -a "$res/guide.txt"; cat "$res/guide.setup.txt"; exit 1; }
grep -c '^  \* ' "$res/guide.setup.txt" | sed 's/^/seed and migration files run: /' >> "$res/guide.txt"
grep -o '[0-9][0-9][0-9]_[a-z0-9_]*\.sql' "$res/guide.setup.txt" | tail -1 | sed 's/^/last seed: /' >> "$res/guide.txt"
npm start > "$res/guide.server.txt" 2>&1 &
server=$!
for i in $(seq 1 60); do curl -sf "http://localhost:3000/index.html" > /dev/null && break; sleep 1; done

# every picture, desktop and phone, light and dark, at device scale 2
start=$(date +%s)
NODE_PATH=$(npm root -g) npm run -s guide:shots -- --jobs 3 > "$res/guide-shots.txt" 2>&1 || fail=1
echo "guide:shots took $(( $(date +%s) - start )) s" >> "$res/guide-shots.txt"
tail -40 "$res/guide-shots.txt"
if [ "$fail" = 1 ]; then
  # a picture that timed out on a busy machine is taken again once, on its own
  failed=$(grep -o '^  [a-z-]*/[a-z0-9-]*:' "$res/guide-shots.txt" | sed 's#^  [a-z-]*/##; s/:$//' | sort -u)
  fail=0
  for s in $failed; do
    NODE_PATH=$(npm root -g) npm run -s guide:shots -- --shot "$s" >> "$res/guide-shots-retry.txt" 2>&1 || fail=1
  done
  cat "$res/guide-shots-retry.txt" 2>/dev/null
fi

# the guide's own check: chapters, anchors, needs marks, links, pictures present and fresh
npm run -s guide:check > "$res/guide-check.txt" 2>&1 || fail=1
cat "$res/guide-check.txt"

# the PDF book in each layout, as the admin who may read every chapter
curl -sf -c "$out/cookies" -H 'content-type: application/json' -d '{"username":"HICO001","password":"Admin@123"}' http://localhost:3000/api/auth/login > /dev/null || { echo "book: sign-in failed"; fail=1; }
for device in desktop phone; do for theme in light dark; do
  b="book-$device-$theme"
  s0=$(date +%s)
  if curl -sf -b "$out/cookies" -o "$out/$b.pdf" "http://localhost:3000/api/guide/book?device=$device&theme=$theme"; then
    pages=$(pdfinfo "$out/$b.pdf" | awk '/^Pages:/ {print $2}')
    pdftotext -layout "$out/$b.pdf" "$res/$b.txt"
    pdftoppm -f 1 -l 1 -r 60 -png "$out/$b.pdf" "$res/$b-cover"
    size=$(stat -c %s "$out/$b.pdf")
    ok=1
    grep -q "Nigerian Navy Officers' Personnel System" "$res/$b.txt" || ok=0
    for ch in "Personal Records" "Appointment" "Provisional Appointment" "Promotion" "Career & Advancement" "Exit / Retirement"; do grep -q "$ch" "$res/$b.txt" || ok=0; done
    if grep -qi "ratings\b\|rating's\|Special Drafting\|Discharge" "$res/$b.txt"; then grep -ni "ratings\b\|rating's\|Special Drafting\|Discharge" "$res/$b.txt" | head -20 > "$res/$b-old-words.txt"; fi
    echo "$b: $pages pages, $size bytes, built in $(( $(date +%s) - s0 )) s, officers' title and chapters: $([ $ok = 1 ] && echo yes || echo NO)" | tee -a "$res/guide.txt"
    [ "$ok" = 1 ] || fail=1
    rm -f "$out/$b.pdf"
  else
    echo "$b: FAILED to build" | tee -a "$res/guide.txt"; fail=1
  fi
done; done
kill $server 2>/dev/null
rm -f "$out/cookies"
echo "RESULT guide: $([ $fail = 0 ] && echo passed || echo FAILED)" | tee -a "$res/guide.txt"
exit $fail

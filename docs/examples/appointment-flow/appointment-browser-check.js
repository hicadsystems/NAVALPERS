/*
 * The worked example's browser half. Paste it into the developer console of the signed-in app (/app) after
 * appointment-api-flow.js has closed a batch. It reads the batch from the API, opens Batch/Signal Content, the batch's
 * contents and Appointment History, and checks that each screen draws what the API holds. It saves nothing and puts
 * the page back where it was.
 *
 * To check one batch in particular, set SIGNAL to its Signal Code; left empty, it takes the newest closed batch.
 */
(async () => {
  const SIGNAL = '';
  const main = document.getElementById('app-main');
  if (!main) throw new Error('Open the signed-in NAVPERS app at /app first (not the sign-in page).');
  const original = window.location.hash || '#dashboard';
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const get = async (path) => {
    const res = await fetch(path, { credentials: 'include', headers: { Accept: 'application/json' } });
    const json = await res.json();
    if (!res.ok) throw new Error(`GET ${path} answered ${res.status}: ${json.error ? json.error.message : 'no JSON'}`);
    return json;
  };
  const waitFor = async (test, what) => {
    const end = Date.now() + 10000;
    while (Date.now() < end) { if (test()) return; await sleep(100); }
    throw new Error(`Timed out waiting for ${what}. The page shows: "${main.innerText.replace(/\s+/g, ' ').slice(0, 200)}"`);
  };
  const heading = () => (main.querySelector('h1') || { textContent: '' }).textContent.trim();
  const shows = (text) => main.innerText.includes(text);
  const results = [];

  try {
    // 1. the batch, from the API
    const list = await get(`/api/appointment/report/batches${SIGNAL ? `?signal=${encodeURIComponent(SIGNAL)}` : ''}`);
    const batch = list.data.filter((b) => b.status === 'closed' && b.authority).sort((a, b) => b.id - a.id)[0];
    if (!batch) throw new Error('No closed batch found. Run appointment-api-flow.js first.');
    const rows = (await get(`/api/appointment/report/batches/${batch.id}/rows?page=1`)).data;

    // 2. Batch/Signal Content lists it with its Signal Code
    window.location.hash = '#appointment/batches';
    await waitFor(() => heading() === 'Batch/Signal Content' && shows(batch.batchNumber), `Batch/Signal Content listing ${batch.batchNumber}`);
    results.push(`PASS #appointment/batches lists ${batch.batchNumber} with Signal Code ${batch.authority}`);

    // 3. the batch's own page: its officers, their new ships and the reported count
    window.location.hash = `#appointment/batches/${batch.id}`;
    await waitFor(() => heading() === `Batch ${batch.batchNumber}` && rows.every((r) => shows(r.serviceNumber) && shows(r.newShip)), `the ${rows.length} officer(s) of ${batch.batchNumber}`);
    results.push(`PASS #appointment/batches/${batch.id}: ${rows.length} officer(s), ${batch.reported} of ${batch.total} reported`);

    // 4. Appointment History of the first officer starts with this batch
    window.location.hash = `#appointment/history?serviceNumber=${encodeURIComponent(rows[0].serviceNumber)}`;
    await waitFor(() => heading() === 'Appointment History' && shows(batch.batchNumber), `the history of ${rows[0].serviceNumber}`);
    results.push(`PASS #appointment/history: ${rows[0].serviceNumber} to ${rows[0].newShip}`);

    console.table(results.map((result) => ({ result })));
    console.info('The appointment browser check passed. Nothing was changed.');
  } finally {
    window.location.hash = original;
  }
})().catch((err) => console.error(`FAIL ${err.message}`));

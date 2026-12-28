'use strict';

/*
 * The worked example's API half: one appointment batch from List Of Officers Due to Close Batch and Update New
 * Appointment, through the same calls the Appointment screens make.
 *
 *   node docs/examples/appointment-flow/appointment-api-flow.js
 *
 * It writes to the database (a batch, its officers' postings, the approval, the close and the moves), and a closed
 * batch is final, so it runs only against a local address and is meant for a fresh demo database
 * (npm run migrate:fresh). Everything it checks is read from the data: today's date from the server, who is due from
 * the due list, the ships and appointments from the lists the screens use. Node 20 or later, no packages.
 *
 * Environment: NAVALPERS_BASE_URL (default http://localhost:3000), NAVALPERS_TEST_USERNAME and NAVALPERS_TEST_PASSWORD
 * (default the demo Administrator).
 *
 * Signing in takes two steps (two-step sign-in): the password, then a 6-digit code. A demo account's authenticator key
 * is worked out from its user name, as src/db/demo-two-step.js does on a demo database (never on a live one); closing a
 * batch then asks the session to confirm who it is (POST /api/auth/confirm) first.
 */
const crypto = require('crypto');
const BASE = (process.env.NAVALPERS_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const USER = process.env.NAVALPERS_TEST_USERNAME || 'HICO001';
const PASS = process.env.NAVALPERS_TEST_PASSWORD || 'Admin@123';

if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error(`Refusing to write to ${BASE}: this example closes a batch, which cannot be undone. Use a local app.`);
  process.exit(1);
}

// the cookies the sign-in sets: the sign-in ticket after the password, then the session (NAVPERS takes the session from
// its cookie only, never a Bearer header)
const jar = new Map();
const cookieHeader = () => [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      // every request that changes something must carry this header (403 CSRF without it)
      'X-Requested-With': 'navpers',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(jar.size ? { Cookie: cookieHeader() } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  for (const line of (res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie') || ''])) {
    const m = /^(navalpers_\w+)=([^;]*)/.exec(line);
    if (m) { if (m[2]) jar.set(m[1], m[2]); else jar.delete(m[1]); }
  }
  const json = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
  return { status: res.status, json };
}
/** The demo account's current 6-digit code (RFC 6238: HMAC-SHA1, 30 seconds), from its demo key. */
function demoCode(username, step = Math.floor(Date.now() / 30000)) {
  const key = crypto.createHmac('sha256', 'NAVPERS demo account, development only').update(`key:${username}`).digest().subarray(0, 20);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = crypto.createHmac('sha1', key).update(counter).digest();
  const at = mac[mac.length - 1] & 0xf;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1000000).padStart(6, '0');
}
function expect(label, condition, detail) {
  if (!condition) throw new Error(`${label}${detail ? `: ${JSON.stringify(detail).slice(0, 600)}` : ''}`);
  console.log(`PASS ${label}`);
}
/** Every page of a paged list (the Appointment lists give 25 a page). */
async function all(path) {
  const items = [];
  for (let page = 1; ; page += 1) {
    const r = await call('GET', `${path}${path.includes('?') ? '&' : '?'}page=${page}`);
    if (r.status !== 200) throw new Error(`GET ${path} answered ${r.status}: ${JSON.stringify(r.json)}`);
    items.push(...r.json.data);
    if (!r.json.meta || page >= r.json.meta.totalPages) return { items, json: r.json };
  }
}
const dmy = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');

(async () => {
  const started = Date.now();

  // 1. Sign in, and the lists every Appointment screen reads
  const health = await call('GET', '/api/health');
  expect('the server and the database are up', health.status === 200 && health.json.data.database === 'connected', health);
  let login = await call('POST', '/api/auth/login', { username: USER, password: PASS });
  if (login.status === 200 && login.json.data.step === 'two-step') {
    // the code from the authenticator app (this step's, or the next one's if this one was used a moment ago)
    const who = login.json.data.username;
    login = await call('POST', '/api/auth/login/verify', { code: demoCode(who) });
    if (login.status === 401) login = await call('POST', '/api/auth/login/verify', { code: demoCode(who, Math.floor(Date.now() / 30000) + 1) });
  }
  expect(`sign in as ${USER}`, login.status === 200 && jar.has('navalpers_session'), login);
  const confirmed = await call('POST', '/api/auth/confirm', { password: PASS });
  expect('Confirm It Is You (a closed batch cannot be undone, so the server asks first)', confirmed.status === 200, confirmed);
  const opt = await call('GET', '/api/appointment/options');
  expect('options: ships, appointments, approving ranks and today', opt.status === 200 && opt.json.data.ships.length && opt.json.data.appointments.length, opt);
  const { today, ships, appointments, approverRanks, rule } = opt.json.data;
  console.log(`     today is ${dmy(today)}; an officer is due after ${rule.dueMonths} months on a ship unless their rank has its own months`);

  // 2. List Of Officers Due: one officer who is due, in no batch, and whose department has nothing open
  const due = await all('/api/appointment/due');
  expect(`List Of Officers Due: ${due.json.summary.due} due, ${due.json.summary.inBatch} already in a batch`, due.items.length === due.json.summary.due, due.json.summary);
  const approvals = await call('GET', '/api/appointment/approvals');
  const busy = new Set(approvals.json.data.filter((d) => d.total > 0).map((d) => d.specialisationId));
  const pick = due.items.find((d) => !d.inBatch && !d.inProvisional && d.specialisationId && !busy.has(d.specialisationId));
  expect('an officer due whose department has no open batch', !!pick, due.items.slice(0, 5));
  const rankId = rule.byRank.find((r) => r.code === pick.rankCode || r.name === pick.rank).rankId;
  const filters = { specialisationId: pick.specialisationId, rankId };
  console.log(`     ${pick.serviceNumber} ${pick.name}, ${pick.rankCode}, ${pick.specialisation}, ${pick.months} months on ${pick.ship}`);

  // 3. Create Appointment Batch for that specialisation and rank
  const preview = await call('GET', `/api/appointment/batches/preview?specialisationId=${filters.specialisationId}&rankId=${filters.rankId}`);
  expect(`the preview: a new batch ${preview.json.data.batchNumber} for ${preview.json.data.toAdd} officer(s)`, preview.status === 200 && !preview.json.data.existing && preview.json.data.toAdd > 0, preview);
  const made = await call('POST', '/api/appointment/batches', filters);
  expect('Create Appointment Batch', made.status === 201 && made.json.data.created && made.json.data.added === preview.json.data.toAdd, made);
  const batch = made.json.data.batch;

  // 4. Movement Of Officers: a New Ship and an Appointed As for each officer
  const rows = (await all(`/api/appointment/batches/${batch.id}/rows`)).items;
  expect(`Movement Of Officers lists the batch's ${rows.length} officer(s)`, rows.length === made.json.data.added, rows);
  const refused = await call('PUT', `/api/appointment/batches/${batch.id}/rows/${rows[0].id}`, { shipId: rows[0].currentShipId });
  expect('Edit Posting refuses the officer\'s own ship and no Appointed As, a message for each field',
    refused.status === 422 && refused.json.error.fields.shipId && refused.json.error.fields.appointmentId, refused);
  const appointedAs = appointments.find((a) => a.active);
  for (const row of rows) {
    const ship = ships.find((s) => s.active && s.id !== row.currentShipId && s.id !== row.nowShipId);
    const r = await call('PUT', `/api/appointment/batches/${batch.id}/rows/${row.id}`, { shipId: ship.id, appointmentId: appointedAs.id, remark: 'Worked example' });
    expect(`Edit Posting: ${row.serviceNumber} to ${ship.name} as ${appointedAs.name}`, r.status === 200 && r.json.data.row.proposedShipId === ship.id, r);
  }

  // 5. Close Batch is refused until the department has approved
  const early = await call('POST', `/api/appointment/batches/${batch.id}/close`, { authority: 'EARLY', closeDate: today });
  expect('Close Batch before the approval is refused (409 BATCH_NOT_READY)', early.status === 409 && early.json.error.code === 'BATCH_NOT_READY', early);

  // 6. Approval: the department approves its officers
  const approved = await call('POST', `/api/appointment/approvals/${filters.specialisationId}`, {
    rank: approverRanks[approverRanks.length - 4], name: 'A. B. EXAMPLE', appointment: 'Director of Appointments',
  });
  expect(`Approve Department: ${approved.json.data && approved.json.data.officers} officer(s) of ${pick.specialisation}`, approved.status === 200 && approved.json.data.officers === rows.length, approved);
  const ready = await call('GET', `/api/appointment/batches/${batch.id}`);
  expect('the batch is ready to close', ready.json.data.readiness.ready === true, ready.json.data.readiness);

  // 7. Close Batch with a Signal Code (unique across batches and provisional appointments) and today's date
  const signal = `NHQ/EX/APPT/${String(Date.now()).slice(-6)}/${today.slice(0, 4)}`;
  const closed = await call('POST', `/api/appointment/batches/${batch.id}/close`, { authority: signal, closeDate: today });
  expect(`Close Batch ${batch.batchNumber} with Signal Code ${signal} on ${dmy(today)}`, closed.status === 200 && closed.json.data.batch.status === 'closed' && closed.json.data.officers === rows.length, closed);
  const again = await call('POST', `/api/appointment/batches/${batch.id}/close`, { authority: `${signal}/2`, closeDate: today });
  expect('a closed batch is final (409 BATCH_CLOSED)', again.status === 409 && again.json.error.code === 'BATCH_CLOSED', again);

  // 8. Update New Appointment: WEF today, so the officers move now
  const wef = await call('POST', `/api/appointment/batches/${batch.id}/wef`, { wef: today, specialisationId: filters.specialisationId });
  expect(`Set WEF for Department ${dmy(today)}: ${wef.json.data && wef.json.data.reported} moved`, wef.status === 200 && wef.json.data.reported === rows.length, wef);

  // 9. The reports and the audit trail show it
  const report = await call('GET', `/api/appointment/report/batches?signal=${encodeURIComponent(signal)}`);
  expect('Batch/Signal Content finds the batch by its Signal Code', report.status === 200 && report.json.data.length === 1 && report.json.data[0].batchNumber === batch.batchNumber, report);
  const history = await call('GET', `/api/appointment/report/history?serviceNumber=${encodeURIComponent(rows[0].serviceNumber)}`);
  const newest = history.json.data.items[0];
  expect(`Appointment History of ${rows[0].serviceNumber}: ${newest.oldShip} to ${newest.newShip}, ${newest.statusText}`,
    history.status === 200 && newest.batchNumber === batch.batchNumber && newest.authority === signal && newest.status === 'reported', newest);
  const audit = await call('GET', `/api/audit?table=batches&record=${encodeURIComponent(batch.batchNumber)}`);
  expect(`the Audit Trail holds the batch's ${audit.json.meta.total} change(s), the first an INSERT`, audit.status === 200 && audit.json.meta.total >= 2 && audit.json.data[audit.json.data.length - 1].action === 'INSERT', audit.json);

  console.log(`\nThe appointment flow passed in ${Math.round((Date.now() - started) / 1000)} s. Batch ${batch.batchNumber}, Signal Code ${signal}.`);
})().catch((err) => {
  console.error(`\nFAILED: ${err.message}`);
  process.exitCode = 1;
});

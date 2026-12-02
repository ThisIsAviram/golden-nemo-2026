/**
 * Golden Nemo 2026 – backend (Google Apps Script web app)
 * Writes every answer into the "Golden Nemo 2026 – תשובות ודשבורד" sheet,
 * reads the row back to verify it, and only then confirms to the page.
 *
 * Deploy: Extensions › Apps Script (bound to the sheet) or standalone with SHEET_ID,
 *         Deploy › New deployment › Web app › Execute as: Me · Who has access: Anyone.
 */
const SHEET_ID = '1UsvTJlHAvxBsK0s1KuX8_MNI-n-1BVheMYJR0UIbeak';
const TAB = {
  resp: '5 · מאגר תשובות', roster: 'רשימת שחיינים', settings: 'הגדרות',
  stock: 'מלאי מארז', orders: 'הזמנות מארז',
};
// Must match the header order of the responses tab (build_survey_sheet.py).
const COLUMNS = ['submitted_at', 'updated_at', 'submission_no', 'roster_id', 'name', 'status', 'email', 'edits', 'theme',
  'me_year', 'me_importance', 'me_belonging', 'me_comfort', 'me_text',
  'coach_avishag', 'coach_ido', 'coach_evgeny', 'pool_tlv', 'pool_rg', 'pool_barbour',
  'camp_gvulot', 'camp_nirdavid', 'camp_none', 'mgmt', 'social', 'volunteer', 'improve_text',
  'aw_persist', 'aw_caress', 'aw_host', 'aw_compete', 'aw_goodwoman', 'aw_jouli', 'aw_joiner',
  'aw_recruiter', 'aw_nemo', 'aw_comeback', 'aw_lifetime', 'aw_golden', 'token'];
const RATINGS = ['me_year', 'me_importance', 'me_belonging', 'me_comfort', 'coach_avishag', 'coach_ido', 'coach_evgeny',
  'pool_tlv', 'pool_rg', 'pool_barbour', 'mgmt'];
const AWARDS = COLUMNS.filter((k) => k.indexOf('aw_') === 0);
const BOOLS = ['camp_gvulot', 'camp_nirdavid', 'camp_none'];
const TEXTS = ['me_text', 'improve_text'];
const VOLUNTEER = ['כן, ברור', 'אולי בהמשך', 'לא כרגע'];

/* ---------------- routing ---------------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    switch (p.action) {
      case 'health': return json_(health_());
      case 'roster': checkCode_(p.k); return json_(rosterPublic_());
      case 'load': checkCode_(p.k); return json_(loadByToken_(p.t));
      case 'stock': checkCode_(p.k); return json_(stock_(p.cut, p.size));
      default: return json_({ ok: false, code: 'UNKNOWN_ACTION' });
    }
  } catch (err) { return json_(fail_(err)); }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.website) return json_({ ok: false, code: 'BOT' }); // honeypot
    checkCode_(body.k);
    if (body.action === 'submit') return json_(submit_(body));
    if (body.action === 'order') return json_(order_(body));
    if (body.action === 'resend') return json_(resend_(body));
    return json_({ ok: false, code: 'UNKNOWN_ACTION' });
  } catch (err) { return json_(fail_(err)); }
}

/* ---------------- helpers ---------------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function tab_(name) { const s = ss_().getSheetByName(name); if (!s) throw err_('NO_TAB', name); return s; }
function err_(code, msg) { const e = new Error(msg || code); e.code = code; return e; }
function fail_(e) { console.error(e); return { ok: false, code: e.code || 'SERVER_ERROR', message: String(e.message || e) }; }
function norm_(s) { return String(s == null ? '' : s).trim().toLowerCase(); }

function settings_() {
  const cache = CacheService.getScriptCache(); const hit = cache.get('settings');
  if (hit) return JSON.parse(hit);
  const rows = tab_(TAB.settings).getDataRange().getValues().slice(1);
  const out = {}; rows.forEach((r) => { if (r[0]) out[String(r[0]).trim()] = String(r[1]).trim(); });
  cache.put('settings', JSON.stringify(out), 300);
  return out;
}
function checkCode_(k) {
  const code = settings_().ACCESS_CODE;
  if (code && norm_(k) !== norm_(code)) throw err_('BAD_CODE', 'קוד הגישה לא נכון');
}

function roster_() {
  const v = tab_(TAB.roster).getDataRange().getValues();
  return v.slice(1).filter((r) => r[0]).map((r) => ({
    id: String(r[0]), name: String(r[1]), display: String(r[2]), email: norm_(r[3]),
    alt: String(r[4] || '').split(/[\s,;]+/).map(norm_).filter(Boolean), status: String(r[5]),
    active: r[6] === 'כן', sessions: Number(r[7]) || 0, canVote: r[9] === 'כן', nominee: r[10] === 'כן', photo: String(r[11] || ''),
  }));
}
function rosterPublic_() {
  const r = roster_();
  return {
    ok: true,
    voters: r.filter((x) => x.canVote).map((x) => ({ id: x.id, name: x.name, sessions: x.sessions })),
    nominees: r.filter((x) => x.nominee).map((x) => ({ id: x.id, display: x.display, sessions: x.sessions, photo: x.photo })),
  };
}

/* ---------------- submit with read-back verification ---------------- */
function validate_(a, nomineeNames) {
  RATINGS.forEach((k) => { const n = Number(a[k]); if (!(n === 9 || (n >= 1 && n <= 5 && Math.round(n) === n))) throw err_('MISSING', k); });
  if (!BOOLS.some((k) => a[k] === true)) throw err_('MISSING', 'camps');
  if (a.camp_none === true && (a.camp_gvulot === true || a.camp_nirdavid === true)) throw err_('INVALID', 'camps');
  if (!String(a.social || '').trim()) throw err_('MISSING', 'social');
  if (VOLUNTEER.indexOf(a.volunteer) < 0) throw err_('MISSING', 'volunteer');
  AWARDS.forEach((k) => { if (nomineeNames.indexOf(a[k]) < 0) throw err_('MISSING', k); });
  // free text: cap length and neutralise spreadsheet formulas (=, +, -, @)
  TEXTS.forEach((k) => { let t = String(a[k] || '').slice(0, 1500); if (/^[=+\-@]/.test(t)) t = '\u200B' + t; a[k] = t; });
}

function findRow_(sheet, colKey, value) {
  const col = COLUMNS.indexOf(colKey) + 1, last = sheet.getLastRow();
  if (last < 2) return 0;
  const vals = sheet.getRange(2, col, last - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(value)) return i + 2;
  return 0;
}

function submit_(body) {
  const s = settings_(); const people = roster_();
  const voter = people.find((p) => p.id === body.id);
  if (!voter || !voter.canVote) throw err_('NOT_ON_ROSTER', 'השם לא נמצא ברשימה');
  const mail = norm_(body.email);
  if (mail !== voter.email && voter.alt.indexOf(mail) < 0) throw err_('EMAIL_MISMATCH', 'המייל לא תואם למה שרשום אצלנו');
  const a = body.answers || {};
  validate_(a, people.filter((p) => p.nominee).map((p) => p.display));

  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tab_(TAB.resp);
    let row = findRow_(sh, 'roster_id', voter.id);
    let prev = null;
    if (row) {
      prev = sh.getRange(row, 1, 1, COLUMNS.length).getValues()[0];
      const token = prev[COLUMNS.indexOf('token')];
      if (!body.t || body.t !== token) { sendLink_(voter, mail, token, s, true); return { ok: false, code: 'ALREADY_VOTED', first: first_(voter.name) }; }
      if (s.EDIT_UNTIL && new Date() > new Date(s.EDIT_UNTIL + 'T23:59:59+02:00')) throw err_('EDIT_CLOSED', 'העריכה נסגרה');
    }
    const now = new Date();
    const rec = {
      submitted_at: prev ? prev[0] : now, updated_at: now,
      submission_no: prev ? prev[2] : Math.max(1, sh.getLastRow()),
      roster_id: voter.id, name: voter.name, status: voter.status, email: mail,
      edits: prev ? Number(prev[7] || 0) + 1 : 0, theme: body.theme === 'night' ? 'night' : 'calm',
      token: prev ? prev[COLUMNS.indexOf('token')] : Utilities.getUuid(),
    };
    COLUMNS.forEach((k) => { if (!(k in rec)) rec[k] = k === 'social' ? String(a.social) : (a[k] === undefined ? '' : a[k]); });
    const values = COLUMNS.map((k) => rec[k]);
    if (!row) { sh.appendRow(values); row = sh.getLastRow(); } else { sh.getRange(row, 1, 1, values.length).setValues([values]); }
    SpreadsheetApp.flush();

    // read back and compare every answer cell before confirming
    const back = sh.getRange(row, 1, 1, COLUMNS.length).getValues()[0];
    const bad = COLUMNS.filter((k, i) => i > 2 && String(back[i]) !== String(values[i]));
    if (bad.length) throw err_('VERIFY_FAILED', bad.join(','));

    sendConfirmation_(voter, mail, rec, s);
    return { ok: true, verified: true, first: first_(voter.name), submissionNo: rec.submission_no, updated: !!prev };
  } finally { lock.releaseLock(); }
}

function first_(name) { return String(name).split(' ')[0]; }
function editLink_(token, s) { return `${s.PAGE_URL}?k=${encodeURIComponent(s.ACCESS_CODE || '')}&t=${encodeURIComponent(token)}`; }

function sendConfirmation_(voter, mail, rec, s) {
  const link = editLink_(rec.token, s);
  MailApp.sendEmail({
    to: mail, name: 'Nemos TLV', subject: rec.edits ? 'Golden Nemo · ההצבעה שלך עודכנה' : 'Golden Nemo · ההצבעה שלך נשמרה',
    htmlBody: `<div dir="rtl" style="font-family:Arial;font-size:16px;color:#142B25">
      <p>היי ${first_(voter.name)},</p><p>ההצבעה שלך נשמרה ונבדקה (הגשה #${rec.submission_no}).</p>
      <p>רוצה לשנות משהו? אפשר עד ${s.EDIT_UNTIL} דרך הקישור האישי:<br><a href="${link}">עריכת ההצבעה שלי</a></p>
      <p>נתראה ב-Golden Nemo · 26.12 · 20:00</p><p style="color:#4A5F57;font-size:13px">הקישור אישי – לא להעביר הלאה.</p></div>`,
  });
}
function sendLink_(voter, mail, token, s) {
  MailApp.sendEmail({ to: mail, name: 'Nemos TLV', subject: 'Golden Nemo · הקישור לעריכת ההצבעה שלך',
    htmlBody: `<div dir="rtl" style="font-family:Arial;font-size:16px">כבר יש הצבעה בשם הזה. לעריכה: <a href="${editLink_(token, s)}">הקישור האישי שלך</a></div>` });
}
function resend_(body) {
  const people = roster_(); const voter = people.find((p) => p.id === body.id);
  if (!voter) throw err_('NOT_ON_ROSTER');
  const mail = norm_(body.email);
  if (mail !== voter.email && voter.alt.indexOf(mail) < 0) throw err_('EMAIL_MISMATCH');
  const sh = tab_(TAB.resp); const row = findRow_(sh, 'roster_id', voter.id);
  if (!row) throw err_('NO_VOTE');
  sendLink_(voter, mail, sh.getRange(row, COLUMNS.indexOf('token') + 1).getValue(), settings_());
  return { ok: true };
}

function loadByToken_(t) {
  if (!t) throw err_('NO_TOKEN');
  const s = settings_(); const sh = tab_(TAB.resp); const row = findRow_(sh, 'token', t);
  if (!row) throw err_('BAD_TOKEN', 'הקישור לא תקף');
  const v = sh.getRange(row, 1, 1, COLUMNS.length).getValues()[0];
  const a = {}; COLUMNS.forEach((k, i) => { a[k] = v[i]; });
  return { ok: true, id: a.roster_id, first: first_(a.name), email: a.email, theme: a.theme,
    editOpen: !s.EDIT_UNTIL || new Date() <= new Date(s.EDIT_UNTIL + 'T23:59:59+02:00'),
    answers: COLUMNS.slice(9, -1).reduce((o, k) => { o[k] = a[k]; return o; }, {}) };
}

/* ---------------- merch bundle: live stock + 48h hold ---------------- */
function stockRows_() {
  const sh = tab_(TAB.stock); const v = sh.getDataRange().getValues().slice(1);
  return v.map((r, i) => ({ row: i + 2, cut: String(r[0]), size: String(r[1]), available: Number(r[5]) || 0 }));
}
function stock_(cut, size) {
  const rows = stockRows_();
  if (cut && size) { const r = rows.find((x) => x.cut === cut && x.size === size); return { ok: true, available: r ? r.available : 0 }; }
  return { ok: true, items: rows.map((x) => ({ cut: x.cut, size: x.size, available: x.available })) };
}
function order_(body) {
  const s = settings_(); const voter = roster_().find((p) => p.id === body.id);
  if (!voter) throw err_('NOT_ON_ROSTER');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    releaseExpired();
    SpreadsheetApp.flush();
    const it = stockRows_().find((x) => x.cut === body.cut && x.size === body.size);
    if (!it || it.available < 1) return { ok: false, code: 'OUT_OF_STOCK' };
    const sh = tab_(TAB.orders); const no = 'G-' + String(sh.getLastRow()).padStart(3, '0');
    const hold = new Date(Date.now() + (Number(s.MERCH_HOLD_HOURS) || 48) * 3600e3);
    sh.appendRow([no, new Date(), body.cut, body.size, voter.name, 'ממתין לתשלום', norm_(body.email), hold]);
    return { ok: true, orderNo: no, holdUntil: hold.toISOString(), paybox: s.PAYBOX_URL, price: Number(s.MERCH_PRICE) || 125 };
  } finally { lock.releaseLock(); }
}
/** Time trigger (hourly): pending orders past their hold go back to stock. */
function releaseExpired() {
  const sh = tab_(TAB.orders); const last = sh.getLastRow(); if (last < 2) return;
  const v = sh.getRange(2, 1, last - 1, 8).getValues(); const now = new Date();
  v.forEach((r, i) => { if (r[5] === 'ממתין לתשלום' && r[7] && new Date(r[7]) < now) sh.getRange(i + 2, 6).setValue('בוטל – לא שולם'); });
}

/* ---------------- health + self test ---------------- */
function health_() {
  const sh = tab_(TAB.resp);
  return { ok: true, responses: Math.max(0, sh.getLastRow() - 1), roster: roster_().length, time: new Date().toISOString() };
}
/** Run from the editor before launch: writes a TEST row, verifies it, deletes it. */
function selfTest() {
  const sh = tab_(TAB.resp);
  const values = COLUMNS.map((k) => (k === 'roster_id' ? 'TEST' : k === 'name' ? 'בדיקה' : RATINGS.indexOf(k) >= 0 ? 3 : k));
  sh.appendRow(values); SpreadsheetApp.flush();
  const row = findRow_(sh, 'roster_id', 'TEST');
  const back = sh.getRange(row, 1, 1, COLUMNS.length).getValues()[0];
  const ok = back.every((v, i) => String(v) === String(values[i]));
  sh.deleteRow(row);
  console.log(ok ? 'SELF TEST OK – write + read-back verified' : 'SELF TEST FAILED');
  return ok;
}

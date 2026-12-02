/* Golden Nemo 2026 – survey app (vanilla JS, no build step).
 * Talks to the Apps Script web app in config.js. Without API_URL it runs in demo mode. */
(() => {
  'use strict';
  const CFG = window.GN_CONFIG || {};
  const DEMO = !CFG.API_URL;
  const LS = 'gn26';
  const qs = new URLSearchParams(location.search);

  /* ---------------- content ---------------- */
  const NA9 = 9;
  const SCREENS = {
    me: { layer: 1, title: 'קודם כול,<br>השנה שלך.', items: [
      { k: 'me_year', t: 'איך הייתה השנה שלך במים?', lo: 'קשה', hi: 'מעולה' },
      { k: 'me_importance', t: 'עד כמה חשוב לך להיות חלק מהקבוצה?', lo: 'בכלל לא', hi: 'מאוד' },
      { k: 'me_belonging', t: 'עד כמה יש לך תחושת שייכות לפעילויות?', lo: 'בכלל לא', hi: 'מאוד' },
      { k: 'me_comfort', t: 'כמה נוח לך בפעילות הקבוצה?', lo: 'לא נוח', hi: 'נוח מאוד' },
    ], text: { k: 'me_text', t: 'במשפט אחד: מה הקבוצה נתנה לך השנה?', ph: 'חברים, כושר, שקט בראש…' } },
    coaches: { layer: 2, title: 'איך היו<br>האימונים?', na: 'לא התאמנתי אצל', items: [
      { k: 'coach_avishag', t: 'אבישג · ראשון', lo: 'חלש', hi: 'מצוין' },
      { k: 'coach_ido', t: 'עידו · שלישי', lo: 'חלש', hi: 'מצוין' },
      { k: 'coach_evgeny', t: 'יבגני · חמישי', lo: 'חלש', hi: 'מצוין' },
    ] },
    pools: { layer: 2, title: 'ומה עם<br>הבריכות?', na: 'לא שוחה שם', items: [
      { k: 'pool_tlv', t: 'קאנטרי תל אביב · ראשון', lo: 'חלש', hi: 'מצוין' },
      { k: 'pool_rg', t: 'קאנטרי רמת גן · שלישי', lo: 'חלש', hi: 'מצוין' },
      { k: 'pool_barbour', t: 'בית בארבור · חמישי (חדש השנה)', lo: 'חלש', hi: 'מצוין' },
    ] },
    team: { layer: 2, title: 'מחוץ<br>למים.', items: [
      { k: 'mgmt', t: 'איך עבדה הנהלת הקבוצה השנה?', lo: 'חלש', hi: 'מצוין' },
    ] },
  };
  const CAMPS = [['camp_gvulot', 'גבולות', 'יוני'], ['camp_nirdavid', 'ניר דוד', 'אוקטובר'], ['camp_none', 'לא הייתי', 'באף מחנה']];
  const SOCIAL = ['ערב קריוקי', 'שחייה בים', 'טיול שטח', 'באולינג', 'הצגה / תרבות', 'בראנץ׳ אחרי אימון', 'טיול יקבים', 'תחרות פנימית'];
  const VOLUNTEER = ['כן, ברור', 'אולי בהמשך', 'לא כרגע'];
  const AWARDS = [
    ['aw_persist', 'פרס ההתמדה', 'גשם, חמסין או 20:00 בחמישי – תמיד במים.'],
    ['aw_caress', 'פרס הליטוף', 'מי שתמיד יש לו מילה טובה, חיבוק או צ׳פחה.'],
    ['aw_host', 'פרס האירוח', 'הבית הפתוח, הארוחה, המרפסת.'],
    ['aw_compete', 'פרס התחרותיות', 'שעון ביד, עין על המסלול הסמוך.'],
    ['aw_goodwoman', 'האישה הטובה', 'הפרס המסורתי של הקבוצה.'],
    ['aw_jouli', 'מועדון בז׳ולי', 'מי שתמיד נשאר לבירה אחרי האימון.'],
    ['aw_joiner', 'הצטרפות השנה', 'הגיע.ה השנה ומרגיש.ה כאילו תמיד היה.תה כאן.'],
    ['aw_recruiter', 'גיוס השנה', 'מי שהביא.ה הכי הרבה חברים לקבוצה.'],
    ['aw_nemo', 'מחפשים את נמו', 'נעלם.ה לנו – רוצים אותך בחזרה.'],
    ['aw_comeback', 'קאמבק השנה', 'חזרה מרשימה למים.'],
    ['aw_lifetime', 'מפעל חיים', 'עמוד תווך של הקבוצה.'],
    ['aw_golden', 'Golden Nemo', 'הפרס הגדול. רק אחד.ת.'],
  ];
  const ORDER = ['welcome', 'identify', 'me', 'coaches', 'pools', 'team', 'awards', ...AWARDS.map((_, i) => 'award:' + i), 'review'];
  const EMO = ['😣', '🙁', '😐', '🙂', '🤩'];
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L2.9 9.4l6.3-.9z" fill="FILL" stroke="currentColor" stroke-width="1.6"/></svg>';
  const ARROW = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>';
  const SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  const TICK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* ---------------- state ---------------- */
  const saved = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; } })();
  const S = {
    step: saved.step || 'welcome', answers: saved.answers || {}, id: saved.id || '', email: saved.email || '',
    code: qs.get('k') || saved.code || '', token: qs.get('t') || saved.token || '',
    theme: saved.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'calm'),
    mode: saved.mode || 'num', voters: [], nominees: [], q: '', banner: '', busy: false, result: null, tried: false,
    merch: { cut: '', size: '', st: '', order: null },
  };
  const save = () => { try { localStorage.setItem(LS, JSON.stringify({ step: S.step, answers: S.answers, id: S.id, email: S.email, code: S.code, token: S.token, theme: S.theme, mode: S.mode })); } catch {} };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = S.answers;

  /* ---------------- api ---------------- */
  const DEMO_PEOPLE = ['דנה לוי', 'עומר כהן', 'נוי ברק', 'אלכס שמש', 'מאיה דור', 'יואב רז', 'שירן אבן', 'רון גל', 'טל יערי', 'איתן בר'];
  async function api(method, params) {
    if (DEMO) return demoApi(method, params);
    const opt = method === 'GET' ? {} : { method: 'POST', body: JSON.stringify({ ...params, k: S.code }) };
    const url = method === 'GET' ? `${CFG.API_URL}?${new URLSearchParams({ ...params, k: S.code })}` : CFG.API_URL;
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(url, opt);
        return await r.json();
      } catch (e) { last = e; await new Promise((res) => setTimeout(res, 800 * (i + 1))); }
    }
    return { ok: false, code: 'NETWORK', message: String(last) };
  }
  async function demoApi(method, p) {
    await new Promise((r) => setTimeout(r, 600));
    if (p.action === 'roster') return { ok: true, voters: DEMO_PEOPLE.map((n, i) => ({ id: 'D' + i, name: n, sessions: 60 - i * 4 })), nominees: DEMO_PEOPLE.map((n, i) => ({ id: 'D' + i, display: n.split(' ')[0] + ' ' + n.split(' ')[1][0] + '.', sessions: 60 - i * 4 })) };
    if (p.action === 'submit') return { ok: true, verified: true, first: (S.voters.find((v) => v.id === S.id) || { name: 'שחיין.ית' }).name.split(' ')[0], submissionNo: 23, updated: !!S.token };
    if (p.action === 'stock') return { ok: true, available: p.size === 'XL' ? 0 : 3 };
    if (p.action === 'order') return { ok: true, orderNo: 'G-031', paybox: '', price: 125 };
    return { ok: true };
  }

  /* ---------------- helpers ---------------- */
  const voter = () => S.voters.find((v) => v.id === S.id);
  const ratingKeys = (sc) => (SCREENS[sc] ? SCREENS[sc].items.map((i) => i.k) : []);
  function missingOn(step) {
    if (step === 'identify') return (voter() ? 0 : 1) + (/.+@.+\..+/.test(S.email) ? 0 : 1);
    if (step.startsWith('award:')) return A[AWARDS[+step.split(':')[1]][0]] ? 0 : 1;
    let m = ratingKeys(step).filter((k) => !A[k]).length;
    if (step === 'pools' && !CAMPS.some(([k]) => A[k])) m++;
    if (step === 'team') { if (!A.social) m++; if (!A.volunteer) m++; }
    return m;
  }
  const allMissing = () => ORDER.filter((s) => !['welcome', 'awards', 'review'].includes(s)).reduce((n, s) => n + missingOn(s), 0);
  function go(step) { S.step = step; S.banner = ''; S.tried = false; S.q = ''; save(); render(); window.scrollTo(0, 0); }
  function next() {
    if (missingOn(S.step)) { S.tried = true; render(); return; }
    const i = ORDER.indexOf(S.step); go(ORDER[Math.min(i + 1, ORDER.length - 1)]);
  }
  function back() { const i = ORDER.indexOf(S.step); if (i > 0) go(ORDER[i - 1]); }
  function progressTiles() {
    const i = Math.max(0, ORDER.indexOf(S.step) - 1), n = ORDER.length - 2;
    const on = Math.round((i / n) * 12);
    return `<div class="tiles" aria-hidden="true">${Array.from({ length: 12 }, (_, j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  const layerName = (l) => ['', 'אני', 'הקבוצה', 'התחרות'][l];
  const themeBtn = () => `<button class="icon-btn" data-act="theme" aria-label="${S.theme === 'night' ? 'מעבר לערכת בוקר שקט' : 'מעבר לערכת לילה זהוב'}">${S.theme === 'night' ? SUN : MOON}</button>`;
  const cta = (text, act = 'next', dis = false) => `<div class="action"><button class="cta" data-act="${act}" ${dis ? 'disabled' : ''}><span>${text}</span>${ARROW}</button></div>`;
  const banner = () => (S.banner ? `<div class="banner" role="alert">${S.banner}</div>` : '');
  function header(count, total, layer) {
    return `<div class="top"><div style="display:flex;align-items:baseline;gap:10px">
      <button class="icon-btn" data-act="back" aria-label="חזרה"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
      <span class="count">${String(count).padStart(2, '0')}<small>/${String(total).padStart(2, '0')}</small></span>
      <span class="eyebrow">שכבה ${layer} · ${layerName(layer)}</span></div>${themeBtn()}</div>${progressTiles()}`;
  }
  function scale(k, item, naText) {
    const v = +A[k] || 0, m = S.mode;
    const btns = [1, 2, 3, 4, 5].map((n) => {
      const exact = v === n, filled = v && v !== NA9 && n <= v;
      const cls = m === 'emoji' ? (exact ? 'on' : '') : m === 'num' ? (exact ? 'on' : filled ? 'fill' : '') : '';
      const inner = m === 'star' ? STAR.replace('FILL', filled ? 'currentColor' : 'none') : m === 'emoji' ? EMO[n - 1] : n;
      return `<button class="${cls}" data-act="rate" data-k="${k}" data-v="${n}" aria-label="${n} מתוך 5" aria-pressed="${exact}">${inner}</button>`;
    }).join('');
    return `<div class="scale ${m}${v && v !== NA9 ? ' has' : ''}" role="group" aria-label="${esc(item.t)}">${btns}</div>
      <div class="ends"><span>${item.lo}</span><button class="na" data-act="rate" data-k="${k}" data-v="9" aria-pressed="${v === NA9}">${v === NA9 ? '✓ ' : ''}${naText || 'לא רלוונטי'}</button><span>${item.hi}</span></div>`;
  }
  const modes = () => `<div class="modes" role="group" aria-label="סגנון הדירוג">${[['star', 'כוכבים'], ['emoji', 'אימוג׳י'], ['num', 'מספרים']].map(([id, l]) => `<button data-act="mode" data-v="${id}" aria-pressed="${S.mode === id}">${l}</button>`).join('')}</div>`;

  /* ---------------- screens ---------------- */
  function vWelcome() {
    const needCode = !DEMO && !S.code;
    return `<section class="screen"><div class="body">
      <div class="top"><span class="kicker">TLV NEMOS · 2026</span>${themeBtn()}</div>
      <img class="poster" src="assets/poster.jpg" alt="כרזת Golden Nemo – שחיינים בבריכה וכדור דיסקו">
      <span class="eyebrow">הסקר הגדול · 2026</span>
      <h1>השנה שלנו במים.<br>הקול שלך קובע.</h1>
      <p class="lead">כ-6 דקות, מהאישי אל הכללי. אפשר לעצור ולחזור – הכול נשמר במכשיר.</p>
      <div class="layers">${[['1', 'אני', 'איך הייתה השנה שלך'], ['2', 'הקבוצה', 'מאמנים, בריכות, מחנות וחברה'], ['3', 'התחרות', '12 פרסי Golden Nemo']].map(([n, a, b]) => `<div><b class="n">${n}</b><span style="display:flex;flex-direction:column;gap:2px"><b>${a}</b><small style="color:var(--sub)">${b}</small></span></div>`).join('')}</div>
      ${needCode ? `<label class="label" for="code">קוד הגישה מהוואטסאפ</label><input id="code" class="field" data-in="code" autocomplete="off" value="${esc(S.code)}">` : ''}
      ${DEMO ? '<div class="banner"><b>מצב הדגמה.</b> אין חיבור לגיליון – התשובות לא נשמרות.</div>' : ''}${banner()}
    </div>${cta('מתחילים', 'start')}</section>`;
  }
  function vIdentify() {
    const v = voter(), q = S.q.trim();
    const sug = q && !v ? S.voters.filter((p) => p.name.includes(q)).slice(0, 5) : [];
    return `<section class="screen"><div class="rail">${header(0, 2, 1).replace('<span class="eyebrow">שכבה 1 · אני</span>', '<span class="eyebrow">רגע לפני שקופצים</span>')}
      <h1>איזה כיף<br>שבאת!</h1><p class="lead">רק נכיר רגע. השם והמייל מוודאים שכל קול נספר פעם אחת, ואליו נשלח קישור אישי לעריכה.</p></div>
      <div class="body">
      <label class="label" for="who">מה השם שלך?</label>
      <div class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input id="who" data-in="q" placeholder="מתחילים להקליד…" autocomplete="off" value="${esc(v ? v.name : S.q)}"></div>
      ${sug.length ? `<div class="people">${sug.map((p) => `<button class="person" data-act="pickme" data-id="${p.id}"><span class="photo">${esc(p.name[0])}</span><span class="who"><b>${esc(p.name)}</b></span></button>`).join('')}</div>` : ''}
      <label class="sr" for="whosel">בחירה מהרשימה</label>
      <select id="whosel" class="field" data-in="sel"><option value="">או בחירה מהרשימה המלאה</option>${S.voters.slice().sort((a, b) => a.name.localeCompare(b.name, 'he')).map((p) => `<option value="${p.id}" ${p.id === S.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <label class="label" for="mail">והמייל?</label>
      <input id="mail" class="field" type="email" inputmode="email" dir="ltr" autocomplete="email" data-in="email" placeholder="name@gmail.com" value="${esc(S.email)}">
      <small class="opt">אותו מייל שרשום אצלנו ב-Arbox. לא נשתף ולא נשלח ספאם.</small>
      <input class="hp" tabindex="-1" autocomplete="off" data-in="website" aria-hidden="true">
      ${v ? `<div class="ok-box"><b style="color:var(--acc)">היי ${esc(v.name.split(' ')[0])}, טוב לראות אותך</b><small>${v.sessions ? v.sessions + ' אימונים ב-2026.' : 'כיף שחזרת אלינו לסקר.'} נשאר רק לענות.</small></div>` : ''}
      ${banner()}</div>${cta(missingOn('identify') ? (v ? 'נשאר מייל' : 'נשאר לבחור שם') : 'יאללה, מתחילים', 'next', !!missingOn('identify'))}</section>`;
  }
  function vRatings(step) {
    const sc = SCREENS[step], keys = ratingKeys(step), done = keys.filter((k) => A[k]).length;
    let extra = '';
    if (step === 'pools') extra = `<div class="q ${S.tried && !CAMPS.some(([k]) => A[k]) ? 'missing' : ''}"><span class="q-text">באילו מחנות השתתפת השנה?</span><div class="grid3">${CAMPS.map(([k, a, b]) => `<button class="chip" data-act="camp" data-k="${k}" aria-pressed="${!!A[k]}"><b>${a}</b><small>${b}</small></button>`).join('')}</div></div>`;
    if (step === 'team') extra = `
      <div class="q ${S.tried && !A.social ? 'missing' : ''}"><span class="q-text">אילו מפגשים בא לך ב-2027? <span class="opt">אפשר כמה</span></span><div class="chips">${SOCIAL.map((c) => `<button class="chip" data-act="social" data-v="${c}" aria-pressed="${(A.social || '').split(', ').includes(c)}">${c}</button>`).join('')}</div></div>
      <div class="q ${S.tried && !A.volunteer ? 'missing' : ''}"><span class="q-text">בא לך לקחת חלק בהובלת הקבוצה?</span><div class="grid3">${VOLUNTEER.map((c) => `<button class="chip" data-act="vol" data-v="${c}" aria-pressed="${A.volunteer === c}">${c}</button>`).join('')}</div></div>
      <label class="q"><span class="q-text">דבר אחד לשפר ב-2027 <span class="opt">(לא חובה)</span></span><textarea data-in="improve_text" placeholder="אימונים, חברה, תקשורת…">${esc(A.improve_text || '')}</textarea></label>`;
    if (sc.text) extra = `<label class="q"><span class="q-text">${sc.text.t} <span class="opt">(לא חובה)</span></span><textarea data-in="${sc.text.k}" placeholder="${sc.text.ph}">${esc(A[sc.text.k] || '')}</textarea></label>`;
    const left = missingOn(step);
    const nextLabel = step === 'team' ? 'לשכבה הבאה: התחרות' : step === 'me' ? 'לשכבה הבאה: הקבוצה' : 'המשך';
    return `<section class="screen"><div class="rail">${header(done, keys.length, sc.layer)}<h1>${sc.title}</h1>${modes()}</div>
      <div class="body">${sc.items.map((it, i) => `<div class="q ${S.tried && !A[it.k] ? 'missing' : ''}"><div class="q-head"><span class="q-num">${String(i + 1).padStart(2, '0')}</span><span class="q-text">${it.t}</span></div>${scale(it.k, it, sc.na)}</div>`).join('')}${extra}${banner()}</div>
      ${cta(left ? `חובה: נשארו ${left}` : nextLabel, 'next', false)}</section>`;
  }
  function vAwards() {
    return `<section class="screen"><div class="rail">${header(0, 12, 3)}<span class="kicker">GOLDEN NEMO</span><h1>12 פרסים.<br>קול אחד בכל פרס.</h1></div>
      <div class="body"><p class="lead">בוחרים שחיין.ית אחד.ת לכל פרס. מחפשים לפי שם, ובכל שלב אפשר לחזור אחורה ולשנות.</p>
      <div class="layers">${AWARDS.map(([, t], i) => `<div><b class="n">${String(i + 1).padStart(2, '0')}</b><span>${t}</span></div>`).join('')}</div></div>${cta('מתחילים להצביע')}</section>`;
  }
  function vAward(i) {
    const [k, t, d] = AWARDS[i], q = S.q.trim();
    const list = S.nominees.filter((p) => !q || p.display.includes(q));
    return `<section class="screen"><div class="rail">${header(i + 1, 12, 3)}<span class="kicker">GOLDEN NEMO · פרס ${i + 1}</span><h1>${t}</h1><p class="lead">${d}</p></div>
      <div class="body"><div class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input data-in="q" placeholder="חיפוש לפי שם" aria-label="חיפוש לפי שם" value="${esc(S.q)}" autocomplete="off"></div>
      <div class="people">${list.map((p) => { const on = A[k] === p.display; return `<button class="person" data-act="nominate" data-k="${k}" data-v="${esc(p.display)}" aria-pressed="${on}"><span class="photo">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(p.display[0])}</span><span class="who"><b>${esc(p.display)}</b>${p.sessions ? `<small>${p.sessions} אימונים ב-2026</small>` : ''}</span><span class="tick">${on ? TICK : ''}</span></button>`; }).join('') || '<p class="lead">לא נמצא שם כזה ברשימת המועמדים.</p>'}</div>
      ${S.tried && !A[k] ? '<div class="banner"><b>חובה:</b> בחירה אחת בפרס הזה.</div>' : ''}</div>
      ${cta(A[k] ? (i < 11 ? `לפרס הבא · ${String(i + 2).padStart(2, '0')}` : 'לסיכום ושליחה') : 'בחירה אחת – חובה')}</section>`;
  }
  function vReview() {
    const miss = allMissing();
    return `<section class="screen"><div class="rail">${header(12, 12, 3)}<h1>כמעט<br>סיימנו.</h1><p class="lead">בודקים שהכול שם ושולחים. התשובה נשמרת, נבדקת מול הגיליון, ורק אז מקבלים אישור.</p></div>
      <div class="body"><div class="summary">${[['אני', 'me'], ['מאמנים', 'coaches'], ['בריכות ומחנות', 'pools'], ['חברה והנהלה', 'team']].map(([l, s]) => `<div><span>${l}</span><b>${missingOn(s) ? `חסר ${missingOn(s)} · <button class="link" data-act="goto" data-v="${s}">להשלים</button>` : 'הושלם'}</b></div>`).join('')}
        <div><span>Golden Nemo</span><b>${AWARDS.filter(([k]) => A[k]).length}/12 פרסים</b></div></div>
      ${S.busy ? '<div class="ok-box" style="flex-direction:row;align-items:center;gap:12px"><span class="spin"></span>שומרים ובודקים שהכול נכנס…</div>' : ''}${banner()}</div>
      ${cta(S.busy ? 'שולחים…' : miss ? `חסרות ${miss} תשובות` : (S.token ? 'עדכון ההצבעה' : 'שליחת ההצבעה'), 'submit', S.busy || !!miss)}</section>`;
  }
  function vDone() {
    const r = S.result || {};
    return `<section class="screen"><div class="body" style="padding-top:24px">
      <div class="top"><div class="check">${TICK.replace('width="16" height="16"', 'width="30" height="30"')}</div>${themeBtn()}</div>
      <h1>${esc(r.first || '')}, ההצבעה שלך ${r.updated ? 'עודכנה' : 'נשמרה'}.</h1>
      <p class="lead">הגשה #${esc(r.submissionNo)} נשמרה ונבדקה בגיליון. ${DEMO ? '' : 'שלחנו למייל שלך אישור וקישור אישי לעריכה.'}</p>
      <div class="summary"><div><span>אני</span><b>הושלם</b></div><div><span>הקבוצה</span><b>הושלם</b></div><div><span>התחרות</span><b>12/12 פרסים</b></div></div>
      <span class="kicker">התוצאות נחשפות ב-GOLDEN NEMO</span><b style="font-size:22px">26.12.2026 · 20:00 · ${esc(CFG.EVENT_LOCATION || 'תל אביב')}</b>
      <div class="row2"><button class="ghost" data-act="ics">הוספה ליומן</button><button class="ghost" data-act="go-merch">המארז · 125 ₪</button></div>
    </div><div class="action"></div></section>`;
  }
  function vMerch() {
    const M = S.merch;
    const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
    return `<section class="screen"><div class="rail"><div class="top"><button class="icon-btn" data-act="go-done" aria-label="חזרה"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><span class="kicker">מבצע GOLDEN · עד 26.12</span>${themeBtn()}</div>
      <h1>המארז<br>של נמוס.</h1><p class="lead">בגד ים + כובע שחייה ממותגים · <b style="color:var(--acc)">125 ₪</b></p></div>
      <div class="body"><span class="label">גזרה</span><div class="row2">${['בריף', 'ג׳אמר'].map((c) => `<button class="chip" data-act="cut" data-v="${c}" aria-pressed="${M.cut === c}">${c}</button>`).join('')}</div>
      <span class="label">מידה</span><div class="chips" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr))">${sizes.map((s) => `<button class="chip" data-act="size" data-v="${s}" aria-pressed="${M.size === s}">${s}</button>`).join('')}</div>
      ${M.st === 'checking' ? '<div class="ok-box" style="flex-direction:row;align-items:center;gap:12px"><span class="spin"></span>בודקים במלאי…</div>' : ''}
      ${M.st === 'out' ? '<div class="banner"><b>המידה הזאת נגמרה.</b> אפשר לבחור מידה אחרת.</div>' : ''}
      ${M.order ? `<div class="ok-box"><b style="color:var(--acc)">שמרנו לך ${esc(M.cut)} ${esc(M.size)} ל-48 שעות</b><small>הזמנה ${esc(M.order.orderNo)} · לציין את מספר ההזמנה בהערה בתשלום.</small></div>` : ''}${banner()}</div>
      ${M.order ? `<div class="action">${M.order.paybox ? `<a class="cta" href="${esc(M.order.paybox)}" target="_blank" rel="noopener"><span>לתשלום 125 ₪ ב-PayBox</span>${ARROW}</a>` : '<div class="banner">קישור התשלום יישלח בוואטסאפ.</div>'}</div>` : cta('בדיקת מלאי ושמירה', 'order', !(M.cut && M.size) || M.st === 'checking')}</section>`;
  }

  /* ---------------- render ---------------- */
  const root = document.getElementById('app');
  function render() {
    document.documentElement.dataset.theme = S.theme;
    const st = S.step;
    root.innerHTML = st === 'welcome' ? vWelcome() : st === 'identify' ? vIdentify() : SCREENS[st] ? vRatings(st)
      : st === 'awards' ? vAwards() : st.startsWith('award:') ? vAward(+st.split(':')[1]) : st === 'review' ? vReview()
      : st === 'done' ? vDone() : st === 'merch' ? vMerch() : vWelcome();
  }

  /* ---------------- events ---------------- */
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.in; if (!k) return;
    if (k === 'q') { S.q = e.target.value; if (S.step === 'identify') S.id = ''; const pos = e.target.selectionStart; render(); const el = root.querySelector('[data-in="q"]'); if (el) { el.focus(); el.setSelectionRange(pos, pos); } return; }
    if (k === 'email') { S.email = e.target.value.trim(); save(); const b = root.querySelector('.cta'); if (b) { const m = missingOn('identify'); b.disabled = !!m; b.querySelector('span').textContent = m ? (voter() ? 'נשאר מייל' : 'נשאר לבחור שם') : 'יאללה, מתחילים'; } return; }
    if (k === 'code') { S.code = e.target.value.trim(); save(); return; }
    if (k === 'website') { S.website = e.target.value; return; }
    A[k] = e.target.value; save();
  });
  root.addEventListener('change', (e) => { if (e.target.dataset.in === 'sel' && e.target.value) { S.id = e.target.value; S.q = ''; save(); render(); } });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const { act, k, v } = b.dataset;
    switch (act) {
      case 'theme': S.theme = S.theme === 'night' ? 'calm' : 'night'; save(); render(); break;
      case 'mode': S.mode = v; save(); render(); break;
      case 'back': back(); break;
      case 'next': next(); break;
      case 'goto': go(v); break;
      case 'start': await start(); break;
      case 'pickme': S.id = b.dataset.id; S.q = ''; save(); render(); break;
      case 'rate': A[k] = (+v === NA9 && +A[k] === NA9) ? '' : +v; save(); render(); break;
      case 'camp': if (k === 'camp_none') { A.camp_none = !A.camp_none; if (A.camp_none) { A.camp_gvulot = false; A.camp_nirdavid = false; } } else { A[k] = !A[k]; if (A[k]) A.camp_none = false; } save(); render(); break;
      case 'social': { const set = new Set((A.social || '').split(', ').filter(Boolean)); set.has(v) ? set.delete(v) : set.add(v); A.social = [...set].join(', '); save(); render(); break; }
      case 'vol': A.volunteer = v; save(); render(); break;
      case 'nominate': A[k] = v; save(); render(); break;
      case 'submit': await submit(); break;
      case 'ics': addToCalendar(); break;
      case 'go-merch': S.step = 'merch'; render(); break;
      case 'go-done': S.step = 'done'; render(); break;
      case 'cut': S.merch.cut = v; S.merch.st = ''; render(); break;
      case 'size': S.merch.size = v; S.merch.st = ''; render(); break;
      case 'order': await order(); break;
    }
  });
  // keep the search box from re-rendering on every award change
  root.addEventListener('focusout', () => {});

  /* ---------------- flows ---------------- */
  async function loadRoster() {
    const r = await api('GET', { action: 'roster' });
    if (!r.ok) { S.banner = r.code === 'BAD_CODE' ? '<b>קוד הגישה לא נכון.</b> אפשר להעתיק אותו שוב מהוואטסאפ.' : '<b>אין חיבור כרגע.</b> כדאי לנסות שוב בעוד רגע.'; return false; }
    S.voters = r.voters; S.nominees = r.nominees; return true;
  }
  async function start() {
    if (!S.voters.length && !(await loadRoster())) { render(); return; }
    go(S.id && S.email ? 'me' : 'identify');
  }
  async function submit() {
    S.busy = true; S.banner = ''; render();
    const r = await api('POST', { action: 'submit', id: S.id, email: S.email, answers: A, theme: S.theme, t: S.token || undefined, website: S.website || '' });
    S.busy = false;
    if (r.ok && r.verified) { S.result = r; S.step = 'done'; save(); render(); return; }
    const M = {
      EMAIL_MISMATCH: '<b>המייל לא תואם למה שרשום אצלנו.</b> אפשר לנסות מייל אחר שלך, או לכתוב לנו בוואטסאפ.',
      ALREADY_VOTED: '<b>כבר יש הצבעה בשם הזה.</b> שלחנו עכשיו למייל קישור אישי לעריכה – משם אפשר לעדכן.',
      EDIT_CLOSED: '<b>העריכה נסגרה.</b> ההצבעה הקודמת שלך נשארת בתוקף.',
      VERIFY_FAILED: '<b>משהו לא נשמר כמו שצריך.</b> התשובות שלך שמורות במכשיר – לנסות שוב.',
      NETWORK: '<b>אין קליטה כרגע.</b> התשובות שמורות במכשיר. לנסות שוב כשיש רשת.',
      BAD_CODE: '<b>קוד הגישה לא נכון.</b> לפתוח שוב את הקישור מהוואטסאפ.',
    };
    S.banner = M[r.code] || '<b>משהו השתבש.</b> התשובות שמורות במכשיר – לנסות שוב בעוד רגע.';
    if (r.code === 'EMAIL_MISMATCH') { S.step = 'identify'; save(); }
    render();
  }
  async function order() {
    S.merch.st = 'checking'; render();
    const st = await api('GET', { action: 'stock', cut: S.merch.cut, size: S.merch.size });
    if (!st.ok || st.available < 1) { S.merch.st = st.ok ? 'out' : ''; if (!st.ok) S.banner = '<b>אין חיבור.</b> לנסות שוב.'; render(); return; }
    const r = await api('POST', { action: 'order', id: S.id, email: S.email, cut: S.merch.cut, size: S.merch.size });
    S.merch.st = ''; if (r.ok) S.merch.order = r; else if (r.code === 'OUT_OF_STOCK') S.merch.st = 'out'; else S.banner = '<b>ההזמנה לא נשמרה.</b> לנסות שוב.';
    render();
  }
  function addToCalendar() {
    const dt = (CFG.EVENT_START_UTC || '20261226T180000Z'), end = (CFG.EVENT_END_UTC || '20261226T210000Z');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nemos TLV//Golden Nemo 2026//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:golden-nemo-2026-${S.id || 'guest'}@nemos-tlv`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${dt}`, `DTEND:${end}`, 'SUMMARY:Golden Nemo 2026 · ערב הסיכום של נמוס', `LOCATION:${CFG.EVENT_LOCATION || 'תל אביב'}`,
      'DESCRIPTION:חשיפת זוכי Golden Nemo וסיכום השנה של הקבוצה.', 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:מחר Golden Nemo!', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const isiOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isiOS) { location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); return; } // opens the native "Add to Calendar" sheet
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'golden-nemo-2026.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function boot() {
    render();
    if (S.token && !DEMO) {
      const r = await api('GET', { action: 'load', t: S.token });
      if (r.ok) {
        Object.assign(A, r.answers); S.id = r.id; S.email = r.email; S.theme = r.theme || S.theme;
        ['camp_gvulot', 'camp_nirdavid', 'camp_none'].forEach((k) => { A[k] = A[k] === true || A[k] === 'TRUE' || A[k] === 'true'; });
        await loadRoster();
        S.step = r.editOpen ? 'me' : 'welcome';
        S.banner = r.editOpen ? `<b>היי ${esc(r.first)}, אפשר לעדכן.</b> ההצבעה הקיימת שלך נטענה.` : '<b>העריכה נסגרה.</b> ההצבעה שלך נשמרה כמו שהיא.';
        save(); render(); return;
      }
      S.token = ''; save();
    }
    if (S.step !== 'welcome') { if (!(await loadRoster())) { S.step = 'welcome'; } render(); }
  }
  window.GN = { S, missingOn, ORDER }; // for tests
  boot();
})();

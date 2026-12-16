'use strict';
/* =====================================================================
   Credo Hiring: UI layer
   Icons, small components, app shell, sheet engine, toasts, events.
   Views live in views-*.js and register themselves in VIEWS / SHEETS / ACT.
   ===================================================================== */

const ICON = {
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4M19 17v4M3 5h4M17 19h4"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5Z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  columns: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18M15 3v18"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  pen: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  swap: '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  circleCheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  reply: '<path d="m15 10 5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
  sitemap: '<rect width="6" height="6" x="9" y="2" rx="1"/><rect width="6" height="6" x="2" y="16" rx="1"/><rect width="6" height="6" x="16" y="16" rx="1"/><path d="M12 8v4M5 16v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/>',
  grip: '<circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
const LOGO = `<svg class="logo" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8" fill="#0B1220"/><path d="M19.2 9.6A7 7 0 1 0 19.2 18.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="19.6" cy="14" r="2" fill="#7C9BFF"/></svg>`;

/* ---------- small components ---------- */
const badge = (k, t, i) => `<span class="badge ${k}">${i ? ic(i) : ''}${esc(t)}</span>`;
const PALS = [['#E0E7FF', '#1D38AD'], ['#E8F5EE', '#0B6B43'], ['#FFF4DE', '#8A4B00'], ['#FDECEA', '#B42318'], ['#F2F0FF', '#4B31C8'], ['#E3F3F7', '#0B5C73']];
function avatar(name, size = 36) {
  const h = [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), [bg, fg] = PALS[h % PALS.length];
  const ini = String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return `<span class="av" style="--s:${size}px;background:${bg};color:${fg}" aria-hidden="true">${esc(ini || '?')}</span>`;
}
const RC = 2 * Math.PI * 22;
function ring(score, size = 48, animate = false) {
  const s = Math.max(0, Math.min(100, Number(score) || 0)), off = (RC * (1 - s / 100)).toFixed(1);
  return `<svg class="ring ${tone(s)}" width="${size}" height="${size}" viewBox="0 0 52 52" role="img" aria-label="Score ${s} out of 100"><circle class="bg" cx="26" cy="26" r="22"/><circle class="fg" cx="26" cy="26" r="22" stroke-dasharray="${RC.toFixed(1)}" stroke-dashoffset="${animate ? RC.toFixed(1) : off}" data-off="${off}"/><text x="26" y="31.5">${s}</text></svg>`;
}
function liftRings() { requestAnimationFrame(() => requestAnimationFrame(() => $$('.ring .fg').forEach(e => e.setAttribute('stroke-dashoffset', e.dataset.off)))); }
const barRow = (l, w, v) => `<div class="bar ${v === 0 ? 'zero' : v < 60 ? 'low' : ''}"><div class="bar-t"><span>${l}</span><span>${v}<em> · ${w}</em></span></div><i role="presentation"><b style="width:${v}%"></b></i></div>`;
const bars = d => `<div class="bars">${WEIGHTS.map(([k, l, w]) => barRow(l, w, d[k])).join('')}</div>`;
const aiBlock = (inner, label = 'AI suggestion') => `<div class="aiblock"><div class="ai-l">${ic('sparkles')}<span>${label}${U.ai === 'sample' ? ' · sample mode' : ''}</span></div>${inner}</div>`;
const pageHead = (title, sub, act = '') => `<div class="ph"><div class="ph-t"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${act ? `<div class="ph-a">${act}</div>` : ''}</div>`;
const backLink = (act, label, data = '') => `<button class="back" data-act="${act}" ${data}>${ic('chevL')}${esc(label)}</button>`;
const seg = (opts, cur, act, label, extra = '') => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([k, l, n]) => `<button type="button" data-act="${act}" data-v="${esc(k)}" ${extra} aria-pressed="${cur === k}">${esc(l)}${n != null ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
const spin = (c = '') => `<span class="spin ${c}" aria-hidden="true"></span>`;
const stepper = (steps, idx) => `<ol class="steps" aria-label="Progress">${steps.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"><span class="si">${i < idx ? ic('check') : i === idx ? spin('sm') : ''}</span><span>${esc(s)}</span></li>`).join('')}</ol>`;
const emptyState = (icon, title, sub, cta = '') => `<div class="empty"><span class="empty-i">${ic(icon)}</span><h3>${esc(title)}</h3><p>${esc(sub)}</p>${cta}</div>`;
const skel = (n = 3) => `<div class="skel-wrap" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<div class="skel" style="width:${[92, 78, 64, 86][i % 4]}%"></div>`).join('')}</div>`;
const trackHtml = a => { const i = STAGES.indexOf(a.stage); return `<div class="track" role="img" aria-label="Stage: ${a.stage}">${STAGES.map((s, n) => `<span class="${n < i ? 'done' : n === i ? 'cur' : ''}">${s}</span>`).join('')}</div>`; };

function credBadge(c, label) {
  if (!c) return badge('bad', 'Missing: ' + label, 'alert');
  const s = credState(c);
  if (s === 'verified') return badge('ok', c.name + ' verified', 'check');
  if (s === 'expiring') return badge('warn', c.name + ', ' + plural(daysLeft(c.exp), 'day') + ' left', 'clock');
  if (s === 'expired') return badge('bad', c.name + ' expired', 'alert');
  return badge('neutral', c.name + ', declared', 'info');
}
const reqCreds = (r, creds) => (r.creds || []).map(n => credBadge(creds.find(x => x.name === n), n)).join('');
function gateBadge(k, showClear) {
  if (k.missing.length) return badge('bad', 'Missing ' + k.missing[0] + (k.missing.length > 1 ? ' +' + (k.missing.length - 1) : ''), 'alert');
  if (k.expired.length) return badge('bad', k.expired[0] + ' expired', 'alert');
  if (k.expiring.length) return badge('warn', k.expiring[0].n + ' ends in ' + plural(k.expiring[0].d, 'day'), 'clock');
  if (k.unverified.length) return badge('neutral', 'Not yet verified', 'info');
  return showClear ? badge('ok', 'Credentials clear', 'check') : '';
}
const MGR = { interview: ['Wants to interview', 'ok', 'check'], hold: ['On hold', 'warn', 'clock'], pass: ['Pass, recruiter to confirm', 'bad', 'x'] };
const mgrBadge = a => a.mgr ? badge(MGR[a.mgr.d][1], MGR[a.mgr.d][0], MGR[a.mgr.d][2]) : '';
const yrs = n => n + (Number(n) === 1 ? ' yr' : ' yrs');
const srcPill = a => { const s = srcOf(a); return `<span class="src src-${s.k}" title="${esc(SRC_KIND[s.k])}">${ic(s.i)}${esc(s.label)}</span>`; };
const resumeBtn = (a, cls = 'link') => `<button type="button" class="${cls}" data-act="resume" data-id="${a.id}">${ic('download')}<span>Resume (PDF)</span></button>`;
const tip = (label, body) => `<span class="tipw"><button type="button" class="tip-b" data-act="tip" aria-expanded="false" aria-label="${esc(label)}">${ic('help')}</button><div class="tip-p" role="tooltip" hidden>${body}</div></span>`;
const payLine = (a, r) => { const p = a.p || a.prefs || {}, x = p.ectc, f = payFit(x, r.band); if (x === '' || x == null) return ''; return `${lpa(x)} expected${f ? (f.k === 'above' ? ', ' + f.by + ' LPA above band' : ', within band') : ''}`; };
function orgChart(x) {
  const g = orgFor(x), n = (p, c = '') => `<div class="on ${c}"><b>${esc(p.n)}</b><small>${esc(p.r)}</small></div>`;
  const leaf = `${g.team.map(p => `<li>${n(p)}</li>`).join('')}<li class="open"><div class="on open"><b>${plural(g.open.heads, 'new role')}</b><small>${esc(g.open.t)}</small></div></li>`;
  const chain = g.chain.reduceRight((inner, p) => `<li class="${p.hm ? 'hm' : ''}">${n(p)}${p.hm ? '<span class="org-tag">Hiring manager</span>' : ''}<ul>${inner}</ul></li>`, leaf);
  return `<div class="org" role="group" aria-label="Where this role sits in the organisation"><ul>${chain}</ul><p class="hint">Part of ${esc(g.unit)}, a team of about ${g.size} people. Shown for context only.</p></div>`;
}

/* ---------- registry filled by views-*.js ---------- */
const VIEWS = {}, SHEETS = {}, ACT = {};
const NAV = {
  hm: [['roles', 'My roles', 'briefcase'], ['new', 'New request', 'plus']],
  ta: [['today', 'Today', 'zap'], ['reqs', 'Requisitions', 'file'], ['pipe', 'Pipeline', 'columns'], ['company', 'Company', 'building']],
  cand: [['jobs', 'Jobs', 'search'], ['apps', 'Applications', 'inbox'], ['profile', 'Profile', 'user']]
};
const WHO = [['hm', 'Hiring manager'], ['ta', 'Recruiter'], ['cand', 'Candidate']];
function who(p = S.persona) {
  if (p === 'hm') return { ...PEOPLE.hm, label: 'Hiring manager' };
  if (p === 'ta') return { ...PEOPLE.ta, label: 'Recruiter' };
  return { name: S.profile && S.profile.name ? S.profile.name : 'Guest candidate', role: S.profile ? 'Candidate' : 'Not signed in', label: 'Candidate' };
}
function navBadge(p, k) {
  if (p === 'ta' && k === 'today') return computeActions().length || '';
  if (p === 'hm' && k === 'roles') return hmWaiting().length + S.intakes.filter(i => i.by === PEOPLE.hm.name && i.status === 'returned').length || '';
  return '';
}
const isFocus = () => {
  if (S.persona === 'hm') return (S.nav.hm === 'new' && !S.req.sent) || !!S.hmCand;
  if (S.persona !== 'cand') return false;
  if (U.imp) return true;
  if (!S.profile) return !(S.cand.browse && S.nav.cand === 'jobs');
  return !!S.candJob || (S.cand.step === 'review' && S.nav.cand === 'profile');
};

/* ---------- shell ---------- */
function aiChip() { const m = { idle: ['idle', 'AI ready'], live: ['live', 'AI live'], sample: ['sample', 'AI sample mode'] }[U.ai]; return `<span class="ai-chip ${m[0]}" title="${m[0] === 'sample' ? 'Results come from built-in rules because the AI service is not connected.' : m[0] === 'live' ? 'Results are coming from the AI model.' : 'The AI model is called the first time you use an AI step.'}"><i></i>${m[1]}</span>`; }
function renderAIStatus() { $$('.ai-slot').forEach(e => { e.innerHTML = aiChip(); }); }
function menuHtml() {
  return `<div class="menu-h">Demo: view as</div>${WHO.map(([k, l]) => { const w = who(k); return `<button class="menu-row" data-act="persona" data-v="${k}" aria-current="${S.persona === k}">${avatar(w.name, 32)}<span class="grow"><b>${esc(w.name)}</b><small>${l}</small></span>${S.persona === k ? ic('check') : ''}</button>`; }).join('')}<div class="menu-sep"></div><button class="menu-row plain" data-act="about">${ic('info')}<span class="grow"><b>About this prototype</b></span></button><button class="menu-row plain" data-act="resetDemo">${ic('refresh')}<span class="grow"><b>Reset demo data</b></span></button><div class="menu-sep"></div><div class="menu-ai ai-slot">${aiChip()}</div>`;
}
function renderSide() {
  const p = S.persona, cur = S.nav[p], w = who();
  $('#side').innerHTML = `<div class="brand">${LOGO}<span class="brand-n">Credo</span><span class="brand-s">Hiring</span></div>
  <nav class="side-nav" aria-label="Primary">${NAV[p].map(([k, l, i]) => { const b = navBadge(p, k); return `<button class="nav-btn" data-act="nav" data-v="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span>${b ? `<span class="nav-n">${b}</span>` : ''}</button>`; }).join('')}</nav>
  <div class="side-foot">${U.menu ? `<div class="menu" role="menu" aria-label="Demo view">${menuHtml()}</div>` : ''}<button class="user-card" data-act="menu" aria-haspopup="true" aria-expanded="${U.menu}">${avatar(w.name, 36)}<span class="grow"><b>${esc(w.name)}</b><small>${w.label} · demo</small></span>${ic('swap')}</button></div>`;
}
function renderTop() {
  const w = who();
  $('#top').innerHTML = `<div class="top-in"><div class="brand">${LOGO}<span class="brand-n">Credo</span><span class="brand-s">Hiring</span></div><span class="ai-slot top-ai">${aiChip()}</span><button class="av-btn" data-act="menu" aria-label="Switch demo view. Viewing as ${esc(w.name)}">${avatar(w.name, 34)}</button></div>`;
}
function renderTab() {
  const p = S.persona, cur = S.nav[p];
  $('#tabbar').innerHTML = NAV[p].map(([k, l, i]) => { const b = navBadge(p, k); return `<button data-act="nav" data-v="${k}" ${cur === k ? 'aria-current="page"' : ''}><span class="tb-i">${ic(i)}${b ? `<span class="tb-n">${b}</span>` : ''}</span><span>${l}</span></button>`; }).join('');
}

/* ---------- sheets (bottom sheet on phones, dialog or drawer on desktop) ---------- */
function renderLayer() {
  const L = $('#layer'), sh = U.sheet, appEl = $('.app');
  if (!sh) { L.innerHTML = ''; L.dataset.key = ''; appEl.inert = false; document.body.classList.remove('lock'); return; }
  const v = (SHEETS[sh.kind] || (() => null))(sh);
  if (!v) { U.sheet = null; L.innerHTML = ''; appEl.inert = false; return; }
  const key = sh.kind + ':' + (sh.id || ''), isNew = L.dataset.key !== key;
  L.dataset.key = key;
  L.innerHTML = `<div class="scrim ${isNew ? 'enter' : ''}" data-act="closeSheet"></div><section class="sheet ${v.size || 'dialog'} ${v.ai ? 'ai-edge' : ''} ${isNew ? 'enter' : ''}" role="dialog" aria-modal="true" aria-labelledby="sh-t" tabindex="-1"><header class="sh-h"><div class="grow">${v.tag ? `<div class="sh-tag">${v.tag}</div>` : ''}<h2 id="sh-t">${v.title}</h2>${v.sub ? `<p>${v.sub}</p>` : ''}</div><button class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></header><div class="sh-b">${v.body}</div>${v.foot ? `<footer class="sh-f">${v.foot}</footer>` : ''}</section>`;
  appEl.inert = true; document.body.classList.add('lock');
  if (isNew) requestAnimationFrame(() => { const f = L.querySelector('[data-autofocus]') || L.querySelector('.sheet'); f && f.focus({ preventScroll: true }); });
}
function openSheet(s) { U.lastFocus = document.activeElement; U.sheet = s; render(); }
const focusSel = el => { if (!el || !el.dataset || !el.dataset.act) return ''; let s = '[data-act="' + el.dataset.act + '"]'; ['k', 'id', 'v'].forEach(k => { if (el.dataset[k] != null) s += '[data-' + k + '="' + CSS.escape(el.dataset[k]) + '"]'; }); return s; };
function closeSheet() {
  const f = U.lastFocus, sel = focusSel(f); U.sheet = null; U.menu = false; render();
  const t = f && f.isConnected ? f : (sel ? document.querySelector(sel) : null);
  (t || $('#main')).focus({ preventScroll: true });
}

/* ---------- toasts and live region ---------- */
function toast(msg, o = {}) {
  const c = $('#toasts'), el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = `<span>${esc(msg)}</span>${o.undo ? `<button class="toast-btn" data-act="undo">${ic('undo')}Undo</button>` : ''}`;
  c.appendChild(el); while (c.children.length > 3) c.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, o.undo ? 8000 : 3800);
}
function say(msg) { const e = $('#sr'); e.textContent = ''; setTimeout(() => { e.textContent = msg; }, 60); }

/* ---------- render ---------- */
function render() {
  const ae = document.activeElement, fk = ae && ((ae.dataset && ae.dataset.fk) || ae.id), isIn = ae && /INPUT|TEXTAREA/.test(ae.tagName), ss = isIn ? ae.selectionStart : 0, se = isIn ? ae.selectionEnd : 0;
  const sk = {}; $$('[data-sk]').forEach(e => { sk[e.dataset.sk] = e.scrollLeft; });
  const sb = $('.sh-b'), sbTop = sb ? sb.scrollTop : 0, inSheet = ae && ae.closest && ae.closest('#layer');
  renderSide(); renderTop(); renderTab();
  const fn = VIEWS[S.persona + ':' + S.nav[S.persona]];
  document.body.classList.toggle('focus-mode', isFocus());
  $('#main').innerHTML = fn ? fn() : '';
  renderLayer();
  const nb = $('.sh-b'); if (nb && sb) nb.scrollTop = sbTop;
  $$('[data-sk]').forEach(e => { if (sk[e.dataset.sk] != null) e.scrollLeft = sk[e.dataset.sk]; });
  if (fk) { const n = (inSheet ? $('#layer') : document).querySelector(`[data-fk="${CSS.escape(fk)}"], #${CSS.escape(fk)}`); if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); if (isIn) try { n.setSelectionRange(ss, se); } catch (e) { /* ignore */ } } }
  liftRings(); save();
}
function nav(k) { S.nav[S.persona] = k; S.hmRole = null; S.hmCand = null; if (S.persona === 'cand') S.candJob = null; U.menu = false; U.sheet = null; render(); window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
function setPersona(p) { S.persona = p; S.hmRole = null; S.hmCand = null; S.candJob = null; U.menu = false; U.sheet = null; render(); window.scrollTo(0, 0); }

/* undo: whole-state snapshots, kept in memory only */
function commit(label, mutate, o = {}) {
  U.undo.push({ label, key: o.key || '', snap: JSON.stringify(S) }); if (U.undo.length > 6) U.undo.shift();
  mutate();
  if (o.key) S.cleared.unshift({ key: o.key, label: o.doneLabel || label, mins: o.mins || 0, at: new Date().toISOString() });
  if (!o.keep) U.sheet = null;
  render(); toast(label, { undo: true }); say(label);
}
function undo() { const u = U.undo.pop(); if (!u) return; S = JSON.parse(u.snap); U.sheet = null; render(); toast('Undone: ' + u.label.charAt(0).toLowerCase() + u.label.slice(1)); }

/* ---------- speech input (progressive enhancement) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function toggleMic(targetId, onText) {
  if (!SR) return;
  const btn = $$('[data-act="mic"]').find(b => b.dataset.t === targetId);
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = false; rec.continuous = false;
  rec.onresult = e => { const t = Array.from(e.results).map(r => r[0].transcript).join(' '); const el = document.getElementById(targetId); if (el) { el.value = (el.value ? el.value + ' ' : '') + t; el.dispatchEvent(new Event('input', { bubbles: true })); } if (onText) onText(t); };
  rec.onend = () => { rec = null; $$('[data-act="mic"]').forEach(b => b.classList.remove('on')); };
  rec.onerror = () => { rec = null; $$('[data-act="mic"]').forEach(b => b.classList.remove('on')); };
  if (btn) btn.classList.add('on'); rec.start();
}
const micBtn = t => SR ? `<button type="button" class="icon-btn mic" data-act="mic" data-t="${t}" aria-label="Speak your request">${ic('mic')}</button>` : '';

/* ---------- global events ---------- */
function setPath(path, val) {
  const root = path.startsWith('U.') ? U : S, ks = (path.startsWith('U.') ? path.slice(2) : path).split('.');
  let o = root; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = val;
}
Object.assign(ACT, {
  nav: d => nav(d.v), persona: d => setPersona(d.v), closeSheet, undo,
  menu: () => { if (matchMedia('(min-width:1024px)').matches) { U.menu = !U.menu; renderSide(); } else openSheet({ kind: 'persona' }); },
  mic: (d) => toggleMic(d.t),
  resume: d => { const a = app(d.id); if (a) { downloadResume(a); toast('Sample resume downloaded. In production this is the candidate\'s own file.'); } },
  tip: (d, el) => { const p = el.parentElement.querySelector('.tip-p'), open = p.hidden; closeTips(); p.hidden = !open; el.setAttribute('aria-expanded', String(open)); }
});
function closeTips() { $$('.tip-p').forEach(x => { x.hidden = true; }); $$('.tip-b').forEach(b => b.setAttribute('aria-expanded', 'false')); }
document.addEventListener('click', e => {
  if (U.menu && !e.target.closest('.menu') && !e.target.closest('[data-act="menu"]')) { U.menu = false; renderSide(); }
  if (!e.target.closest('.tipw')) closeTips();
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const fn = ACT[t.dataset.act]; if (!fn) return;
  if (t.tagName === 'A') e.preventDefault();
  fn(t.dataset, t, e);
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || !t.dataset.bind) return;
  let v = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.num !== undefined) v = v === '' ? '' : Number(v);
  const sp = t.dataset.bind.split('.');
  if (typeof BIND_SPECIAL !== 'undefined' && BIND_SPECIAL[sp[0]]) { BIND_SPECIAL[sp[0]](sp[1], v); save(); return; }
  setPath(t.dataset.bind, v); if (typeof onBound === 'function') onBound(t.dataset.bind, t); save();
});
document.addEventListener('change', e => { const t = e.target.closest('[data-change]'); if (t && ACT[t.dataset.change]) ACT[t.dataset.change](t.dataset, t, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('.tip-p:not([hidden])')) { closeTips(); return; } if (U.sheet) { closeSheet(); } else if (U.menu) { U.menu = false; renderSide(); } return; }
  const t = e.target;
  if (t.dataset && t.dataset.submit && e.key === 'Enter' && (t.tagName !== 'TEXTAREA' || e.metaKey || e.ctrlKey) && !e.isComposing) { e.preventDefault(); ACT[t.dataset.submit]({}, t, e); }
});
/* drag and drop: pipeline board and resume drop zone */
let dragId = null;
document.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('[data-drag]'); if (!t) return; dragId = t.dataset.drag; e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; });
document.addEventListener('dragover', e => { const t = e.target.closest && e.target.closest('[data-drop],[data-dropfile]'); if (!t) return; e.preventDefault(); t.classList.add('over'); });
document.addEventListener('dragleave', e => { const t = e.target.closest && e.target.closest('[data-drop],[data-dropfile]'); if (t && !t.contains(e.relatedTarget)) t.classList.remove('over'); });
document.addEventListener('drop', e => {
  const t = e.target.closest && e.target.closest('[data-drop],[data-dropfile]'); if (!t) return; e.preventDefault(); t.classList.remove('over');
  if (t.dataset.drop) ACT.moveStage({ id: e.dataTransfer.getData('text/plain') || dragId, v: t.dataset.drop });
  else if (e.dataTransfer.files && e.dataTransfer.files[0]) ACT.handleFile(e.dataTransfer.files[0]);
});

'use strict';
/* =====================================================================
   Hiring manager: say it, we fill it
   ===================================================================== */
const R = () => S.req;
const INTENT_STEPS = ['Reading your request', 'Finding role, city and headcount', 'Matching licences', 'Checking what is missing'];
const EX_LABELS = ['3 RMs, mutual funds, Pune', '6 collections executives, Lucknow', 'SME credit underwriter'];
const FIELD_KEYS = ['title', 'func', 'loc', 'heads', 'need', 'minExp', 'band', 'creds', 'success', 'flags', 'ctx'];
const emptyVal = k => { const v = R().f[k]; return Array.isArray(v) ? !v.length : v === '' || v == null || (typeof v === 'string' && !v.trim()); };
const filledCount = () => Object.keys(R().meta.filled).length;
const missingCount = () => ['title', 'loc', 'minExp', 'band', 'success'].filter(emptyVal).length;
const missText = () => {
  const must = ['title', 'loc'].filter(emptyVal).length, opt = missingCount() - must;
  if (must) return must + (must === 1 ? ' required field still needs you.' : ' required fields still need you.');
  return opt ? opt + (opt === 1 ? ' optional detail would help the recruiter.' : ' optional details would help the recruiter.') : 'Nothing is missing.';
};

/* ---------- home ---------- */
function reqProgress(r, i) {
  if (i) return { idx: 1, label: 'Recruiter is drafting' };
  const ap = r ? appsOf(r) : [];
  if (ap.some(x => ['Shortlisted', 'Interview', 'Offer', 'Onboarding'].includes(x.a.stage))) return { idx: 4, label: 'Shortlist ready' };
  if (ap.length) return { idx: 3, label: plural(ap.length, 'applicant') };
  return { idx: 2, label: 'Live' };
}
const reqTrack = idx => `<div class="track" role="img" aria-label="Progress">${['Sent', 'Drafting', 'Live', 'Applicants', 'Shortlist'].map((s, n) => `<span class="${n < idx ? 'done' : n === idx ? 'cur' : ''}">${s}</span>`).join('')}</div>`;
const roleLine = a => { const p = a.p || {}; return p.role ? p.role + (p.org ? ', ' + p.org : '') : ''; };
const shortTitle = t => String(t).split(',')[0];
const credChips = (r, a) => (r.creds || []).map(n => credBadge(a.creds.find(x => x.name === n), n)).join('');
const factLine = (icon, text) => text ? `<span class="fi">${ic(icon)}${esc(text)}</span>` : '';
const candFacts = (r, a) => [factLine('wallet', payLine(a, r)), factLine('clock', noticeText((a.p || {}).notice))].join('');
const hmAsked = () => S.intakes.filter(i => i.by === PEOPLE.hm.name && i.status === 'returned');
const qHint = { band: 'e.g. 7 to 10 LPA', minExp: 'e.g. 3 years', creds: 'e.g. NISM V-A and AMFI ARN, or none', loc: 'e.g. Pune' };
function askCard(i) {
  const open = i.qs.filter(q => !q.a);
  return `<article class="card pad askc" aria-label="Question about ${esc(i.title)}"><div class="row-s al-top"><div class="grow"><div class="rt">${esc(i.title)}</div><div class="rm">${esc(i.loc)} · ${esc(PEOPLE.ta.name)} asked ${timeAgo(i.returnedAt || i.at)}</div></div>${badge('warn', 'Needs your answer', 'message')}</div>
  ${i.returnNote ? `<blockquote class="said"><span>${esc(first(PEOPLE.ta.name))} wrote</span><p>${esc(i.returnNote)}</p></blockquote>` : ''}
  <div class="qa">${open.map(q => `<div class="fld"><label for="qa-${i.id}-${q.id}">${esc(q.text)}</label>${['band', 'minExp', 'loc', 'creds'].includes(q.field) ? `<input id="qa-${i.id}-${q.id}" data-submit="sendAnswers" data-id="${i.id}" placeholder="${qHint[q.field]}" autocomplete="off">` : `<textarea id="qa-${i.id}-${q.id}" rows="2" placeholder="Your answer"></textarea>`}</div>`).join('')}</div>
  <div class="row-a"><button class="btn primary" data-act="sendAnswers" data-id="${i.id}">${ic('send')}Send to ${esc(first(PEOPLE.ta.name))}</button></div></article>`;
}
VIEWS['hm:roles'] = () => {
  if (S.hmCand && app(S.hmCand)) return vHMReview(app(S.hmCand));
  if (S.hmRole) return vHMRole(job(S.hmRole));
  const wait = hmWaiting(), asked = hmAsked(), pend = S.intakes.filter(i => i.by === PEOPLE.hm.name && i.status !== 'published'), mine = myReqs();
  return `<section class="hero-ask"><p class="eyebrow">Hi ${esc(first(PEOPLE.hm.name))}</p><h1>What role do you need to fill?</h1>
  <div class="ask"><label class="sr" for="ask">Describe the role you need</label><input id="ask" data-submit="askGo" placeholder="e.g. 2 underwriters in Mumbai, JAIIB" autocomplete="off">${micBtn('ask')}<button class="btn primary" data-act="askGo">${ic('sparkles')}<span>Fill my request</span></button></div>
  <div class="ex"><span class="ex-l">Try</span>${EXAMPLES.map((x, i) => `<button class="ex-b" data-act="askEx" data-i="${i}">${esc(EX_LABELS[i])}</button>`).join('')}</div>
  <p class="hint">Credo turns your sentence into a request for your recruiter. You review it before anything is sent.</p></section>
  ${asked.length ? `<div class="sec-h"><h2>${esc(first(PEOPLE.ta.name))} needs an answer</h2><span class="prog">${plural(asked.reduce((n, i) => n + i.qs.filter(q => !q.a).length, 0), 'question')}</span></div><div class="stack">${asked.map(askCard).join('')}</div>` : ''}
  ${wait.length ? `<div class="sec-h"><h2>Needs your decision</h2><span class="prog">${wait.length} waiting</span></div><div class="card list">${wait.map(a => { const r = job(a.reqId), d = dims(a, r); return `<button class="row al-start" data-act="openCand" data-id="${a.id}">${avatar(a.name, 40)}<div class="grow"><div class="rt">${esc(a.name)}</div><div class="rm">${esc(shortTitle(roleLine(a) || r.title))} · ${esc(r.title)} · waiting ${plural(daysSince(a.stageAt), 'day')}</div><div class="rb">${credChips(r, a) || gateBadge(d.k, true)}</div></div>${ring(d.comp, 44)}${ic('chevR', 'chev')}</button>`; }).join('')}</div>` : ''}
  <div class="sec-h"><h2>My requests</h2></div>
  <div class="card list">${pend.map(i => { const p = reqProgress(null, i), ret = i.status === 'returned'; return `<div class="row static"><div class="grow"><div class="rt">${esc(i.title)}</div><div class="rm">${esc(i.loc)} · ${plural(Number(i.heads), 'opening')} · sent ${timeAgo(i.at)}</div>${reqTrack(p.idx)}</div>${ret ? badge('warn', 'Waiting on you', 'message') : badge('warn', p.label, 'clock')}</div>`; }).join('')}${mine.map(r => { const p = reqProgress(r), n = appsOf(r).length; return `<button class="row" data-act="openRole" data-id="${r.id}"><div class="grow"><div class="rt">${esc(r.title)}</div><div class="rm">${esc(r.loc)} · ${esc(r.band)} · ${plural(n, 'applicant')}</div>${reqTrack(p.idx)}</div>${badge(p.idx >= 4 ? 'ok' : 'info', p.label)}${ic('chevR', 'chev')}</button>`; }).join('')}${!pend.length && !mine.length ? emptyState('briefcase', 'No requests yet', 'Describe the role above and Credo will do the rest.') : ''}</div>`;
};
function vHMRole(r) {
  const rows = appsOf(r).filter(x => x.a.stage !== 'Applied').sort((x, y) => y.d.comp - x.d.comp), wait = rows.filter(x => x.a.stage === 'Shortlisted' && !x.a.mgr).length;
  return backLink('hmBack', 'My roles') + pageHead(esc(r.title), esc(r.loc) + ' · ' + esc(r.band) + ' · ' + plural(Number(r.heads || 1), 'opening')) +
    `<div class="sec-h"><h2>Shortlist</h2><span class="prog">${rows.length} of ${MAXSL}</span></div>
  <div class="stack">${rows.map(({ a, d }) => `<article class="card cand-card"><button class="cc-main" data-act="openCand" data-id="${a.id}" aria-label="Open profile of ${esc(a.name)}">${avatar(a.name, 44)}<div class="grow"><div class="rt">${esc(a.name)}</div><div class="rm">${esc(roleLine(a) || verdict(d.comp))}</div><div class="rm">${yrs(a.exp)} · ${esc(a.loc)}${a.stage !== 'Shortlisted' ? ' · ' + a.stage : ''}</div><p class="why">${esc((a.reasons || [])[0] || '')}</p><div class="rb">${credChips(r, a) || gateBadge(d.k, true)}${mgrBadge(a)}</div><div class="facts-i">${candFacts(r, a)}</div></div>${ring(d.comp, 52)}</button>
  <div class="decide" role="group" aria-label="Your decision for ${esc(a.name)}">${[['interview', 'Interview'], ['hold', 'Hold'], ['pass', 'Pass']].map(([k, l]) => `<button class="btn ${a.mgr && a.mgr.d === k ? 'primary' : ''}" data-act="decide" data-id="${a.id}" data-v="${k}" aria-pressed="${!!a.mgr && a.mgr.d === k}">${l}</button>`).join('')}</div></article>`).join('') || `<div class="card">${emptyState('users', 'No shortlist yet', 'Your recruiter is screening applicants. You will see up to ' + MAXSL + ' here.')}</div>`}</div>
  ${wait ? `<p class="hint pad">${wait} waiting on you. Open a profile to see credentials, pay and notice before you decide. A pass is a recommendation. Your recruiter confirms before the candidate hears anything.</p>` : ''}
  <div class="sec-h"><h2>What you asked for</h2></div>
  <div class="card pad stack-l"><div><div class="lbl">Must have</div><ul class="ul">${r.must.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  ${(r.creds || []).length ? `<div><div class="lbl">Required credentials</div><div class="chips-row">${r.creds.map(c => badge('neutral', c, 'award')).join('')}</div></div>` : ''}
  ${r.success ? `<div><div class="lbl">Success in 6 months</div><p>${esc(r.success)}</p></div>` : ''}
  ${(r.flags || []).length ? `<div><div class="lbl">Red flags</div><div class="chips-row">${r.flags.map(c => badge('bad', c, 'alert')).join('')}</div></div>` : ''}</div>`;
}

/* ---------- candidate review: decide with credentials and key facts up front ---------- */
const PASS_WHY = ['Not enough experience', 'Credentials gap', 'Pay expectation too high', 'Location or relocation', 'Not the right profile', 'Other'];
function credPanel(r, a, d) {
  const need = r.creds || [], extra = (a.creds || []).filter(c => c.name && !need.includes(c.name));
  const row = (n, c, req) => {
    const st = c ? credState(c) : 'missing';
    const b = { verified: badge('ok', 'Verified', 'check'), expiring: badge('warn', 'Expires in ' + plural(daysLeft(c && c.exp), 'day'), 'clock'), declared: badge('neutral', 'Declared, not verified', 'info'), expired: badge('bad', 'Expired', 'alert'), missing: badge('bad', 'Not provided', 'alert') }[st];
    const sub = c ? [c.no ? 'Reg. ' + c.no : '', c.exp ? 'Valid till ' + new Date(c.exp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : (st === 'verified' ? 'No expiry on file' : '')].filter(Boolean).join(' · ') : 'The candidate has not listed this';
    return `<div class="cred-r"><div class="grow"><div class="rt">${esc(n)}${req ? '<span class="gate">REQUIRED</span>' : ''}</div><small>${esc(sub)}</small></div>${b}</div>`;
  };
  const gate = need.length ? (d.gated ? `<div class="note" role="status">${ic('alert')}<span><b>Score is capped at 60.</b> ${esc(issueText(d.k).filter(x => !/declared/.test(x)).join('. ') || 'A required credential needs attention')}. Credentials are a hard gate and are never skipped.</span></div>` : d.k.issues ? `<div class="note warn" role="status">${ic('clock')}<span><b>Credentials are in order, with one thing to watch.</b> ${esc(issueText(d.k).join('. '))}.</span></div>` : `<div class="note info" role="status">${ic('shield')}<span><b>Every required credential is verified.</b> Nothing holds this candidate back.</span></div>`) : '';
  return `<section class="card pad" aria-labelledby="cr-t"><div class="row-s"><h2 class="fs-t" id="cr-t">Credentials</h2><span class="prog">${need.length ? need.length + ' required' : 'None required for this role'}</span></div>${gate ? `<div class="mb">${gate}</div>` : ''}<div class="creds">${need.map(n => row(n, a.creds.find(x => x.name === n), true)).join('')}${extra.map(c => row(c.name, c, false)).join('')}</div>${!need.length && !extra.length ? '<p class="rm">No licence is required for this role.</p>' : ''}</section>`;
}
function factsPanel(r, a) {
  const p = a.p || {}, pay = payFit(p.ectc, r.band), here = a.loc && a.loc.toLowerCase() === r.loc.toLowerCase();
  const kv = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
  const payV = p.ectc != null && p.ectc !== '' ? `${lpa(p.ectc)} expected${p.ctc ? ' <span class="rm">(now ' + lpa(p.ctc) + ')</span>' : ''} ${pay ? (pay.k === 'above' ? badge('warn', pay.by + ' LPA above band', 'alert') : badge('ok', 'Within ' + r.band, 'check')) : ''}` : '';
  return `<section class="card pad" aria-labelledby="fc-t"><h2 class="fs-t" id="fc-t">At a glance</h2><dl class="kv kv2">
  ${kv('Current role', esc(roleLine(a)))}${kv('Experience', yrs(a.exp) + (r.minExp ? ' <span class="rm">(' + r.minExp + '+ asked)</span>' : ''))}
  ${kv('Location', esc(a.loc) + (here ? ' <span class="rm">(same city)</span>' : ''))}${kv('Preferred cities', esc((p.cities || []).join(', ')))}${kv('Relocation', esc(p.reloc || ''))}
  ${kv('Notice period', esc(noticeText(p.notice)))}${kv('Pay', payV)}${kv('Education', esc(p.edu || ''))}${kv('Languages', esc((p.langs || []).join(', ')))}</dl></section>`;
}
function vHMReview(a) {
  const r = job(a.reqId), d = dims(a, r), q = hmWaiting(), qi = q.findIndex(x => x.id === a.id), decided = !!a.mgr;
  const strong = d.comp >= 75, gaps = [...(a.gaps || []), ...(d.k.issues ? issueText(d.k).filter(x => !(a.gaps || []).some(g => g.includes(x.split(' ')[0]))) : [])].slice(0, 4);
  const back = S.hmRole ? 'Back to ' + shortTitle(job(S.hmRole).title) : 'My roles';
  const pos = qi >= 0 && q.length > 1 ? `<div class="rv-nav"><button class="btn small" data-act="candNav" data-v="-1" ${qi === 0 ? 'disabled' : ''} aria-label="Previous candidate">${ic('chevL')}</button><span>${qi + 1} of ${q.length} waiting</span><button class="btn small" data-act="candNav" data-v="1" ${qi === q.length - 1 ? 'disabled' : ''} aria-label="Next candidate">${ic('chevR')}</button></div>` : '';
  const pass = U.passFor === a.id;
  return `<div class="row-s">${backLink('hmCandBack', back)}${pos}</div>
  <article class="rv" aria-label="Candidate review: ${esc(a.name)}">
  <header class="card pad rv-h">${avatar(a.name, 56)}<div class="grow"><h1>${esc(a.name)}</h1><p class="rm">${esc(roleLine(a))}</p><div class="rb">${badge('neutral', yrs(a.exp) + ' experience', 'briefcase')}${badge('neutral', a.loc, 'pin')}${badge('info', a.stage + (a.stage === 'Shortlisted' ? ' ' + plural(daysSince(a.stageAt), 'day') + ' ago' : ''))}${mgrBadge(a)}</div></div><div class="mt-c">${ring(d.comp, 64, true)}<small>${verdict(d.comp)}</small></div></header>
  <div class="rv-grid"><div class="rv-main">
  ${credPanel(r, a, d)}
  <section class="aiblock" aria-labelledby="why-t"><div class="ai-l">${ic('sparkles')}<span id="why-t">${strong ? 'Why Credo suggests an interview' : 'What to weigh before you decide'}${U.ai === 'sample' ? ' · sample mode' : ''}</span></div>
  <ul class="notes">${(a.reasons || []).map(x => `<li class="ok">${ic('check')}<span>${esc(x)}</span></li>`).join('')}${gaps.map(x => `<li class="warn">${ic('alert')}<span><b>Check in the interview:</b> ${esc(x)}</span></li>`).join('')}</ul></section>
  ${factsPanel(r, a)}</div>
  <aside class="rv-side"><section class="card pad" aria-labelledby="sc-t"><h2 class="fs-t" id="sc-t">How the score adds up</h2>${bars(d)}<p class="hint">Role fit is the AI reading of the background. Credentials, experience and location are rule-based.</p></section>
  <section class="card pad"><h2 class="fs-t">Resume</h2><div class="row-s"><div class="grow"><div class="rt">${esc(resumeFile(a))}</div><small>PDF · ${resumeKb(a)} KB · sample file</small></div>${resumeBtn(a, 'btn small')}</div></section>
  <section class="card pad"><h2 class="fs-t">What you asked for</h2><ul class="ul tight">${r.must.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${r.success ? `<p class="hint">Success in 6 months: ${esc(r.success)}</p>` : ''}</section></aside></div></article>
  <div class="decbar" role="region" aria-label="Your decision">${pass ? `<div class="pass-p"><div class="lbl">Why pass? <span class="rm">Your recruiter sees this and confirms before anyone is told.</span></div><div class="chips">${PASS_WHY.map(w => `<button type="button" class="chip" data-act="passWhy" data-v="${esc(w)}" data-fk="pw-${esc(w)}" aria-pressed="${(U.passWhy || []).includes(w)}">${esc(w)}</button>`).join('')}</div><label class="sr" for="passnote">Optional note</label><input id="passnote" data-bind="U.passNote" value="${esc(U.passNote || '')}" placeholder="Optional note for the recruiter" autocomplete="off"><div class="row-a"><button class="btn primary" data-act="decide" data-v="pass" data-go="1" data-id="${a.id}">Confirm pass</button><button class="btn ghost" data-act="passCancel">Cancel</button></div></div>` :
    `<div class="rb-t"><b>${decided ? 'You chose: ' + MGR[a.mgr.d][0].toLowerCase() : 'Your decision on ' + esc(first(a.name))}</b><span>${decided ? 'You can change it. Nothing reaches the candidate without your recruiter.' : 'You decide. Credo only suggests.'}</span></div><div class="decide wide" role="group" aria-label="Decision">${[['interview', 'Interview'], ['hold', 'Hold'], ['pass', 'Pass']].map(([k, l]) => `<button class="btn ${a.mgr && a.mgr.d === k ? 'primary' : ''}" data-act="decide" data-id="${a.id}" data-v="${k}" aria-pressed="${!!a.mgr && a.mgr.d === k}">${l}</button>`).join('')}</div>`}</div>`;
}
function applyQA(i, q, text) {
  q.a = text; q.answeredAt = new Date().toISOString();
  if (q.field === 'band') i.band = pBand(text) || text;
  else if (q.field === 'minExp') { const n = pExp(text); if (n != null) i.minExp = n; else if (/^\s*\d+\s*$/.test(text)) i.minExp = +text; }
  else if (q.field === 'creds') { const c = CREDS.filter(n => ALIAS[n].test(text)); if (c.length) i.creds = [...new Set([...(i.creds || []), ...c])]; }
  else if (q.field === 'loc') i.loc = normCity(findCity(text) || text.trim());
  else i.ctx = (i.ctx && i.ctx !== 'Not specified' ? i.ctx + ' ' : '') + text.trim();
}
Object.assign(ACT, {
  hmBack: () => { S.hmRole = null; S.hmCand = null; render(); window.scrollTo(0, 0); },
  hmCandBack: () => { S.hmCand = null; U.passFor = null; render(); window.scrollTo(0, 0); },
  openRole: d => { S.hmRole = d.id; render(); window.scrollTo(0, 0); },
  openCand: d => { S.hmCand = d.id; U.passFor = null; U.passWhy = []; U.passNote = ''; render(); window.scrollTo(0, 0); },
  candNav: d => { const q = hmWaiting(), i = q.findIndex(x => x.id === S.hmCand), n = q[i + Number(d.v)]; if (n) { S.hmCand = n.id; U.passFor = null; render(); window.scrollTo(0, 0); } },
  passWhy: d => { const a = U.passWhy || (U.passWhy = []), i = a.indexOf(d.v); if (i < 0) a.push(d.v); else a.splice(i, 1); render(); },
  passCancel: () => { U.passFor = null; render(); },
  decide: d => {
    const a = app(d.id);
    if (d.v === 'pass' && !d.go) { S.hmCand = a.id; U.passFor = a.id; U.passWhy = []; U.passNote = ''; render(); window.scrollTo(0, 0); return; }
    const note = d.v === 'pass' ? [(U.passWhy || []).join(', '), (U.passNote || '').trim()].filter(Boolean).join('. ') : (a.mgr && a.mgr.note) || '';
    const next = hmWaiting().filter(x => x.id !== a.id)[0], inReview = !!S.hmCand;
    commit(MGR[d.v][0] + ': ' + a.name, () => { a.mgr = { d: d.v, note }; logEv(a, 'Hiring manager decision: ' + MGR[d.v][0].toLowerCase() + (note ? ' (' + note + ')' : ''), 'Hiring manager'); U.passFor = null; if (inReview) S.hmCand = next ? next.id : null; });
    if (inReview) window.scrollTo(0, 0);
  },
  sendAnswers: d => {
    const i = intake(d.id); if (!i) return;
    const open = i.qs.filter(q => !q.a), vals = open.map(q => { const e = document.getElementById('qa-' + i.id + '-' + q.id); return e ? e.value.trim() : ''; });
    const bad = vals.findIndex(v => !v); if (bad >= 0) { toast('Add an answer so ' + first(PEOPLE.ta.name) + ' can move on'); const e = document.getElementById('qa-' + i.id + '-' + open[bad].id); e && e.focus(); return; }
    commit('Answer sent to ' + first(PEOPLE.ta.name), () => {
      open.forEach((q, k) => applyQA(i, q, vals[k]));
      i.status = 'new'; i.replied = true; i.repliedAt = new Date().toISOString();
      const fresh = makeDraftLocal(i, S.company), keep = (i.draft && i.draft.edited) ? i.draft : fresh;
      keep.notes = [{ k: 'ok', t: first(i.by) + ' answered ' + plural(open.length, 'question') + ': ' + open.map((q, k) => q.text.replace(/\?$/, '') + ' → ' + vals[k]).join('; ') + '.' }, ...fresh.notes.filter(n => !(i.draft && i.draft.edited))].slice(0, 4);
      i.draft = keep;
    });
  },
  askGo: () => { const t = ($('#ask') || {}).value; if (!t || !t.trim()) { toast('Type or speak the role you need first'); const e = $('#ask'); e && e.focus(); return; } startRequest(t.trim()); },
  askEx: d => startRequest(EXAMPLES[d.i]),
  fillForm: () => { U.reqManual = true; U.reqTab = 'form'; render(); window.scrollTo(0, 0); const e = $('#rf-title'); e && e.focus({ preventScroll: true }); say('The form is open. Fill in the role details.'); }
});
function startRequest(text) { S.req = blankReq(); R().text = text; S.nav.hm = 'new'; U.reqTab = 'describe'; U.reqManual = false; U.tried = false; U.fresh = {}; render(); window.scrollTo(0, 0); doIntent(text, false); }

/* ---------- new request: intent panel + form share one state ---------- */
VIEWS['hm:new'] = () => {
  if (R().sent) return vHMSent();
  const did = R().meta.did;
  if (!did && !U.reqManual) {
    return backLink('hmBack', 'My roles') + `<div class="compose">
    <section class="compose-main" aria-label="Describe the hire"><div class="compose-h"><span class="ip-i lg">${ic('sparkles')}</span><p class="eyebrow">Hi ${esc(first(PEOPLE.hm.name))}</p><h1>Describe the hire</h1><p class="lead">Say it the way you would to a colleague. Credo fills in the request, flags what is missing and asks only what matters.</p></div>${intentPanel(true)}</section>
    <section class="manual" aria-labelledby="man-t"><div class="card pad manual-c"><span class="ip-i">${ic('pen')}</span><div class="grow"><h2 id="man-t">Prefer to fill it in yourself?</h2><p class="rm">Add the details field by field. Credo still checks licences and flags anything your recruiter would ask.</p></div><button class="btn" data-act="fillForm">Fill the form</button></div></section></div>`;
  }
  return backLink('hmBack', 'My roles') + pageHead('New hiring request', did ? 'Credo filled the form from your words. Review it, answer anything open, then send.' : 'Fill in the details. You can still describe the hire in your own words on the left.') +
    `<div class="req-tabs">${seg([['describe', 'Describe it'], ['form', 'Form', did ? filledCount() : null]], U.reqTab, 'reqTab', 'Request mode')}</div>
  <div class="req-grid" data-tab="${U.reqTab}"><section class="req-ai" aria-label="Describe the hire">${intentPanel()}</section><section class="req-form" aria-label="Request form">${reqForm()}</section></div>`;
};
function intentPanel(big) {
  const m = R().meta, w = R().work, text = R().text, did = m.did;
  const head = big ? '' : `<div class="ip-h"><span class="ip-i">${ic('sparkles')}</span><div><h2>${did ? 'Credo filled your form' : 'Describe the hire'}</h2><p>${did ? 'Check the form, answer anything below, or tell Credo what to change.' : 'Say it the way you would to a colleague. Credo fills the form for you.'}</p></div></div>`;
  if (w && w.on) return `<div class="ip ai-edge">${head}<blockquote class="said"><span>You said</span><p>${esc(text)}</p></blockquote><div id="isteps">${stepper(INTENT_STEPS, w.step)}</div></div>`;
  if (!did) return `<div class="ip ai-edge">${head}<label class="sr" for="intent">Describe the hire</label><textarea id="intent" rows="6" data-bind="req.text" data-submit="runIntent" placeholder="e.g. I need 3 relationship managers for mutual funds in Pune. 2+ years in wealth, must hold NISM V-A and AMFI ARN. Budget 7 to 10 LPA, need them within 30 days.">${esc(text)}</textarea>
  <div class="ta-bar">${micBtn('intent')}<span class="hint">Ctrl or Cmd + Enter</span><button class="btn primary" data-act="runIntent">${ic('sparkles')}${big ? 'Draft my request' : 'Fill the form'}</button></div>
  <div class="ex"><span class="ex-l">Try an example</span>${EXAMPLES.map((x, i) => `<button class="ex-b" data-act="example" data-i="${i}">${esc(EX_LABELS[i])}</button>`).join('')}</div>
  <p class="ip-f">${ic('shield')}Nothing is sent until you review the form and tap Send.</p></div>`;
  return `<div class="ip ai-edge">${head}<blockquote class="said"><span>You said</span><p>${esc(text)}</p><button class="link" data-act="editSaid">Edit and refill</button></blockquote>
  <div class="sumline" role="status">${ic('circleCheck')}<span><b>Filled ${filledCount()} of ${FIELD_KEYS.length} fields.</b> ${missText()}</span></div>
  ${m.q.length ? `<div class="qs"><div class="lbl">Quick questions</div>${m.q.map(qCard).join('')}</div>` : ''}
  ${m.sug.length ? m.sug.map((s, i) => `<div class="sugcard">${ic('sparkles')}<div class="grow"><p>${esc(s.why)} <b>Add ${s.value.map(esc).join(' and ')} as required?</b></p><div class="row-a"><button class="btn small primary" data-act="sugAdd" data-i="${i}">Add as required</button><button class="btn small ghost" data-act="sugDismiss" data-i="${i}">Dismiss</button></div></div></div>`).join('') : ''}
  <div class="refine"><label class="sr" for="refine">Tell Credo what to change</label><input id="refine" data-submit="runRefine" placeholder="Tell Credo what to change, e.g. make it 2 openings" autocomplete="off">${micBtn('refine')}<button class="btn primary icon-only" data-act="runRefine" aria-label="Apply change">${ic('send')}</button></div>
  <div class="ip-f spread"><span>${ic('shield')}Nothing is sent until you tap Send.</span><button class="link" data-act="startOver">Start over</button></div></div>`;
}
function qCard(q) {
  let c = '';
  if (q.key === 'loc') c = `<div class="chips">${['Mumbai', 'Pune', 'Bengaluru', 'Delhi', 'Hyderabad'].map(x => `<button class="chip" data-act="answerQ" data-k="loc" data-v="${x}">${x}</button>`).join('')}</div><div class="qi"><input id="qi-loc" data-submit="answerQi" data-k="loc" placeholder="Another city" aria-label="City"><button class="btn small" data-act="answerQi" data-k="loc">Add</button></div>`;
  else if (q.key === 'minExp') c = `<div class="chips">${[[0, 'Fresher'], [1, '1+ yr'], [2, '2+ yrs'], [3, '3+ yrs'], [5, '5+ yrs']].map(([v, l]) => `<button class="chip" data-act="answerQ" data-k="minExp" data-v="${v}">${l}</button>`).join('')}</div>`;
  else if (q.key === 'nism') c = `<div class="chips">${['NISM Series V-A', 'NISM Series X-A', 'NISM Series X-B'].map(x => `<button class="chip" data-act="answerQ" data-k="nism" data-v="${x}">${x.replace('NISM Series ', '')}</button>`).join('')}</div>`;
  else c = `<div class="qi"><input id="qi-${q.key}" data-submit="answerQi" data-k="${q.key}" placeholder="${q.key === 'band' ? 'e.g. 7 to 10 LPA' : 'Your answer'}" aria-label="${esc(q.text)}"><button class="btn small" data-act="answerQi" data-k="${q.key}">Add</button></div>`;
  return `<div class="qcard"><p>${esc(q.text)}</p>${c}</div>`;
}
function fieldBlock(key, label, control, o = {}) {
  const m = R().meta.filled[key], need = o.req && U.tried && emptyVal(key), fresh = U.fresh[key] !== undefined;
  const mk = m === 'ai' ? `<span class="mk ai">${ic('sparkles')}Filled by Credo</span>` : m === 'assumed' ? `<span class="mk warn">${ic('alert')}Assumed, please check</span>` : '';
  return `<div class="fld ${need ? 'need' : ''} ${fresh ? 'fresh' : ''}" ${fresh ? `style="--d:${U.fresh[key] * 90}ms"` : ''}><div class="fld-h"><label for="rf-${key}">${label}${o.req ? '<span class="req" aria-hidden="true"> *</span>' : ''}</label>${mk}</div>${control}${o.help ? `<div class="hint" id="rf-${key}-h">${o.help}</div>` : ''}${need ? `<div class="err" id="rf-${key}-e" role="alert">${ic('alert')}${o.err || 'Needed to send the request'}</div>` : ''}</div>`;
}
const rin = (k, ph, o = {}) => `<input id="rf-${k}" data-bind="req.f.${k}" value="${esc(R().f[k])}" placeholder="${esc(ph || '')}" autocomplete="off" ${o.num ? 'type="number" inputmode="numeric" min="0" data-num' : ''} ${o.list ? `list="${o.list}"` : ''} ${o.req ? 'aria-required="true"' : ''} ${o.req && U.tried && emptyVal(k) ? `aria-invalid="true" aria-describedby="rf-${k}-e"` : ''}>`;
const rsel = (k, opts) => `<select id="rf-${k}" data-bind="req.f.${k}">${opts.map(o => `<option ${R().f[k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
const rchips = (kind, list) => `<div class="chips" role="group" aria-label="${kind === 'creds' ? 'Required licences' : 'Red flags'}">${list.map(c => `<button type="button" class="chip" data-act="rtoggle" data-k="${kind}" data-v="${esc(c)}" data-fk="chip-${kind}-${esc(c)}" aria-pressed="${R().f[kind].includes(c)}">${esc(c)}</button>`).join('')}</div>`;
function reqForm() {
  const f = R().f;
  return `<div class="card pad"><h2 class="fs-t">Role</h2><div class="grid2">
  ${fieldBlock('title', 'Role title', rin('title', 'e.g. Relationship Manager, Insurance', { req: true }), { req: true, err: 'Add a role title' })}
  ${fieldBlock('func', 'Function', rsel('func', FUNCS))}
  ${fieldBlock('loc', 'Location', rin('loc', 'e.g. Pune', { req: true, list: 'cities' }) + `<datalist id="cities">${CITIES.map(c => `<option value="${c}">`).join('')}</datalist>`, { req: true, err: 'Add a city' })}
  ${fieldBlock('heads', 'Openings', rin('heads', '1', { num: true }))}
  ${fieldBlock('need', 'Urgency', rsel('need', NEEDS))}</div></div>
  <div class="card pad"><h2 class="fs-t">Requirements</h2><div class="grid2">
  ${fieldBlock('minExp', 'Minimum years of experience', rin('minExp', 'e.g. 2', { num: true }))}
  ${fieldBlock('band', 'Salary band', rin('band', 'e.g. 7 to 10 LPA'))}</div>
  ${fieldBlock('creds', 'Licences and certifications they must hold', rchips('creds', CREDS) + (f.niceCreds.length ? `<div class="nice"><span>Preferred</span>${f.niceCreds.map(c => `<button class="tag" data-act="rmNice" data-v="${esc(c)}" aria-label="Remove preferred ${esc(c)}">${esc(c)}${ic('x')}</button>`).join('')}</div>` : ''), { help: 'A missing or expired required licence caps the match score. It is never skipped.' })}</div>
  <div class="card pad"><h2 class="fs-t">Hiring DNA</h2>
  ${fieldBlock('success', 'What does success look like in 6 months?', `<textarea id="rf-success" rows="3" data-bind="req.f.success" placeholder="e.g. 150 active SIP clients, zero compliance escalations">${esc(f.success)}</textarea>`)}
  ${fieldBlock('flags', 'Red flags to watch for', rchips('flags', FLAGS))}
  ${fieldBlock('ctx', 'Anything else about the role?', `<textarea id="rf-ctx" rows="3" data-bind="req.f.ctx" placeholder="Targets, customers, products, team">${esc(f.ctx)}</textarea>`)}</div>
  ${reqBar()}`;
}
function reqBar() {
  const f = R().f, ok = f.title.trim() && f.loc.trim(), miss = [!f.title.trim() && 'role title', !f.loc.trim() && 'location'].filter(Boolean);
  return `<div class="reqbar" id="reqbar"><div class="rb-t">${ok ? `<b>Ready to send</b><span>Nothing leaves until you tap Send.</span>` : `<b>Add ${miss.join(' and ')} to send</b><span>Everything else is optional.</span>`}</div><button class="btn primary lg" data-act="submitReq">${ic('send')}Send to recruiting</button></div>`;
}
function syncReq() { const b = $('#reqbar'); if (b) b.outerHTML = reqBar(); const n = $$('.req-tabs .seg .n')[0]; if (n) n.textContent = filledCount(); }
function onBound(path, el) {
  if (path.startsWith('req.f.')) { const k = path.slice(6); if (R().meta.filled[k]) { delete R().meta.filled[k]; const mk = el.closest('.fld') && el.closest('.fld').querySelector('.mk'); if (mk) mk.remove(); } const fl = el.closest('.fld'); if (fl && fl.classList.contains('need') && String(el.value).trim()) { fl.classList.remove('need'); const er = fl.querySelector('.err'); if (er) er.remove(); } syncReq(); }
  else if (path.startsWith('profile.')) { S.fits = {}; }
  else if (path === 'filter' || path.startsWith('U.jf.')) { render(); }
}
async function doIntent(text, refine) {
  const R_ = R(), w = R_.work = { on: true, step: 0 };
  U.reqTab = 'describe'; render();
  const iv = setInterval(() => { if (R_.work === w && w.step < INTENT_STEPS.length - 1) { w.step++; const e = $('#isteps'); if (e) e.innerHTML = stepper(INTENT_STEPS, w.step); } }, refine ? 220 : 400);
  const cur = refine ? JSON.parse(JSON.stringify(R_.f)) : null;
  const res = await ai(SYS.intent, { text, current: cur, allowed: { func: FUNCS, need: NEEDS, creds: CREDS, flags: FLAGS } }, () => parseIntentLocal(text, cur), { check: checkIntent, min: refine ? 800 : 1800 });
  clearInterval(iv); R_.work = null;
  applyIntent(res.data, refine);
}
function applyIntent(res, refine) {
  const R_ = R(), f = R_.f, m = R_.meta, ORDER = FIELD_KEYS.concat(['niceCreds']);
  U.fresh = {}; let n = 0, idx = 0;
  (res.remove || []).forEach(c => { f.creds = f.creds.filter(x => x !== c); f.niceCreds = f.niceCreds.filter(x => x !== c); });
  Object.keys(res.fields).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).forEach(k => {
    const v = res.fields[k], key = k === 'niceCreds' ? 'creds' : k;
    if (Array.isArray(v)) f[k] = [...new Set([...(f[k] || []), ...v])]; else f[k] = v;
    if (k === 'creds') f.niceCreds = f.niceCreds.filter(x => !f.creds.includes(x));
    if (!(key in U.fresh)) { U.fresh[key] = idx++; n++; }
    m.filled[key] = (res.assumed || []).includes(k) ? 'assumed' : 'ai';
  });
  const have = k => !emptyVal(k) || (k === 'minExp' && f.minExp === 0);
  m.q = (refine ? m.q : []).concat(res.questions || []).filter((q, i, a) => a.findIndex(z => z.key === q.key) === i && !(q.key === 'nism' ? false : have(q.key)));
  m.sug = (res.suggestions || []).filter(s => !s.value.every(c => f.creds.includes(c)));
  m.did = true; U.reqTab = (m.q.length || m.sug.length) ? 'describe' : 'form';
  render(); window.scrollTo(0, 0);
  setTimeout(() => { U.fresh = {}; $$('.fld.fresh').forEach(e => e.classList.remove('fresh')); }, 2600);
  say('Credo ' + (refine ? 'updated ' : 'filled ') + n + ' fields. ' + missText());
  if (refine && !n) toast('Credo did not find anything to change. Try naming the field, like "make it 2 openings".');
}
function applyAnswer(k, v) {
  const f = R().f, m = R().meta; let key = k;
  if (k === 'loc') f.loc = normCity(String(v).trim()); else if (k === 'band') f.band = String(v).trim(); else if (k === 'minExp') f.minExp = Number(v); else if (k === 'success') f.success = String(v).trim();
  else if (k === 'nism') { if (!f.creds.includes(v)) f.creds.push(v); key = 'creds'; }
  m.filled[key] = 'ai'; m.q = m.q.filter(x => x.key !== k); U.fresh = { [key]: 0 }; render();
  setTimeout(() => { U.fresh = {}; $$('.fld.fresh').forEach(e => e.classList.remove('fresh')); }, 2200);
  say('Added to the form.');
}
Object.assign(ACT, {
  reqTab: d => { U.reqTab = d.v; render(); },
  runIntent: () => { const el = $('#intent'), t = (el ? el.value : R().text).trim(); if (!t) { toast('Type or speak the role you need first'); el && el.focus(); return; } R().text = t; doIntent(t, false); },
  example: d => { R().text = EXAMPLES[d.i]; doIntent(EXAMPLES[d.i], false); },
  runRefine: () => { const el = $('#refine'), t = el && el.value.trim(); if (!t) { el && el.focus(); return; } doIntent(t, true); },
  editSaid: () => { R().meta.did = false; render(); const e = $('#intent'); e && e.focus(); },
  startOver: () => { S.req = blankReq(); U.fresh = {}; U.tried = false; U.reqTab = 'describe'; U.reqManual = false; render(); },
  answerQ: d => applyAnswer(d.k, d.v),
  answerQi: d => { const i = $('#qi-' + d.k), v = i && i.value.trim(); if (!v) { i && i.focus(); return; } applyAnswer(d.k, v); },
  sugAdd: d => { const s = R().meta.sug[d.i]; if (!s) return; s.value.forEach(c => { if (!R().f.creds.includes(c)) R().f.creds.push(c); }); R().meta.filled.creds = 'ai'; R().meta.sug.splice(d.i, 1); U.fresh = { creds: 0 }; render(); setTimeout(() => { U.fresh = {}; $$('.fld.fresh').forEach(e => e.classList.remove('fresh')); }, 2200); say('Added required licences.'); },
  sugDismiss: d => { R().meta.sug.splice(d.i, 1); render(); },
  rtoggle: d => { const a = R().f[d.k], i = a.indexOf(d.v); if (i < 0) a.push(d.v); else a.splice(i, 1); if (d.k === 'creds') R().f.niceCreds = R().f.niceCreds.filter(x => !a.includes(x)); delete R().meta.filled[d.k]; render(); },
  rmNice: d => { R().f.niceCreds = R().f.niceCreds.filter(x => x !== d.v); render(); },
  submitReq: () => {
    U.tried = true; const f = R().f;
    if (!f.title.trim() || !f.loc.trim()) { U.reqTab = 'form'; render(); const bad = $('.fld.need input'); if (bad) bad.focus(); say('Add a role title and a location to send the request.'); return; }
    const m = R().meta;
    const i = { id: uid('i'), title: f.title.trim(), func: f.func, loc: f.loc.trim(), heads: Number(f.heads) || 1, minExp: Number(f.minExp) || 0, band: String(f.band).trim() || 'To be set', need: f.need, creds: [...f.creds], niceCreds: [...f.niceCreds], success: f.success.trim(), flags: [...f.flags], ctx: f.ctx.trim() || 'Not specified', raw: R().text.trim(), by: PEOPLE.hm.name, at: new Date().toISOString(), status: 'new', assumed: Object.keys(m.filled).filter(k => m.filled[k] === 'assumed'), draftState: 'loading', draft: null, qs: [] };
    S.intakes.unshift(i); R().sent = i.id; render(); window.scrollTo(0, 0); draftFor(i);
  },
  newAnother: () => { S.req = blankReq(); U.fresh = {}; U.tried = false; U.reqTab = 'describe'; U.reqManual = false; render(); window.scrollTo(0, 0); },
  toRoles: () => { S.req = blankReq(); U.reqManual = false; S.nav.hm = 'roles'; render(); window.scrollTo(0, 0); }
});
function vHMSent() {
  const i = intake(R().sent) || {};
  return `<div class="sent"><span class="sent-i">${ic('check')}</span><h1>Sent to ${esc(PEOPLE.ta.name)}</h1><p class="lead">Your request for <b>${esc(i.title || 'the role')}</b> is with recruiting. You only hear from them if something is unclear.</p>
  <ol class="next-steps"><li class="done"><span>${ic('check')}</span><div><b>Credo drafts the requisition</b><small>${i.draftState === 'ready' ? 'Done. The draft is ready for review.' : 'Working on it now, from your own words.'}</small></div></li><li><span>2</span><div><b>${esc(first(PEOPLE.ta.name))} reviews and publishes</b><small>Usually the same day.</small></div></li><li><span>3</span><div><b>You review a shortlist of up to ${MAXSL}</b><small>Interview, hold or pass, from your phone.</small></div></li></ol>
  <div class="row-a center"><button class="btn primary" data-act="toRoles">Back to my roles</button><button class="btn" data-act="newAnother">Request another hire</button></div></div>`;
}

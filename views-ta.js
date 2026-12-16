'use strict';
/* =====================================================================
   Recruiter: top actions that do the work, requisitions, pipeline, dossier
   ===================================================================== */
const slotOptions = () => [slotLabel(2, '11:00'), slotLabel(3, '15:30'), slotLabel(6, '10:00')];

/* ---------- Today: two lanes of cards, highest priority first ---------- */
const LANES = { req: ['New hiring requests', 'Each arrives with a drafted requisition.'], cand: ['Candidates', 'Screening, licences, interviews, offers.'] };
const minsTip = () => tip('How the minutes are worked out', `<b>About ${'{n}'} min</b> is the sum of planning estimates for everything open today:<ul class="ul tight">${MIN_ROWS.map(([k, v]) => `<li><b>${k}.</b> ${v}</li>`).join('')}</ul><p class="hint">Estimates assume Credo has already prepared the work and you review and approve it. They are planning assumptions for this prototype, not measured times.</p>`);
function actionCard(a, i, n) {
  const [pl, pt] = prio(a.rank);
  return `<article class="acard" id="ac-${esc(a.key)}" aria-labelledby="ach-${esc(a.key)}" aria-roledescription="slide" aria-label="${i + 1} of ${n}"><div class="ac-meta"><span class="badge ${pt}">${pl}</span><span class="ac-tag">${ic(a.icon)}${esc(a.tag)}</span><span class="ac-t">${ic('clock')}about ${a.mins} min</span></div>
  <div class="ac-main"><h3 id="ach-${esc(a.key)}">${esc(a.title)}</h3><p class="ac-why">${esc(a.why)}</p></div>
  <div class="ac-does">${ic('sparkles')}<p><b>Credo will.</b> ${esc(a.does)}</p></div>
  <div class="ac-foot"><button class="btn primary" data-act="runAction" data-k="${esc(a.key)}">${esc(a.cta)}${ic('arrowR')}</button><button class="btn ghost" data-act="snooze" data-k="${esc(a.key)}">Snooze</button></div></article>`;
}
function waitList(wait) {
  const slots = liveApps().filter(a => a.stage === 'Interview' && a.slotOffered && !a.slot);
  const rows = [
    ...wait.map(i => { const q = (i.qs || []).filter(x => !x.a); return `<li>${ic('message')}<div class="grow"><b>${esc(i.title)}</b><span class="rm">${esc(first(i.by))} was asked ${timeAgo(i.returnedAt || i.at)}: ${esc(q.map(x => x.text).join(' · '))}</span></div><span class="badge neutral">Waiting on ${esc(first(i.by))}</span></li>`; }),
    ...slots.map(a => `<li>${ic('calendar')}<div class="grow"><b>${esc(a.name)}</b><span class="rm">Interview slots sent for ${esc(job(a.reqId).title)}</span></div><span class="badge neutral">Waiting on ${esc(first(a.name))}</span></li>`)
  ];
  return rows.length ? `<section class="waitrow" aria-labelledby="wait-h"><h2 id="wait-h">${ic('clock')}Waiting on others<span class="wait-c">${rows.length}</span></h2><ul>${rows.join('')}</ul><p class="hint">Each one returns to a lane above when the other person replies.</p></section>` : '';
}
function lane(kind, acts) {
  const id = 'car-' + kind, n = acts.length, [title, sub] = LANES[kind], mins = acts.reduce((s, a) => s + a.mins, 0);
  const empty = `<div class="card lane-empty">${emptyState('circleCheck', kind === 'req' ? 'No new requests' : 'No candidate actions', kind === 'req' ? 'When a manager sends one, a drafted requisition lands here.' : 'Credo will surface the next one the moment it appears.')}</div>`;
  return `<section class="lane lane-${kind}" aria-labelledby="${id}-h"><div class="lane-h"><span class="lane-i" aria-hidden="true">${ic(kind === 'req' ? 'file' : 'users')}</span><div class="grow"><h2 id="${id}-h">${title}</h2><p class="rm">${sub}</p></div>${n ? `<span class="lane-c" title="${plural(n, 'action')}, about ${mins} min">${n}</span>` : ''}</div>
  ${n ? `<div class="car" id="${id}" data-sk="${id}" role="group" aria-roledescription="carousel" aria-label="${title}, highest priority first" tabindex="0">${acts.map((a, i) => actionCard(a, i, n)).join('')}</div>
  <div class="car-f"><span class="car-n" id="${id}-n" role="status">1 of ${n}${n > 1 ? ' · swipe for more' : ''}</span><div class="dots" aria-hidden="false">${acts.map((a, i) => `<button class="cdot" data-act="carTo" data-id="${id}" data-i="${i}" aria-label="Go to card ${i + 1}" ${i === 0 ? 'aria-current="true"' : ''}></button>`).join('')}</div>${n > 1 ? `<div class="car-b"><button class="icon-btn" data-act="carGo" data-id="${id}" data-v="-1" aria-label="Previous card">${ic('chevL')}</button><button class="icon-btn" data-act="carGo" data-id="${id}" data-v="1" aria-label="Next card">${ic('chevR')}</button></div>` : ''}</div>` : empty}
</section>`;
}
function roleCard(r) {
  const ap = appsOf(r), c = STAGES.map(s => ap.filter(x => x.a.stage === s).length), mx = Math.max(1, ...c), live = daysSince(r.publishedAt);
  const waitM = ap.filter(x => x.a.stage === 'Shortlisted' && !x.a.mgr).length, toSch = ap.filter(x => x.a.stage === 'Interview' && !x.a.slot && !x.a.slotOffered).length, toOff = ap.filter(x => x.a.stage === 'Offer' && !x.a.offer).length;
  const state = !ap.length ? 'Open, no applicants yet' : c[0] ? 'Screening: ' + c[0] + ' of ' + ap.length + ' still to screen' : 'Screening done: ' + (ap.length - c[0]) + ' moved on';
  const chips = [c[0] ? badge(c[0] >= 3 ? 'warn' : 'info', c[0] + ' to screen', 'users') : '', waitM ? badge('warn', waitM + ' waiting on ' + first(r.hm), 'clock') : '', toSch ? badge('info', toSch + ' to schedule', 'calendar') : '', toOff ? badge('info', toOff + ' offer to draft', 'award') : ''].join('');
  const cur = c.findIndex(n => n > 0);
  return `<button class="rolec" data-act="openPipe" data-id="${r.id}" aria-label="${esc(r.title)}, ${esc(r.loc)}. ${STAGES.map((s, n) => c[n] + ' ' + s).join(', ')}. Open pipeline"><div class="rolec-h"><div class="grow"><div class="rt">${esc(r.title)}</div><div class="rm">${esc(r.loc)} · ${esc(first(r.hm))} · ${plural(Number(r.heads || 1), 'opening')} · live ${plural(live, 'day')}</div></div>${ic('chevR', 'chev')}</div>
  <div class="stg" aria-hidden="true">${STAGES.map((s, n) => `<div class="stg-c ${n === cur ? 'cur' : ''}"><span class="stg-v">${c[n]}</span><i class="stg-b f${n}${c[n] ? '' : ' z'}" style="height:${c[n] ? Math.max(8, Math.round(c[n] / mx * 44)) : 3}px"></i><span class="stg-l">${['Applied', 'Shortlist', 'Interview', 'Offer', 'Onboard'][n]}</span></div>`).join('')}</div>
  <div class="rolec-s">${state}${c[1] ? ' · shortlist ' + c[1] + ' of ' + MAXSL : ''}</div>${chips ? `<div class="rb">${chips}</div>` : ''}</button>`;
}
const roleNeed = r => { const ap = appsOf(r); return ap.filter(x => x.a.stage === 'Applied').length * 2 + ap.filter(x => x.a.stage === 'Shortlisted' && !x.a.mgr).length * 3 + ap.filter(x => x.a.stage === 'Interview' && !x.a.slot).length * 3 + ap.filter(x => x.a.stage === 'Offer' && !x.a.offer).length * 3 + ap.length * .01; };
VIEWS['ta:today'] = () => {
  const acts = computeActions(), req = acts.filter(a => a.vert === 'req'), cand = acts.filter(a => a.vert === 'cand'), wait = waitingOnManager();
  const done = S.cleared.filter(c => Date.now() - new Date(c.at) < 12 * 36e5), cleared = done.reduce((s, c) => s + c.mins, 0), total = acts.reduce((s, a) => s + a.mins, 0);
  const h = new Date().getHours(), part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening', topUndo = U.undo.length ? U.undo[U.undo.length - 1].key : '';
  const sorted = [...S.reqs].sort((x, y) => roleNeed(y) - roleNeed(x)), shown = U.rolesAll ? sorted : sorted.slice(0, 6);
  return `<div class="ph"><div class="ph-t"><p class="eyebrow">Good ${part}, ${esc(first(PEOPLE.ta.name))}</p><h1>${acts.length ? plural(acts.length, 'thing') + ' need' + (acts.length === 1 ? 's' : '') + ' you' : 'You are all caught up'}</h1><p>${acts.length ? 'Credo has prepared each one, highest priority first. Swipe or scroll through each lane, review and approve.' : 'New applicants and manager requests will show up here.'}</p></div>
  ${acts.length ? `<div class="ph-a tsum" role="status"><span class="tsum-n">${total}</span><span class="tsum-t">min of work${minsTip().replace('{n}', total)}<small>${done.length ? done.length + ' cleared today · about ' + cleared + ' min saved' : 'Credo has done the prep'}</small></span></div>` : ''}</div>
  ${done.slice(0, 2).map(c => `<div class="donerow">${ic('circleCheck')}<span class="grow">${esc(c.label)}</span>${c.key && c.key === topUndo ? `<button class="btn ghost small" data-act="undo">${ic('undo')}Undo</button>` : ''}</div>`).join('')}
  <div class="lanes">${lane('req', req)}${lane('cand', cand)}</div>
  ${waitList(wait)}
  <div class="sec-h"><h2>Roles</h2><span class="prog">Where each role stands · <button class="link" data-act="nav" data-v="reqs">All requisitions</button></span></div>
  <div class="roles">${shown.map(roleCard).join('')}</div>
  ${sorted.length > 6 ? `<div class="row-a center"><button class="btn" data-act="rolesAll">${U.rolesAll ? 'Show fewer roles' : 'Show all ' + sorted.length + ' roles'}</button></div>` : ''}`;
};
const START = {
  draft: a => { const i = intake(a.id); U.sheet = { kind: 'draft', id: a.id }; if (!i.draft && i.draftState !== 'loading') draftFor(i); render(); },
  screen: a => startScreen(a.id),
  mgrint: a => ACT.scheduleInterview({ id: a.id }),
  mgrpass: a => ACT.confirmPass({ id: a.id }),
  nudge: a => {
    const r = job(a.id), items = appsOf(r).filter(x => x.a.stage === 'Shortlisted' && !x.a.mgr && daysSince(x.a.stageAt) >= 3).map(x => ({ id: x.a.id, name: x.a.name, days: daysSince(x.a.stageAt) }));
    startMsg('nudge', 'nudge', a.id, { hm: r.hm, role: r.title, items }, { items });
  },
  cred: a => {
    const ap = app(a.id), r = job(ap.reqId), k = credCheck(r, ap.creds);
    const cred = k.expired[0] || k.missing[0] || k.expiring[0].n, state = k.expired.length ? 'has expired' : k.missing.length ? 'is not on your profile yet' : 'expires in ' + plural(k.expiring[0].d, 'day');
    startMsg('cred', 'cred', a.id, { name: ap.name, role: r.title, cred, state }, { cred, state });
  },
  slots: a => { U.work['slots:' + a.id] = { sel: [true, true, true], note: '' }; U.sheet = { kind: 'slots', id: a.id }; render(); },
  offer: async a => {
    const ap = app(a.id), r = job(ap.reqId), wk = 'offer:' + a.id; U.work[wk] = { loading: true }; U.sheet = { kind: 'offer', id: a.id }; render();
    const res = await ai(SYS.offer, { candidate: ap.name, role: r.title, location: r.loc, compensation: r.band, company: S.company.name }, () => offerLocal(ap, r), { check: j => { if (!j || !j.letter) throw 0; return { letter: noDash(j.letter) }; }, min: 1200 });
    U.work[wk] = { loading: false, letter: res.data.letter }; render();
  }
};
async function startMsg(kind, sheetKind, id, ctx, extra) {
  const wk = sheetKind + ':' + id; U.work[wk] = { loading: true, ...extra }; U.sheet = { kind: sheetKind, id }; render();
  const res = await ai(SYS.msg, { kind, context: ctx, recruiter_first_name: first(PEOPLE.ta.name) }, () => msgLocal(kind, ctx), { check: checkMsg, min: 1100 });
  U.work[wk] = { ...U.work[wk], loading: false, msg: res.data }; render();
}
async function startScreen(rid) {
  const r = job(rid), wk = 'screen:' + rid; U.work[wk] = { loading: true }; U.sheet = { kind: 'screen', id: rid }; render();
  const list = appsOf(r).filter(x => x.a.stage === 'Applied').map(({ a, d }) => ({ id: a.id, name: a.name, score: d.comp, years: a.exp, city: a.loc, credential_clear: d.k.clear, issues: d.k.issues, issue_text: issueText(d.k), reasons: a.reasons }));
  const res = await ai(SYS.screen, { role: r.title, city: r.loc, required_credentials: r.creds, applicants: list.map(({ issue_text, ...x }) => x) }, () => screenLocal(list), { min: 1800 });
  const okIds = new Set(list.filter(x => x.credential_clear).map(x => x.id)), seen = new Set(list.map(x => x.id));
  const sl = (res.data.shortlist || []).filter(x => okIds.has(x.id)).slice(0, 3).map(x => ({ id: x.id, reason: noDash(x.reason) }));
  const fu = (res.data.follow_up || []).filter(x => seen.has(x.id) && !sl.some(s => s.id === x.id)).map(x => ({ id: x.id, action: noDash(x.action) }));
  U.work[wk] = { loading: false, sl, fu, off: {} }; render();
}
Object.assign(ACT, {
  runAction: d => { const a = computeActions().find(x => x.key === d.k); if (!a) return; U.lastFocus = document.activeElement; START[a.kind](a); },
  snooze: d => { commit('Snoozed until tomorrow', () => { S.snooze[d.k] = new Date(Date.now() + DAY).toISOString(); }, { keep: true }); },
  openPipe: d => { S.selReq = d.id; S.nav.ta = 'pipe'; render(); window.scrollTo(0, 0); },
  openDossier: d => { U.lastFocus = document.activeElement; U.sheet = { kind: 'dossier', id: d.id }; render(); },
  draftTab: d => { const w = U.work['draft:' + U.sheet.id]; w.tab = d.v; render(); }
});

/* ---------- sheet: requisition review (with org context and questions back to the manager) ---------- */
const dl = rows => `<dl class="kv">${rows.filter(r => r[1] !== '' && r[1] != null).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function askSuggest(i, w) {
  const asked = t => (i.qs || []).some(q => q.text === t) || (w.qs || []).some(q => q.text === t), out = [];
  if (!i.band || /to be set/i.test(i.band)) out.push({ short: 'Pay band', text: 'What is the approved pay band for this role?', field: 'band' });
  if (!(i.creds || []).length) { const t = TYPICAL.find(x => x.when(i.title + ' ' + (i.raw || ''))); if (t) out.push({ short: 'Required licences', text: 'Should ' + t.creds.join(' and ') + ' be required for this role?', field: 'creds' }); }
  if (!i.minExp) out.push({ short: 'Minimum experience', text: 'What is the minimum experience you need?', field: 'minExp' });
  if (!i.success) out.push({ short: 'Success in 6 months', text: 'What does success look like in the first 6 months?', field: 'success' });
  if (Number(i.heads) > 1) out.push({ short: 'Phased hiring', text: 'Can the ' + i.heads + ' openings be hired in phases, or do you need them all at once?', field: null });
  out.push({ short: 'Internal candidate', text: 'Is there an internal candidate or referral we should consider first?', field: null });
  return out.filter(s => !asked(s.text)).slice(0, 4);
}
SHEETS.draft = sh => {
  const i = intake(sh.id); if (!i) return null;
  const wk = 'draft:' + sh.id, w = U.work[wk] || (U.work[wk] = { tab: 'draft' }); w.qs = w.qs || [];
  if (i.draftState === 'loading' || !i.draft) return { size: 'wide', ai: true, title: 'Drafting the requisition', sub: esc(first(i.by)) + '\'s request for ' + esc(i.title), body: `<div class="pad-b">${stepper(['Reading the request', 'Writing the summary', 'Setting must-haves and hard gates', 'Checking for gaps'], 2)}${skel(4)}</div>` };
  if (!w.e) w.e = { title: i.draft.title, summary: i.draft.summary, must: i.draft.must.join('\n'), nice: i.draft.nice.join('\n'), creds: [...i.draft.creds] };
  const e = w.e, nk = { ok: ['check', 'ok'], warn: ['alert', 'warn'], info: ['info', 'info'] }, hist = (i.qs || []).filter(q => q.a), sug = askSuggest(i, w), nq = w.qs.length;
  const left = `<h3 class="pane-t">${esc(first(i.by))}'s request</h3>${i.raw ? `<blockquote class="quote">${esc(i.raw)}<footer>${esc(i.by)} · ${timeAgo(i.at)}</footer></blockquote>` : ''}${dl([['Role', esc(i.title)], ['Function', esc(i.func)], ['City', esc(i.loc)], ['Openings', esc(i.heads)], ['Experience', i.minExp ? i.minExp + '+ years' : 'Not specified'], ['Pay band', esc(i.band)], ['Urgency', esc(i.need)], ['Licences', (i.creds || []).length ? i.creds.map(esc).join(', ') : 'None named'], ['Success', esc(i.success)], ['Red flags', (i.flags || []).map(esc).join(', ')]])}
  <details class="fold org-d" open><summary>${ic('sitemap')}Where this role sits</summary>${orgChart(i)}</details>`;
  const ask = `<section class="askb" aria-labelledby="ask-t"><h3 class="pane-t" id="ask-t">${ic('message')}Something unclear? Ask ${esc(first(i.by))} before you publish</h3>
  ${nq ? `<ul class="askq">${w.qs.map((q, n) => `<li><span>${esc(q.text)}</span><button class="icon-btn sm" data-act="askDel" data-i="${n}" aria-label="Remove question: ${esc(q.text)}">${ic('x')}</button></li>`).join('')}</ul>` : ''}
  ${sug.length ? `<div class="chips-row" role="group" aria-label="Suggested questions">${sug.map((s, n) => `<button type="button" class="chip" data-act="askSug" data-i="${n}">${ic('plus')}${esc(s.short)}</button>`).join('')}</div>` : ''}
  <div class="qi mt"><label class="sr" for="ask-own">Your own question</label><input id="ask-own" data-submit="askAdd" placeholder="Type your own question" autocomplete="off"><button class="btn small" data-act="askAdd">Add</button></div>
  ${nq ? `<div class="fld mt"><label for="ask-note">Message to ${esc(first(i.by))} <span class="rm">(optional)</span></label><textarea id="ask-note" rows="2" data-bind="U.work.${wk}.note" placeholder="e.g. Happy to publish today once I have these.">${esc(w.note || '')}</textarea></div>` : ''}</section>`;
  const right = `<h3 class="pane-t">Drafted requisition</h3>${hist.length ? `<div class="note info" role="status">${ic('message')}<div class="grow"><b>${esc(first(i.by))} answered</b>${hist.map(q => `<p class="qa-h"><span class="rm">${esc(q.text)}</span><br><b>${esc(q.a)}</b></p>`).join('')}</div></div>` : ''}${aiBlock(`<ul class="notes">${(i.draft.notes || []).map(n => `<li class="${nk[n.k][1]}">${ic(nk[n.k][0])}<span>${esc(n.t)}</span></li>`).join('') || '<li class="ok">' + ic('check') + '<span>No flags. Everything in the request was clear.</span></li>'}</ul>`, 'Credo\'s notes')}
  ${ask}
  <div class="fld"><label for="d-t">Title</label><input id="d-t" data-bind="U.work.${wk}.e.title" value="${esc(e.title)}"></div>
  <div class="fld"><label for="d-s">Summary shown to candidates</label><textarea id="d-s" rows="5" data-bind="U.work.${wk}.e.summary">${esc(e.summary)}</textarea></div>
  <div class="grid2"><div class="fld"><label for="d-m">Must have, one per line</label><textarea id="d-m" rows="6" data-bind="U.work.${wk}.e.must">${esc(e.must)}</textarea></div><div class="fld"><label for="d-n">Nice to have, one per line</label><textarea id="d-n" rows="6" data-bind="U.work.${wk}.e.nice">${esc(e.nice)}</textarea></div></div>
  <div class="fld"><span class="lbl">Required credentials <em class="gate">Hard gate</em></span><div class="chips" role="group" aria-label="Required credentials">${CREDS.map(c => `<button type="button" class="chip" data-act="dcred" data-v="${esc(c)}" data-fk="dc-${esc(c)}" aria-pressed="${e.creds.includes(c)}">${esc(c)}</button>`).join('')}</div><div class="hint">Candidates missing a required credential are capped at a score of 60.</div></div>`;
  return {
    size: 'wide', ai: true, title: 'Review the requisition', sub: esc(i.title) + ' · ' + esc(i.loc), tag: badge('ai', i.replied ? 'Updated with ' + esc(first(i.by)) + '\'s answers' : 'Drafted by Credo', i.replied ? 'message' : 'sparkles'),
    body: `<div class="split" data-tab="${w.tab}"><div class="split-tabs">${seg([['draft', 'Draft'], ['req', 'Request']], w.tab, 'draftTab', 'View')}</div><section class="pane pane-l" aria-label="Manager request">${left}</section><section class="pane pane-r" aria-label="Drafted requisition">${right}</section></div>`,
    foot: `<button class="btn" data-act="closeSheet">Save for later</button>${nq ? `<button class="btn" data-act="publish" data-id="${i.id}">Publish anyway</button><button class="btn primary" data-act="sendBack" data-id="${i.id}" data-autofocus>${ic('reply')}Send ${nq === 1 ? 'question' : nq + ' questions'} to ${esc(first(i.by))}</button>` : `<button class="btn primary" data-act="publish" data-id="${i.id}" data-autofocus>${ic('check')}Approve and publish</button>`}`
  };
};
const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
Object.assign(ACT, {
  dcred: d => { const e = U.work['draft:' + U.sheet.id].e, k = e.creds.indexOf(d.v); if (k < 0) e.creds.push(d.v); else e.creds.splice(k, 1); render(); },
  askSug: d => { const i = intake(U.sheet.id), w = U.work['draft:' + U.sheet.id], s = askSuggest(i, w)[Number(d.i)]; if (s) { w.qs.push({ text: s.text, field: s.field }); render(); } },
  askAdd: () => { const el = $('#ask-own'), t = el && el.value.trim(), w = U.work['draft:' + U.sheet.id]; if (!t) { el && el.focus(); return; } w.qs.push({ text: /[?]$/.test(t) ? t : t + '?', field: null }); render(); const n = $('#ask-own'); n && n.focus(); },
  askDel: d => { U.work['draft:' + U.sheet.id].qs.splice(Number(d.i), 1); render(); },
  sendBack: d => {
    const i = intake(d.id), w = U.work['draft:' + d.id], e = w.e, now = new Date().toISOString(), n = w.qs.length;
    commit('Sent ' + plural(n, 'question') + ' to ' + first(i.by), () => {
      i.draft = { ...i.draft, title: e.title.trim() || i.draft.title, summary: e.summary, must: lines(e.must), nice: lines(e.nice), creds: [...e.creds], edited: true };
      w.qs.forEach(q => i.qs.push({ id: uid('q'), text: q.text, field: q.field, at: now, a: null }));
      i.status = 'returned'; i.returnedAt = now; i.returnNote = (w.note || '').trim(); i.replied = false; delete U.work['draft:' + d.id];
    }, { key: 'ask:' + i.id + now, mins: 2, doneLabel: 'Asked ' + first(i.by) + ' ' + plural(n, 'question') + ' about ' + i.title });
  },
  publish: d => {
    const i = intake(d.id), e = U.work['draft:' + d.id].e;
    if (!e.title.trim() || !e.summary.trim()) { toast('Add a title and a summary first'); return; }
    commit('Published ' + e.title.trim(), () => {
      S.reqs.unshift({ id: uid('r'), title: e.title.trim(), loc: i.loc, func: i.func, band: i.band, minExp: i.minExp, heads: i.heads, summary: e.summary.trim(), must: lines(e.must), nice: lines(e.nice), creds: [...e.creds], success: i.success, flags: i.flags || [], hm: i.by, status: 'Live', publishedAt: new Date().toISOString(), intakeId: i.id, work: 'On-site', type: 'Full-time' });
      i.status = 'published'; delete U.work['draft:' + d.id];
    }, { key: 'draft:' + i.id, mins: MINS.draft, doneLabel: 'Published ' + e.title.trim() });
  }
});
/* ---------- sheet: screen applicants ---------- */
SHEETS.screen = sh => {
  const r = job(sh.id), w = U.work['screen:' + sh.id]; if (!r || !w) return null;
  if (w.loading) return { size: 'wide', ai: true, title: 'Screening applicants', sub: esc(r.title), body: `<div class="pad-b">${stepper(['Reading each applicant', 'Checking credentials against the role', 'Ranking and drafting follow-ups'], 1)}${skel(4)}</div>` };
  const room = MAXSL - S.apps.filter(a => a.reqId === r.id && a.stage === 'Shortlisted').length;
  const on = id => w.off[id] !== true, selSl = w.sl.filter(x => on(x.id)), selFu = w.fu.filter(x => on(x.id)), over = selSl.length > room;
  const row = (id, sub, kind) => { const a = app(id), d = dims(a, r); return `<label class="pick ${on(id) ? 'on' : ''}"><input type="checkbox" ${on(id) ? 'checked' : ''} data-act="pickToggle" data-id="${id}" aria-label="Include ${esc(a.name)}">${avatar(a.name, 40)}<div class="grow"><div class="rt">${esc(a.name)} <span class="rm">${yrs(a.exp)} · ${esc(a.loc)}</span></div><p class="why">${esc(sub)}</p><div class="rb">${gateBadge(d.k, kind === 'sl')}</div></div>${ring(d.comp, 44)}</label>`; };
  return {
    size: 'wide', ai: true, title: 'Screening results', sub: esc(r.title) + ' · ' + plural(appsOf(r).filter(x => x.a.stage === 'Applied').length, 'applicant') + ' read', tag: badge('ai', 'Suggested by Credo', 'sparkles'),
    body: `<div class="stack-l">${w.sl.length ? `<div><h3 class="pane-t">Suggested shortlist</h3><div class="picks">${w.sl.map(x => row(x.id, x.reason, 'sl')).join('')}</div></div>` : aiBlock('<p>No applicant is both credential-clear and ready to shortlist yet.</p>')}
    ${w.fu.length ? `<div><h3 class="pane-t">Needs a follow-up message</h3><div class="picks">${w.fu.map(x => row(x.id, x.action, 'fu')).join('')}</div><p class="hint">Credo drafts a short message for each. Nobody is rejected.</p></div>` : ''}
    ${over ? `<div class="note bad">${ic('alert')}<span>Only ${room} shortlist ${room === 1 ? 'place is' : 'places are'} left on this requisition (cap ${MAXSL}). Untick ${selSl.length - room}.</span></div>` : ''}</div>`,
    foot: `<button class="btn" data-act="closeSheet">Not now</button><button class="btn primary" data-act="confirmScreen" data-id="${r.id}" ${(!selSl.length && !selFu.length) || over ? 'disabled' : ''} data-autofocus>${ic('check')}${selSl.length ? 'Shortlist ' + selSl.length : ''}${selSl.length && selFu.length ? ' and ' : ''}${selFu.length ? (selSl.length ? 'message ' : 'Message ') + selFu.length : ''}${!selSl.length && !selFu.length ? 'Nothing selected' : ''}</button>`
  };
};
Object.assign(ACT, {
  pickToggle: (d, el) => { const w = U.work['screen:' + U.sheet.id]; if (el.checked) delete w.off[d.id]; else w.off[d.id] = true; render(); },
  confirmScreen: d => {
    const r = job(d.id), w = U.work['screen:' + d.id], on = id => w.off[id] !== true, sl = w.sl.filter(x => on(x.id)), fu = w.fu.filter(x => on(x.id));
    commit('Shortlisted ' + sl.length + ', messaged ' + fu.length, () => {
      sl.forEach(x => { const a = app(x.id); a.stage = 'Shortlisted'; a.stageAt = new Date().toISOString(); logEv(a, 'Shortlisted on AI suggestion, approved by recruiter. ' + x.reason, 'Recruiter'); });
      fu.forEach(x => { const a = app(x.id); logEv(a, 'Follow-up message sent: ' + x.action, 'Recruiter'); });
      delete U.work['screen:' + d.id];
    }, { key: 'screen:' + d.id, mins: Math.max(3, Math.round(MINS.screenPer * (sl.length + fu.length))), doneLabel: 'Screened ' + r.title + ': shortlisted ' + sl.length + ', messaged ' + fu.length });
  }
});

/* ---------- sheets: messages, slots, offer ---------- */
function msgSheet(o) {
  const w = U.work[o.wk];
  if (!w || w.loading) return { size: 'dialog', ai: true, title: o.title, sub: o.sub, body: `<div class="pad-b">${stepper(['Reading the context', 'Drafting the message'], 1)}${skel(3)}</div>` };
  return {
    size: 'dialog', ai: true, title: o.title, sub: o.sub, tag: badge('ai', 'Drafted by Credo', 'sparkles'),
    body: `<div class="to"><span class="lbl">To</span>${avatar(o.to, 32)}<div><b>${esc(o.to)}</b><small>${esc(o.toRole)}</small></div></div>${o.extra || ''}
    <div class="fld"><label for="m-s">Subject</label><input id="m-s" data-bind="U.work.${o.wk}.msg.subject" value="${esc(w.msg.subject)}"></div>
    <div class="fld"><label for="m-b">Message</label><textarea id="m-b" rows="10" data-bind="U.work.${o.wk}.msg.body">${esc(w.msg.body)}</textarea></div>
    <p class="hint inline">${ic('info')}Prototype: nothing is emailed. Approving saves it to the activity log.</p>`,
    foot: `<button class="btn" data-act="closeSheet">Not now</button><button class="btn primary" data-act="${o.act}" data-id="${o.id}" data-autofocus>${ic('send')}${o.cta}</button>`
  };
}
SHEETS.nudge = sh => { const r = job(sh.id); return r ? msgSheet({ wk: 'nudge:' + sh.id, id: sh.id, title: 'Remind ' + esc(first(r.hm)), sub: esc(r.title), to: r.hm, toRole: 'Hiring manager', act: 'sendNudge', cta: 'Send reminder' }) : null; };
SHEETS.cred = sh => { const a = app(sh.id); return a ? msgSheet({ wk: 'cred:' + sh.id, id: sh.id, title: 'Ask ' + esc(first(a.name)) + ' for proof', sub: esc(job(a.reqId).title) + ' · ' + a.stage + ' stage', to: a.name, toRole: 'Candidate', act: 'sendCred', cta: 'Send request' }) : null; };
Object.assign(ACT, {
  sendNudge: d => { const w = U.work['nudge:' + d.id], r = job(d.id); commit('Reminder sent to ' + first(r.hm), () => { r.nudgedAt = new Date().toISOString(); (w.items || []).forEach(x => logEv(app(x.id), 'Reminder sent to ' + first(r.hm), 'Recruiter')); delete U.work['nudge:' + d.id]; }, { key: 'nudge:' + d.id, mins: MINS.nudge, doneLabel: 'Reminded ' + first(r.hm) + ' about ' + r.title }); },
  sendCred: d => { const w = U.work['cred:' + d.id], a = app(d.id); commit('Request sent to ' + first(a.name), () => { a.credAskedAt = new Date().toISOString(); logEv(a, 'Asked for proof of ' + w.cred, 'Recruiter'); delete U.work['cred:' + d.id]; }, { key: 'cred:' + d.id, mins: MINS.cred, doneLabel: 'Asked ' + a.name + ' for proof of ' + w.cred }); }
});
SHEETS.slots = sh => {
  const a = app(sh.id), w = U.work['slots:' + sh.id]; if (!a || !w) return null;
  const r = job(a.reqId), opts = slotOptions(), picked = opts.filter((s, i) => w.sel[i]), m = msgLocal('slots', { name: a.name, role: r.title, slots: picked });
  return {
    size: 'dialog', ai: true, title: 'Propose interview slots', sub: esc(a.name) + ' · ' + esc(r.title), tag: badge('ai', 'Proposed by Credo', 'sparkles'),
    body: `<div class="to"><span class="lbl">To</span>${avatar(a.name, 32)}<div><b>${esc(a.name)}</b><small>Candidate, with ${esc(first(r.hm))} and the panel in copy</small></div></div>
    <div class="fld"><span class="lbl">Slots that suit ${esc(first(r.hm))} and the panel</span><div class="picks">${opts.map((s, i) => `<label class="pick sm ${w.sel[i] ? 'on' : ''}"><input type="checkbox" ${w.sel[i] ? 'checked' : ''} data-act="slotToggle" data-i="${i}" aria-label="${esc(s)}">${ic('calendar')}<div class="grow"><b>${esc(s)}</b></div><span class="rm">45 min</span></label>`).join('')}</div><p class="hint inline">${ic('info')}Slots come from sample calendars in this prototype.</p></div>
    <div class="fld"><span class="lbl">Invite preview</span><pre class="pre">${esc(m.body)}</pre></div>`,
    foot: `<button class="btn" data-act="closeSheet">Not now</button><button class="btn primary" data-act="sendSlots" data-id="${a.id}" ${picked.length ? '' : 'disabled'} data-autofocus>${ic('send')}Send invites</button>`
  };
};
SHEETS.offer = sh => {
  const a = app(sh.id), w = U.work['offer:' + sh.id]; if (!a) return null;
  if (!w || w.loading) return { size: 'dialog', ai: true, title: 'Drafting the offer', sub: esc(a.name), body: `<div class="pad-b">${stepper(['Reading the role and pay band', 'Writing the letter'], 1)}${skel(4)}</div>` };
  const r = job(a.reqId), k = credCheck(r, a.creds);
  return {
    size: 'dialog', ai: true, title: 'Offer letter', sub: esc(a.name) + ' · ' + esc(r.title), tag: badge('ai', 'Drafted by Credo', 'sparkles'),
    body: `${k.expiring.length || k.expired.length || k.missing.length ? `<div class="note warn">${ic('alert')}<span>${esc(issueText(k).filter(t => !t.includes('not verified'))[0] || '')}. The letter says the offer is subject to credential verification.</span></div>` : ''}<div class="fld"><label for="o-l">Letter. Edit before you send it.</label><textarea id="o-l" rows="14" data-bind="U.work.offer:${sh.id}.letter">${esc(w.letter)}</textarea></div><p class="hint inline">${ic('info')}Fill the placeholders in square brackets before sending.</p>`,
    foot: `<button class="btn" data-act="closeSheet">Not now</button><button class="btn primary" data-act="saveOffer" data-id="${a.id}" data-autofocus>${ic('check')}Save as ready to send</button>`
  };
};
Object.assign(ACT, {
  slotToggle: (d, el) => { U.work['slots:' + U.sheet.id].sel[Number(d.i)] = el.checked; render(); },
  sendSlots: d => { const a = app(d.id), w = U.work['slots:' + d.id], picked = slotOptions().filter((s, i) => w.sel[i]); commit('Invites sent to ' + first(a.name), () => { a.slotOffered = picked; logEv(a, 'Interview slots offered: ' + picked.join('; '), 'Recruiter'); delete U.work['slots:' + d.id]; }, { key: 'slots:' + d.id, mins: MINS.slots, doneLabel: 'Offered ' + plural(picked.length, 'slot') + ' to ' + a.name }); },
  saveOffer: d => { const a = app(d.id), w = U.work['offer:' + d.id]; commit('Offer saved for ' + first(a.name), () => { a.offer = w.letter; logEv(a, 'Offer letter drafted by Credo, edited and approved by recruiter', 'Recruiter'); delete U.work['offer:' + d.id]; }, { key: 'offer:' + d.id, mins: MINS.offer, doneLabel: 'Drafted the offer for ' + a.name }); }
});

/* ---------- what happens next for a candidate (one source of truth for the dossier and the cards) ---------- */
function stageNext(a, r) {
  const i = STAGES.indexOf(a.stage), hm = first(r.hm), m = a.mgr, out = { p: null, s: [], hint: '', back: i > 0 ? ['Move back to ' + STAGES[i - 1], 'moveStage', { v: STAGES[i - 1] }] : null };
  if (a.stage === 'Applied') {
    const full = S.apps.filter(x => x.reqId === a.reqId && x.stage === 'Shortlisted' && !x.closed).length >= MAXSL;
    out.p = ['Shortlist', 'moveStage', { v: 'Shortlisted' }, 'users']; out.hint = full ? 'The shortlist is full (' + MAXSL + '). Move someone out first.' : '';
  } else if (a.stage === 'Shortlisted') {
    if (m && m.d === 'pass') { out.p = ['Confirm pass', 'confirmPass', {}, 'check']; out.s.push(['Schedule interview anyway', 'scheduleInterview', {}]); out.hint = hm + ' recommends a pass. Nothing goes to the candidate until you confirm.'; }
    else { out.p = ['Schedule interview', 'scheduleInterview', {}, 'calendar']; out.hint = !m ? hm + ' has not decided yet. You can remind them or schedule anyway.' : m.d === 'hold' ? hm + ' asked to hold. Check with them before you schedule.' : hm + ' wants to interview.'; if (!m) out.s.push(['Remind ' + hm, 'remindFrom', {}]); }
  } else if (a.stage === 'Interview') {
    if (a.slot) { out.p = ['Make an offer', 'makeOffer', {}, 'award']; out.s.push(['Reschedule', 'slotsFromDossier', {}]); out.hint = 'Interview confirmed for ' + a.slot + '.'; }
    else if (a.slotOffered) { out.p = ['Waiting for ' + first(a.name) + ' to pick a slot', '', {}, 'clock']; out.s.push(['Resend slots', 'slotsFromDossier', {}]); out.hint = 'Slots sent. Set the slot below once the candidate replies.'; }
    else { out.p = ['Schedule interview', 'slotsFromDossier', {}, 'calendar']; out.hint = hm + ' wants to meet ' + first(a.name) + '.'; }
  } else if (a.stage === 'Offer') {
    if (!a.offer) out.p = ['Draft offer', 'offerFromDossier', {}, 'award'];
    else { out.p = ['Offer accepted, start onboarding', 'moveStage', { v: 'Onboarding' }, 'check']; out.hint = 'The offer letter is saved. Move on once the candidate accepts.'; }
  } else out.hint = 'Work through the onboarding checklist.';
  return out;
}
const nextBtn = (a, n, cls = 'btn') => { const p = n.p; if (!p) return ''; const dv = Object.entries(p[2] || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join(''); return p[1] ? `<button class="${cls} primary" data-act="${p[1]}" data-id="${a.id}"${dv}>${p[3] ? ic(p[3]) : ''}${esc(p[0])}</button>` : `<button class="${cls}" disabled>${ic(p[3])}${esc(p[0])}</button>`; };

/* ---------- dossier (recruiter) ---------- */
SHEETS.dossier = sh => {
  const a = app(sh.id); if (!a) return null;
  const r = job(a.reqId), d = dims(a, r), p = a.p || {}, issues = [...issueText(d.k), ...a.gaps], nx = stageNext(a, r);
  const creds = [...new Set([...(r.creds || []), ...a.creds.map(c => c.name)])], pay = payFit(p.ectc, r.band);
  const kv = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
  const here = a.loc && a.loc.toLowerCase() === r.loc.toLowerCase();
  const foot = `${nx.back ? `<button class="btn ghost" data-act="${nx.back[1]}" data-id="${a.id}" data-v="${esc(nx.back[2].v)}">${esc(nx.back[0])}</button>` : ''}${nx.s.map(x => `<button class="btn" data-act="${x[1]}" data-id="${a.id}">${esc(x[0])}</button>`).join('')}${nextBtn(a, nx)}`;
  return {
    size: 'drawer', title: esc(a.name), sub: esc(roleLine(a) || r.title) + ' · ' + yrs(a.exp) + ' · ' + esc(a.loc), tag: avatar(a.name, 40),
    body: `<div class="stack-l"><div class="dos-top">${ring(d.comp, 76, true)}<div class="grow"><div class="verdict ${tone(d.comp)}">${verdict(d.comp)}</div><div class="rb">${srcPill(a)}${reqCreds(r, a.creds) || badge('neutral', 'No licence required')}${mgrBadge(a)}</div></div></div>
    ${d.gated ? `<div class="note bad">${ic('alert')}<span>${esc(issueText(d.k).filter(t => !t.includes('not verified') && !t.includes('expires')).join('. '))}. The score is held at 60 until this is closed.</span></div>` : ''}
    <section><h3 class="sec-l">Stage</h3>${trackHtml(a)}${nx.hint ? `<p class="hint">${esc(nx.hint)}</p>` : ''}${stageBody(a, r)}</section>
    <section><h3 class="sec-l">What the candidate shared upfront</h3><dl class="kv kv2">${kv('Applied via', esc(srcOf(a).label) + (srcOf(a).by && srcOf(a).k !== 'partner' ? ' <span class="rm">(' + esc(srcOf(a).by) + ')</span>' : ''))}${kv('Location', esc(a.loc) + (here ? ' <span class="rm">(same city)</span>' : ''))}${kv('Preferred cities', esc((p.cities || []).join(', ')))}${kv('Relocation', esc(p.reloc || ''))}${kv('Notice period', esc(noticeText(p.notice)))}${kv('Current pay', p.ctc ? lpa(p.ctc) : '')}${kv('Expected pay', p.ectc != null && p.ectc !== '' ? lpa(p.ectc) + ' ' + (pay ? (pay.k === 'above' ? badge('warn', pay.by + ' LPA above band', 'alert') : badge('ok', 'Within ' + r.band, 'check')) : '') : '')}${kv('Education', esc(p.edu || ''))}${kv('Languages', esc((p.langs || []).join(', ')))}${kv('Email', a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : '')}${kv('Phone', a.phone ? `<a href="tel:${esc(a.phone.replace(/\s/g, ''))}">${esc(a.phone)}</a>` : '')}</dl></section>
    <section><h3 class="sec-l">Resume</h3><div class="row-s"><div class="grow"><div class="rt">${esc(resumeFile(a))}</div><small>PDF · ${resumeKb(a)} KB · sample file in this prototype</small></div>${resumeBtn(a, 'btn small')}</div></section>
    <section><h3 class="sec-l">Why this score</h3>${aiBlock(`<ul class="ul tight">${a.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${issues.length ? `<div class="to-close"><b>To close</b><ul class="ul tight">${issues.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}`)}</section>
    <section><h3 class="sec-l">How the score adds up</h3>${bars(d)}</section>
    <section><label for="rnote" class="sec-l">Recruiter assessment</label><textarea id="rnote" rows="3" placeholder="What stood out after speaking with them" data-bind="recNote.${a.id}">${esc(a.note || '')}</textarea></section>
    ${creds.length ? `<details class="fold"><summary>Credential details</summary><div class="creds">${creds.map(n => { const c = a.creds.find(x => x.name === n); return `<div class="cred-r"><div class="grow"><b>${esc(n)}</b>${(r.creds || []).includes(n) ? '<small>Required</small>' : ''}<small>${c ? (c.no ? 'No. ' + esc(c.no) : 'No number given') + (c.exp ? ' · valid until ' + esc(c.exp) : '') : 'Not held'}</small></div>${credBadge(c, n)}</div>`; }).join('')}</div><p class="hint">Self-declared. Registry verification is on the roadmap.</p></details>` : ''}
    <details class="fold"><summary>Activity (${(a.log || []).length})</summary><ul class="log">${(a.log || []).slice(0, 10).map(e => `<li><span>${esc(e.text)}</span><small>${esc(e.who || '')} · ${timeAgo(e.t)}</small></li>`).join('') || '<li>No activity yet</li>'}</ul></details></div>`,
    foot
  };
};
function stageBody(a, r) {
  let h = '';
  if (a.stage === 'Interview') {
    h += `<div class="fld mt"><label for="slotsel">Interview slot</label><select id="slotsel" data-change="setSlot" data-id="${a.id}"><option value="">${a.slotOffered ? 'Waiting for the candidate to pick' : 'Choose a slot'}</option>${slotOptions().map(s => `<option ${a.slot === s ? 'selected' : ''}>${s}</option>`).join('')}</select>${a.slot ? `<div class="hint">Invite for ${esc(a.slot)} sent to the candidate and panel (prototype).</div>` : a.slotOffered ? `<div class="hint">Offered: ${a.slotOffered.map(esc).join('; ')}</div>` : ''}</div>`;
  }
  if (a.stage === 'Offer' && a.offer) h += `<div class="fld mt"><label for="offtxt">Offer letter</label><textarea id="offtxt" rows="8" data-bind="offerTxt.${a.id}">${esc(a.offer)}</textarea></div>`;
  if (a.stage === 'Onboarding') { a.chk = a.chk || []; h += `<div class="mt">${['Collect KYC and ID documents', 'Verify credentials against NISM and AMFI records', 'Background check initiated', 'Laptop and system access requested', 'Compliance induction scheduled'].map((x, n) => `<label class="cb"><input type="checkbox" ${a.chk.includes(n) ? 'checked' : ''} data-change="tick" data-id="${a.id}" data-n="${n}">${x}</label>`).join('')}</div><p class="hint">Checklist content is placeholder.</p>`; }
  return h;
}
const BIND_SPECIAL = { recNote: (id, v) => { app(id).note = v; }, offerTxt: (id, v) => { app(id).offer = v; } };
function remindManager(a) {
  const r = job(a.reqId), items = appsOf(r).filter(x => x.a.stage === 'Shortlisted' && !x.a.mgr).map(x => ({ id: x.a.id, name: x.a.name, days: Math.max(1, daysSince(x.a.stageAt)) }));
  U.sheet = null; startMsg('nudge', 'nudge', r.id, { hm: r.hm, role: r.title, items }, { items });
}
Object.assign(ACT, {
  moveStage: d => {
    const a = app(d.id); if (!a || a.stage === d.v) return;
    if (d.v === 'Shortlisted' && S.apps.filter(x => x.reqId === a.reqId && x.stage === 'Shortlisted' && !x.closed).length >= MAXSL) { toast('The shortlist is full (' + MAXSL + '). Move someone out first.'); return; }
    commit(a.name + ' moved to ' + d.v, () => { a.stage = d.v; a.stageAt = new Date().toISOString(); logEv(a, 'Moved to ' + d.v, 'Recruiter'); }, { keep: !!U.sheet });
  },
  scheduleInterview: d => { const a = app(d.id); if (a.stage !== 'Interview') commit(first(a.name) + ' moved to Interview', () => { a.stage = 'Interview'; a.stageAt = new Date().toISOString(); logEv(a, 'Moved to Interview', 'Recruiter'); }); START.slots({ id: d.id }); },
  makeOffer: d => { const a = app(d.id); if (a.stage !== 'Offer') commit(first(a.name) + ' moved to Offer', () => { a.stage = 'Offer'; a.stageAt = new Date().toISOString(); logEv(a, 'Moved to Offer', 'Recruiter'); }); START.offer({ id: d.id }); },
  confirmPass: d => { const a = app(d.id); commit('Pass confirmed for ' + first(a.name), () => { a.closed = { at: new Date().toISOString(), why: (a.mgr && a.mgr.note) || '' }; logEv(a, 'Pass confirmed by recruiter after the hiring manager\'s recommendation', 'Recruiter'); }); },
  remindFrom: d => remindManager(app(d.id)),
  setSlot: (d, el) => { const a = app(d.id); a.slot = el.value; if (el.value) logEv(a, 'Interview slot set: ' + el.value, 'Recruiter'); render(); },
  tick: (d, el) => { const a = app(d.id), n = Number(d.n); a.chk = a.chk || []; const i = a.chk.indexOf(n); if (el.checked && i < 0) a.chk.push(n); if (!el.checked && i >= 0) a.chk.splice(i, 1); save(); },
  slotsFromDossier: d => { U.sheet = null; START.slots({ id: d.id }); },
  offerFromDossier: d => { U.sheet = null; START.offer({ id: d.id }); }
});

/* ---------- requisitions ---------- */
VIEWS['ta:reqs'] = () => {
  const q = S.intakes.filter(i => i.status === 'new'), wt = waitingOnManager();
  return pageHead('Requisitions', 'Requests from hiring managers arrive with a draft already written. Live roles are below.') +
    `<div class="sec-h"><h2>Requests from managers</h2><span class="prog">${q.length} waiting on you</span></div>
  <div class="card list">${q.map(i => `<div class="row static al-start"><span class="ac-i sm">${ic(i.replied ? 'message' : 'file')}</span><div class="grow"><div class="rt">${esc(i.title)}</div><div class="rm">${esc(i.by)} · ${esc(i.loc)} · ${plural(Number(i.heads), 'opening')} · ${timeAgo(i.repliedAt || i.at)}</div><div class="rb">${i.replied ? badge('ok', first(i.by) + ' replied', 'message') : i.draftState === 'ready' ? badge('ai', 'Draft ready', 'sparkles') : badge('neutral', 'Drafting')}</div></div><button class="btn primary small" data-act="runAction" data-k="draft:${i.id}">Review</button></div>`).join('') || emptyState('inbox', 'No new requests', 'When a hiring manager sends one, Credo drafts the requisition and it appears here.')}</div>
  ${wt.length ? `<div class="sec-h"><h2>Waiting on managers</h2><span class="prog">${wt.length}</span></div><div class="card list">${wt.map(i => `<div class="row static al-start"><span class="ac-i sm">${ic('clock')}</span><div class="grow"><div class="rt">${esc(i.title)}</div><div class="rm">${esc(i.by)} · asked ${plural(i.qs.filter(x => !x.a).length, 'question')} ${timeAgo(i.returnedAt || i.at)}</div><div class="rb">${badge('warn', 'Waiting on ' + first(i.by), 'clock')}</div></div></div>`).join('')}</div>` : ''}
  <div class="sec-h"><h2>Live roles</h2><span class="prog">${S.reqs.length}</span></div>
  <div class="card list">${S.reqs.map(r => { const ap = appsOf(r); return `<button class="row" data-act="openPipe" data-id="${r.id}"><div class="grow"><div class="rt">${esc(r.title)}</div><div class="rm">${esc(r.loc)} · ${esc(r.band)} · ${esc(first(r.hm))} · ${plural(ap.length, 'applicant')} · ${ap.filter(x => x.a.stage === 'Shortlisted').length} of ${MAXSL} shortlisted</div><div class="rb">${(r.creds || []).map(c => badge('neutral', c, 'award')).join('')}</div></div>${badge('ok', 'Live')}${ic('chevR', 'chev')}</button>`; }).join('')}</div>`;
};

/* ---------- pipeline ---------- */
function kcard(a, d, top, drag) {
  const r = job(a.reqId), p = a.p || {}, nx = stageNext(a, r), cr = credChips(r, a);
  const act = nx.p && nx.p[1] ? nextBtn(a, nx, 'btn small') : (nx.p ? `<span class="kc-w">${ic('clock')}Slots sent</span>` : '');
  return `<article class="kcard" ${drag ? `draggable="true" data-drag="${a.id}"` : ''}><button class="kc-main" data-act="openDossier" data-id="${a.id}" aria-label="Open ${esc(a.name)}">${avatar(a.name, 40)}<div class="grow"><div class="kn">${esc(a.name)}</div><div class="rm">${esc(roleLine(a) || yrs(a.exp) + ' in BFSI')}</div></div><span class="ksc ${tone(d.comp)}" title="Composite score ${d.comp}">${d.comp}</span></button>
  <div class="kc-b"><div class="rb">${srcPill(a)}${top ? badge('info', 'Top match', 'sparkles') : ''}${mgrBadge(a)}</div>
  <div class="kc-f">${factLine('pin', a.loc + ' · ' + yrs(a.exp))}${factLine('wallet', payLine(a, r))}${factLine('clock', noticeText(p.notice))}</div>
  <div class="rb">${cr || gateBadge(d.k)}</div></div>
  <div class="kc-a">${resumeBtn(a, 'link sm')}${act}</div></article>`;
}
const srcSummary = all => { const m = {}; all.forEach(({ a }) => { const k = srcOf(a).label; m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<span class="src src-sum">${esc(k)} <b>${n}</b></span>`).join(''); };
VIEWS['ta:pipe'] = () => {
  const r = job(S.selReq) || S.reqs[0]; if (!r) return pageHead('Pipeline', '') + `<div class="card">${emptyState('columns', 'No requisitions yet', 'Publish a requisition to start a pipeline.')}</div>`;
  S.selReq = r.id;
  const all = appsOf(r), n = all.length, clear = all.filter(x => x.d.k.clear).length, miss = all.filter(x => x.d.k.missing.length).length, exp = all.filter(x => x.d.k.expired.length || x.d.k.expiring.length).length;
  const toks = S.filter.toLowerCase().split(/\s+/).filter(Boolean);
  const vis = all.filter(({ d }) => S.fmode === 'all' || (S.fmode === 'clear' ? d.k.clear : d.k.issues > 0)).filter(({ a, d }) => { const h = (a.name + ' ' + a.loc + ' ' + srcOf(a).label + ' ' + srcOf(a).by + ' ' + a.creds.map(c => c.name).join(' ') + ' ' + a.stage + ' ' + ((a.p || {}).role || '') + ' ' + ((a.p || {}).org || '') + ' ' + (d.k.issues ? 'flagged' : '') + ' ' + (d.k.missing.length ? 'missing' : '')).toLowerCase(); return toks.every(t => h.includes(t)); });
  const topId = (vis.filter(x => x.a.stage === 'Applied' && !x.d.gated).sort((x, y) => y.d.comp - x.d.comp)[0] || { a: {} }).a.id;
  const byStage = s => vis.filter(x => x.a.stage === s).sort((x, y) => y.d.comp - x.d.comp);
  const sel = STAGES.includes(S.stageSel) ? S.stageSel : 'Applied';
  const board = STAGES.map(s => { const items = byStage(s), cnt = all.filter(x => x.a.stage === s).length; return `<div class="col" data-drop="${s}"><div class="col-h"><span>${s}</span><span class="cnt">${s === 'Shortlisted' ? cnt + ' of ' + MAXSL : cnt}</span></div>${items.map(({ a, d }) => kcard(a, d, a.id === topId, true)).join('') || '<div class="col-e">Nothing here</div>'}</div>`; }).join('');
  const list = byStage(sel).map(({ a, d }) => kcard(a, d, a.id === topId, false)).join('') || `<div class="card">${emptyState('users', 'Nobody in ' + sel, S.filter || S.fmode !== 'all' ? 'Try clearing the filter.' : 'Candidates will appear here as they move.')}</div>`;
  return pageHead('Pipeline', 'Open a candidate to see why they scored the way they did. Each card shows the next step for that stage.', `<div class="role-sel"><label class="sr" for="reqsel">Requisition</label><select id="reqsel" data-change="reqSel">${S.reqs.map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${esc(x.title)} (${esc(x.loc)})</option>`).join('')}</select></div>`) +
    ((r.creds || []).length ? `<div class="sumline"><span><b>${clear} of ${n}</b> credential-clear</span>${miss ? `<span><b>${miss}</b> missing a credential</span>` : ''}${exp ? `<span><b>${exp}</b> expired or expiring</span>` : ''}</div>` : '') +
    (n ? `<div class="srcline"><span class="rm">Where they came from</span>${srcSummary(all)}</div>` : '') +
    `<div class="toolbar">${seg([['all', 'All'], ['clear', 'Credential-clear'], ['flag', 'Needs follow-up']], S.fmode, 'fmode', 'Credential filter')}<div class="search"><label class="sr" for="flt">Filter applicants</label>${ic('search')}<input id="flt" data-bind="filter" placeholder="Name, city, source or credential" value="${esc(S.filter)}" autocomplete="off"></div></div>
  <div class="board" aria-label="Pipeline board">${board}</div>
  <div class="stagelist"><div class="stagebar" role="group" aria-label="Stage">${STAGES.map(s => `<button class="chip" data-act="stageSel" data-v="${s}" aria-pressed="${sel === s}" data-fk="st-${s}">${s}<span class="n">${all.filter(x => x.a.stage === s).length}</span></button>`).join('')}</div><div class="stack">${list}</div></div>`;
};
Object.assign(ACT, {
  fmode: d => { S.fmode = d.v; render(); }, stageSel: d => { S.stageSel = d.v; render(); },
  reqSel: (d, el) => { S.selReq = el.value; render(); },
  rolesAll: () => { U.rolesAll = !U.rolesAll; render(); },
  carGo: d => { const el = document.getElementById(d.id); if (!el) return; const c = el.querySelector('.acard'), step = c ? c.getBoundingClientRect().width + 12 : 320; el.scrollBy({ left: Number(d.v) * step, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  carTo: d => { const el = document.getElementById(d.id), c = el && el.querySelectorAll('.acard')[Number(d.i)]; if (c) el.scrollTo({ left: c.offsetLeft - el.offsetLeft, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
});
/* keep each carousel's counter and dots in step with the card in view */
document.addEventListener('scroll', e => {
  const el = e.target; if (!el || !el.classList || !el.classList.contains('car')) return;
  const cards = el.querySelectorAll('.acard'); if (!cards.length) return;
  const x = el.scrollLeft + 8; let idx = 0; cards.forEach((c, i) => { if (c.offsetLeft - el.offsetLeft <= x + c.offsetWidth * .35) idx = i; });
  if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) idx = cards.length - 1;
  const n = document.getElementById(el.id + '-n'); if (n) n.textContent = (idx + 1) + ' of ' + cards.length + (idx < cards.length - 1 ? ' · ' + (cards.length - 1 - idx) + ' more to review' : ' · last one');
  el.parentElement.querySelectorAll('.cdot').forEach((d, i) => { if (i === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
}, true);

/* ---------- company ---------- */
VIEWS['ta:company'] = () => pageHead('Company', 'Candidates see this on every job. Credo uses it to explain company fit.') +
  `<div class="card pad narrow"><div class="fld"><label for="cn">Company name</label><input id="cn" data-bind="company.name" value="${esc(S.company.name)}"></div><div class="fld"><label for="ca">About</label><textarea id="ca" rows="3" data-bind="company.about">${esc(S.company.about)}</textarea></div><div class="fld"><label for="cc">Culture and expectations</label><textarea id="cc" rows="3" data-bind="company.culture">${esc(S.company.culture)}</textarea></div></div>
  <div class="sec-h"><h2>On the roadmap</h2></div><div class="card list narrow">${[['Job boards', 'Naukri, Indeed, StepStone. Post requisitions and pull applicants.'], ['ATS and HRIS', 'Workday, SAP SuccessFactors. Sync hires and stages.'], ['Credential registries', 'NISM, AMFI, IRDAI, IIBF. Verify live and track expiry.']].map(([t, s]) => `<div class="row static"><div class="grow"><div class="rt">${t}</div><div class="rm">${s}</div></div>${badge('neutral', 'Roadmap')}</div>`).join('')}</div>`;

/* ---------- menus and about ---------- */
SHEETS.persona = () => ({ size: 'dialog', title: 'Demo: view as', sub: 'Switch between the three people in the hiring flow.', body: `<div class="menu inline">${menuHtml()}</div>` });
SHEETS.about = () => ({
  size: 'dialog', title: 'About this prototype', sub: 'Credo Hiring is a concept for BFSI hiring in India.',
  body: `<div class="about"><h3>Three people, one flow</h3><p>A hiring manager describes a role in plain language. A recruiter clears a short list of top actions that Credo has already prepared. A candidate imports a profile and applies from a phone.</p>
  <h3>What is real</h3><ul class="ul"><li>Credential gates, expiry checks, the composite score and the shortlist cap run as code.</li><li>AI steps (intent parsing, requisition draft, screening, messages, resume reading, offer) call the model when the API is connected.</li></ul>
  <h3>What is simulated</h3><ul class="ul"><li>Without an API key every AI step uses built-in rules and says so.</li><li>Credential verification, sending messages, interview slots and the LinkedIn import use sample data.</li><li>Candidates, roles and Meridian Finance are fictional.</li></ul>
  <h3>Not built yet</h3><ul class="ul"><li>Job boards, ATS and HRIS sync, live credential registries, bias monitoring and an evaluation set.</li></ul></div>`
});
Object.assign(ACT, {
  about: () => { U.menu = false; openSheet({ kind: 'about' }); },
  resetDemo: () => { S = seed(); U.sheet = null; U.menu = false; U.work = {}; U.undo = []; U.fresh = {}; U.tried = false; U.reqTab = 'describe'; U.reqManual = false; U.rolesAll = false; U.jf = null; render(); window.scrollTo(0, 0); toast('Demo data reset'); }
});

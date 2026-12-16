'use strict';
/* =====================================================================
   Candidate: LinkedIn or resume, then done. Mobile first.
   There is no paste-your-resume box anywhere.
   ===================================================================== */
const candGate = () => { if (U.imp) return vImport(); if (!S.profile && !(S.cand.browse && S.nav.cand === 'jobs')) return vStart(); return null; };
VIEWS['cand:jobs'] = () => candGate() || (S.candJob ? vJob(job(S.candJob)) : vJobs());
VIEWS['cand:apps'] = () => candGate() || vMyApps();
VIEWS['cand:profile'] = () => candGate() || vProfile();

/* ---------- start and import ---------- */
function vStart() {
  const n = S.reqs.length;
  return `<div class="start"><section class="start-l card" data-dropfile aria-labelledby="st-h"><div class="start-in"><span class="eyebrow">${esc(S.company.name)} careers</span><h1 id="st-h">Find your next role in banking and finance</h1><p class="lead">We read your profile once. After that you can apply to any of our ${n} open roles in one tap.</p>
  <div class="start-btns"><button class="btn primary lg" data-act="liStart">${ic('link')}Continue with LinkedIn</button><label class="btn lg filebtn">${ic('upload')}Upload your resume<input type="file" id="resume-file" accept=".pdf,.docx,.txt,.md,application/pdf" data-change="pickFile"></label></div>
  <p class="hint">PDF, DOCX or TXT, up to 5 MB. On a computer you can also drag a file onto this card.</p>
  <div class="start-alt"><button class="link" data-act="sampleResume">${ic('file')}Try it with a sample resume</button><button class="link" data-act="browse">${ic('search')}Browse all ${n} roles first</button></div>
  <ul class="trust"><li>${ic('shield')}<span>Licences are checked against what each role requires</span></li><li>${ic('user')}<span>Only ${esc(S.company.name)} recruiters see your profile</span></li></ul></div></section>
  <aside class="start-r card" aria-hidden="true"><div class="preview"><span class="pv-l">Example of what you get</span><div class="pv-top">${ring(92, 60)}<div><b>Strong fit</b><small>Relationship Manager, Mutual Funds</small></div></div><div class="pv-bars">${barRow('Role fit', '50%', 94)}${barRow('Credentials', '25%', 100)}${barRow('Experience', '15%', 100)}${barRow('Location', '10%', 100)}</div><div class="rb">${badge('ok', 'NISM Series V-A verified', 'check')}${badge('ok', 'AMFI ARN verified', 'check')}</div><div class="pv-why"><b>Why it matches</b><ul class="notes"><li class="ok">${ic('check')}<span>You are based in Pune</span></li><li class="ok">${ic('check')}<span>4 years covers the 2+ needed</span></li><li class="ok">${ic('check')}<span>The pay band covers your expected pay</span></li></ul></div></div></aside></div>`;
}
const vImport = () => `<div class="import card pad"><span class="ip-i lg">${ic('sparkles')}</span><h1>${esc(U.imp.title)}</h1><p class="lead">${esc(U.imp.sub)}</p><div id="impsteps">${stepper(U.imp.steps, U.imp.step)}</div></div>`;
async function runImport(o, loader) {
  U.imp = { ...o, step: 0 }; S.nav.cand = 'profile'; S.candJob = null; render(); window.scrollTo(0, 0);
  const iv = setInterval(() => { if (U.imp && U.imp.step < o.steps.length - 1) { U.imp.step++; const e = $('#impsteps'); if (e) e.innerHTML = stepper(o.steps, U.imp.step); } }, 600);
  let prof = null; try { prof = await loader(); } catch (e) { prof = null; }
  clearInterval(iv);
  if (prof) { const e = $('#impsteps'); if (e) e.innerHTML = stepper(o.steps, o.steps.length); await sleep(350); }
  U.imp = null;
  if (!prof) { render(); toast('We could not read that file. Try a PDF or DOCX, or use the LinkedIn option.'); return; }
  prof.source = prof._source || o.source; delete prof._source; prof.prefs = prof.prefs || { cities: prof.loc ? [prof.loc] : [], reloc: '', ctc: '', ectc: '', notice: '' }; prof.email = prof.email || ''; prof.phone = prof.phone || ''; S.profile = prof; S.cand.step = 'review'; S.fits = {}; S.nav.cand = 'profile'; render(); window.scrollTo(0, 0); say('Your profile is ready to review.');
}
async function importFile(f) {
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (f.size > 5 * 1024 * 1024) return toast('That file is over 5 MB. Try a smaller PDF.');
  if (ext === 'doc') return toast('Old .doc files are not supported. Save it as PDF or DOCX and try again.');
  if (!['pdf', 'docx', 'txt', 'md'].includes(ext)) return toast('Use a PDF, DOCX or TXT file.');
  const steps = ['Reading ' + f.name, 'Finding your experience', 'Spotting your licences', 'Building your profile'];
  runImport({ title: 'Reading your resume', sub: f.name, steps, source: { type: 'resume', label: 'Read from ' + f.name, sample: false } }, async () => {
    const ctx = JSON.stringify({ allowed_credentials: CREDS });
    if (ext === 'pdf') {
      const buf = await f.arrayBuffer();
      const r = await ai(SYS.resume, ctx, () => null, { file: { type: 'application/pdf', data: toB64(buf) }, check: j => { if (!j || (!j.name && !(j.experience || []).length)) throw new Error('empty'); return j; }, min: 2200 });
      if (r.ok) return normProfile(r.data);
      const s = SAMPLE_PROFILE(); s._source = { type: 'resume', label: 'Sample data. Reading ' + f.name + ' needs the AI service.', sample: true }; return s;
    }
    const text = ext === 'docx' ? await docxText(await f.arrayBuffer()) : await f.text();
    if (text.trim().length < 30) throw new Error('empty');
    const r = await ai(SYS.resume, JSON.stringify({ allowed_credentials: CREDS, resume: text.slice(0, 14000) }), () => parseResumeLocal(text), { check: j => { if (!j || (!j.name && !(j.experience || []).length)) throw new Error('empty'); return j; }, min: 2200 });
    const p = normProfile(r.data); if (!r.ok) p.check = r.data.check || [];
    return p;
  });
}
Object.assign(ACT, {
  liStart: () => { U.lastFocus = document.activeElement; openSheet({ kind: 'li' }); },
  liDemo: () => { U.sheet = null; runImport({ title: 'Importing from LinkedIn', sub: 'Demo with a sample profile', steps: ['Connecting (demo)', 'Reading your profile', 'Spotting your licences', 'Building your profile'], source: { type: 'linkedin', label: 'Sample LinkedIn profile (demo)', sample: true } }, async () => { await sleep(2000); return SAMPLE_PROFILE(); }); },
  pickFile: (d, el) => { const f = el.files && el.files[0]; el.value = ''; if (f) ACT.handleFile(f); },
  handleFile: f => { U.sheet = null; importFile(f); },
  sampleResume: () => { const f = SAMPLE_PROFILE(); runImport({ title: 'Reading your resume', sub: resumeFile(f) + ' (sample)', steps: ['Reading ' + resumeFile(f), 'Finding your experience', 'Spotting your licences', 'Building your profile'], source: { type: 'resume', label: 'Sample resume: ' + resumeFile(f), sample: true } }, async () => { await sleep(2000); return SAMPLE_PROFILE(); }); },
  sampleDl: () => { const f = SAMPLE_PROFILE(); downloadResume(profileAsApp(f)); toast('Sample resume downloaded'); },
  prefCity: d => { const pr = prefs(), i = pr.cities.indexOf(d.v); if (i < 0) pr.cities.push(d.v); else pr.cities.splice(i, 1); S.fits = {}; render(); },
  prefAddCity: () => { const el = $('#pf-city'), v = el && normCity(el.value.trim()); if (!v) { el && el.focus(); return; } const pr = prefs(); if (!pr.cities.includes(v)) pr.cities.push(v); S.fits = {}; render(); const n = $('#pf-city'); n && n.focus(); },
  jfSet: (d, el) => { jf()[d.k] = el.value; render(); },
  jfTog: d => { jf()[d.k] = !jf()[d.k]; render(); },
  jfClear: () => { U.jf = null; render(); },
  browse: () => { S.cand.browse = true; S.nav.cand = 'jobs'; render(); window.scrollTo(0, 0); },
  makeProfile: () => { S.cand.browse = false; S.candJob = null; S.nav.cand = 'jobs'; render(); window.scrollTo(0, 0); }
});
SHEETS.li = () => ({
  size: 'dialog', title: 'Import from LinkedIn', sub: 'Demo for this prototype',
  body: `<div class="stack-l"><div class="note info">${ic('info')}<span>This prototype cannot sign you in to LinkedIn. It loads a sample profile so you can try the rest of the flow.</span></div>
  <div><h3 class="sec-l">What a real import reads</h3><ul class="ul"><li>Your name, headline and city</li><li>Roles and dates</li><li>Skills and languages</li><li>Licences listed on your profile</li></ul></div>
  <div><h3 class="sec-l">Use your real profile today</h3><p>On LinkedIn open your profile, choose More, then Save to PDF. Upload that file and Credo reads it.</p></div></div>`,
  foot: `<label class="btn filebtn">${ic('upload')}Upload PDF<input type="file" accept=".pdf" data-change="pickFile"></label><button class="btn primary" data-act="liDemo" data-autofocus>Use a sample profile</button>`
});

/* ---------- profile ---------- */
const prefs = () => { const p = S.profile; p.prefs = p.prefs || { cities: [], reloc: '', ctc: '', ectc: '', notice: '' }; return p.prefs; };
const prefsOk = p => { const x = p.prefs || {}; return !!(x.cities && x.cities.length && x.reloc && x.ectc !== '' && x.ectc != null && x.notice !== '' && x.notice != null); };
const profileAsApp = p => ({ name: p.name, loc: p.loc, exp: p.exp, summary: p.summary, experience: p.experience, skills: p.skills, langs: p.langs, creds: p.creds, prefs: p.prefs, email: p.email || (p.name || 'candidate').toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@mail.example', phone: p.phone || '+91 98765 43210', p: { role: p.headline, org: ((p.experience || [])[0] || {}).company || '', edu: 'MBA Finance' } });
function prefsCard(p, pr, tried) {
  const cities = [...new Set([...(p.loc ? [p.loc] : []), ...S.reqs.map(r => r.loc), ...pr.cities])], need = k => tried && (k === 'cities' ? !pr.cities.length : pr[k] === '' || pr[k] == null);
  const err = (k, t) => need(k) ? `<div class="err" role="alert">${ic('alert')}${t}</div>` : '';
  return `<div class="card pad" id="prefs"><div class="row-s al-top"><div class="grow"><h2 class="fs-t">Your preferences</h2><p class="rm">Shared with the recruiter when you apply, so they do not have to ask you again.</p></div>${badge(prefsOk(p) ? 'ok' : 'warn', prefsOk(p) ? 'Complete' : 'Needed to apply', prefsOk(p) ? 'check' : 'alert')}</div>
  <div class="fld mt ${need('cities') ? 'need' : ''}"><span class="lbl" id="pc-l">Cities you would work in <span class="req" aria-hidden="true">*</span></span><div class="chips ${need('cities') ? 'need' : ''}" role="group" aria-labelledby="pc-l">${cities.map(c => `<button type="button" class="chip" data-act="prefCity" data-v="${esc(c)}" data-fk="pc-${esc(c)}" aria-pressed="${pr.cities.includes(c)}">${esc(c)}</button>`).join('')}</div><div class="qi mt"><input id="pf-city" list="cities" data-submit="prefAddCity" placeholder="Another city" aria-label="Add another city" autocomplete="off"><datalist id="cities">${CITIES.map(c => `<option value="${c}">`).join('')}</datalist><button class="btn small" data-act="prefAddCity">Add</button></div>${err('cities', 'Pick at least one city')}</div>
  <div class="grid2"><div class="fld ${need('reloc') ? 'need' : ''}"><label for="pf-reloc">Would you relocate? <span class="req" aria-hidden="true">*</span></label><select id="pf-reloc" data-bind="profile.prefs.reloc"><option value="">Choose one</option>${RELOC.map(o => `<option ${pr.reloc === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${err('reloc', 'Tell us if you can relocate')}</div>
  <div class="fld ${need('notice') ? 'need' : ''}"><label for="pf-notice">Notice period <span class="req" aria-hidden="true">*</span></label><select id="pf-notice" data-bind="profile.prefs.notice" data-num><option value="">Choose one</option>${NOTICES.map(([v, l]) => `<option value="${v}" ${pr.notice !== '' && Number(pr.notice) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>${err('notice', 'Add your notice period')}</div>
  <div class="fld"><label for="pf-ctc">Current pay, LPA <span class="rm">(optional)</span></label><input id="pf-ctc" type="number" inputmode="decimal" min="0" step="0.1" data-bind="profile.prefs.ctc" data-num value="${esc(pr.ctc)}" placeholder="e.g. 7.5"></div>
  <div class="fld ${need('ectc') ? 'need' : ''}"><label for="pf-ectc">Expected pay, LPA <span class="req" aria-hidden="true">*</span></label><input id="pf-ectc" type="number" inputmode="decimal" min="0" step="0.1" data-bind="profile.prefs.ectc" data-num value="${esc(pr.ectc)}" placeholder="e.g. 9">${err('ectc', 'Add the pay you expect')}</div></div></div>`;
}
const mark = k => S.profile.check && S.profile.check.includes(k) ? `<span class="mk warn">${ic('alert')}Please check</span>` : '';
function vProfile() {
  const p = S.profile, review = S.cand.step === 'review', src = p.source || {};
  const inp = (k, label, o = {}) => `<div class="fld"><div class="fld-h"><label for="pf-${k}">${label}</label>${mark(o.mk || k)}</div><input id="pf-${k}" data-bind="profile.${k}" value="${esc(p[k])}" ${o.num ? 'type="number" inputmode="numeric" min="0" data-num' : ''} autocomplete="${o.ac || 'off'}"></div>`;
  const held = p.creds.map(c => c.name); const pr = prefs(), tried = U.profTried;
  return (review ? `<div class="banner ai-edge">${ic('sparkles')}<div><b>Review your profile</b><p>${src.sample ? 'This is sample data so you can try the flow.' : 'Credo read your profile. Check the details, then continue.'} Anything marked "Please check" was unclear.</p>${src.sample ? '<button class="link" data-act="sampleDl">See the sample resume (PDF)</button>' : ''}</div></div>` : pageHead('Your profile', 'Build it once and use it for every role.')) +
    `<div class="stack">
  <div class="card pad"><div class="prof-h">${avatar(p.name || '?', 56)}<div class="grow"><div class="rt xl">${esc(p.name || 'Add your name')}</div><div class="rm">${esc(p.headline)}</div><div class="rb">${badge(src.sample ? 'warn' : 'info', src.label || 'Profile', src.type === 'linkedin' ? 'link' : 'file')}</div></div></div>
  <div class="grid2">${inp('name', 'Full name', { ac: 'name' })}${inp('headline', 'Headline')}${inp('loc', 'Current city', { mk: 'loc', ac: 'address-level2' })}${inp('exp', 'Years of experience', { num: true, mk: 'exp' })}${inp('email', 'Email', { ac: 'email' })}${inp('phone', 'Phone', { ac: 'tel' })}</div></div>
  ${prefsCard(p, pr, tried)}
  ${(p.experience || []).length ? `<div class="card pad"><h2 class="fs-t">Experience</h2><ol class="tl">${p.experience.map(e => `<li><span class="dot"></span><div><b>${esc(e.title)}</b><span class="rm">${esc(e.company)}${e.from ? ' · ' + esc(e.from) + (e.to ? ' to ' + esc(e.to) : '') : ''}</span>${e.desc ? `<p>${esc(e.desc)}</p>` : ''}</div></li>`).join('')}</ol></div>` : ''}
  <div class="card pad"><h2 class="fs-t">Skills and languages</h2><div class="chips">${(p.skills || []).map((s, i) => `<button class="tag" data-act="rmSkill" data-i="${i}" aria-label="Remove ${esc(s)}">${esc(s)}${ic('x')}</button>`).join('')}${(p.langs || []).map(s => `<span class="tag static">${esc(s)}</span>`).join('')}</div><div class="qi mt"><input id="skin" data-submit="addSkill" placeholder="Add a skill" aria-label="Add a skill"><button class="btn small" data-act="addSkill">Add</button></div></div>
  <div class="card pad"><h2 class="fs-t">Licences and certifications</h2><p class="rm mb">Roles that need a licence check these first. Add the number and date to get verified. The check is simulated in this prototype.</p>
  ${p.creds.map((x, i) => `<div class="cred-card"><div class="cc-h"><div class="grow"><b>${esc(x.name)}</b>${x.found ? `<span class="found">${ic('sparkles')}Found in your profile</span>` : ''}</div>${credBadge(x)}</div><details class="fold flat"><summary>${x.verified ? 'Details' : 'Add details to get verified'}</summary><div class="grid2 mt"><div class="fld"><label for="cn-${i}">Registration number</label><input id="cn-${i}" data-bind="profile.creds.${i}.no" value="${esc(x.no)}"></div><div class="fld"><label for="ce-${i}">Valid until</label><input id="ce-${i}" type="date" data-bind="profile.creds.${i}.exp" value="${esc(x.exp)}"></div></div><div class="row-a"><button class="btn small" data-act="verifyCred" data-v="${esc(x.name)}">Run simulated check</button><button class="btn small ghost" data-act="rmCred" data-v="${esc(x.name)}">Remove</button></div></details></div>`).join('') || '<p class="rm">No licences added yet.</p>'}
  <div class="lbl mt">Add a licence</div><div class="chips">${CREDS.filter(c => !held.includes(c)).map(c => `<button class="chip" data-act="addCred" data-v="${esc(c)}">${ic('plus')}${esc(c)}</button>`).join('')}</div></div>
  <div class="card pad"><label class="cb big"><input type="checkbox" data-bind="profile.open" ${p.open ? 'checked' : ''}><span><b>Open to being shortlisted for matching roles</b><small>Recruiters at ${esc(S.company.name)} can consider you for other roles that fit.</small></span></label></div>
  ${review ? '' : `<div class="card pad"><h2 class="fs-t">Update your profile</h2><div class="row-a"><button class="btn" data-act="liStart">${ic('link')}Import from LinkedIn</button><label class="btn filebtn">${ic('upload')}Upload a new resume<input type="file" accept=".pdf,.docx,.txt,.md,application/pdf" data-change="pickFile"></label></div></div>`}</div>
  ${review ? `<div class="sticky-cta"><button class="btn primary lg block" data-act="confirmProfile">Looks right, show me roles${ic('arrowR')}</button></div><div class="cta-spacer"></div>` : ''}`;
}
Object.assign(ACT, {
  confirmProfile: () => { if (!prefsOk(S.profile)) { U.profTried = true; render(); const b = $('.fld.need input, .fld.need select, .chips.need'); b && b.scrollIntoView({ block: 'center' }); say('Add your preferences so recruiters do not need to ask.'); toast('Add the highlighted preferences first'); return; } U.profTried = false; S.cand.step = 'ready'; S.nav.cand = 'jobs'; render(); window.scrollTo(0, 0); toast('Profile saved. Here are the roles that fit you.'); },
  addSkill: () => { const i = $('#skin'), v = i && i.value.trim(); if (!v) { i && i.focus(); return; } S.profile.skills.push(v); S.fits = {}; render(); const n = $('#skin'); n && n.focus(); },
  rmSkill: d => { S.profile.skills.splice(Number(d.i), 1); S.fits = {}; render(); },
  addCred: d => { S.profile.creds.push(dc(d.v)); S.fits = {}; render(); },
  rmCred: d => { S.profile.creds = S.profile.creds.filter(c => c.name !== d.v); S.fits = {}; render(); },
  verifyCred: d => { const x = S.profile.creds.find(c => c.name === d.v); if (!x.no || !x.exp) { toast('Enter the registration number and the valid until date first'); return; } x.verified = true; S.fits = {}; render(); toast(credState(x) === 'expired' ? d.v + ' has expired' : 'Simulated check passed for ' + d.v + '. No registry was called.'); }
});
{ const o = onBound; onBound = function (path, el) { const m = /^profile\.creds\.(\d+)\.(no|exp)$/.exec(path); if (m) S.profile.creds[m[1]].verified = false; o(path, el); }; }

/* ---------- jobs ---------- */
const quickDims = (r, p) => dims({ exp: p.exp === '' ? 0 : p.exp, loc: p.loc, creds: p.creds, fit: quickFit(r, p) }, r);
function roleStatus(r, p) {
  if (mine().some(a => a.reqId === r.id)) return badge('info', 'Applied', 'check');
  if (!(r.creds || []).length) return badge('neutral', 'No licence needed');
  if (!p) return badge('neutral', 'Needs ' + plural(r.creds.length, 'licence'), 'award');
  const k = credCheck(r, p.creds);
  if (k.clear) return badge('ok', r.creds.length > 1 ? 'You hold the required licences' : 'You hold the required licence', 'check');
  return badge('bad', 'Add ' + [...k.missing, ...k.expired][0] + ' to be eligible', 'alert');
}
const jf = () => U.jf || (U.jf = { q: '', city: '', func: '', held: false, pay: false });
const jfActive = () => { const f = jf(); return !!(f.q || f.city || f.func || f.held || f.pay); };
function jobFilter(list, p) {
  const f = jf(), toks = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(r => {
    if (f.city && r.loc !== f.city) return false;
    if (f.func && r.func !== f.func) return false;
    if (f.held && p && !credCheck(r, p.creds).clear) return false;
    if (f.pay && p && p.prefs) { const x = payFit(p.prefs.ectc, r.band); if (x && x.k === 'above') return false; }
    const h = (r.title + ' ' + r.loc + ' ' + r.func + ' ' + (r.creds || []).join(' ') + ' ' + (r.work || '')).toLowerCase();
    return toks.every(t => h.includes(t));
  });
}
function jobCard(r, p, m, big) {
  return `<article class="jc card ${big ? 'jc-big' : ''}"><button class="jc-main" data-act="openJob" data-id="${r.id}" aria-label="Open ${esc(r.title)}"><div class="grow"><div class="rt">${esc(r.title)}</div><div class="rm">${esc(S.company.name)} · ${esc(r.loc)} · ${esc(r.work || 'On-site')}</div>
  <div class="jc-meta">${factLine('wallet', r.band)}${factLine('briefcase', r.minExp ? r.minExp + '+ years' : 'Freshers welcome')}${factLine('users', plural(Number(r.heads || 1), 'opening'))}${factLine('clock', 'Posted ' + (daysSince(r.publishedAt) ? plural(daysSince(r.publishedAt), 'day') + ' ago' : 'today'))}</div>
  <div class="rb">${roleStatus(r, p)}</div></div>${m ? `<div class="mt-c">${ring(m.score, 52)}<small>match</small></div>` : ic('chevR', 'chev')}</button>
  ${m && (m.why.length || m.gaps.length) ? `<div class="jc-why"><div class="lbl">${m.score >= 75 ? 'Why this fits you' : 'How this lines up'}</div><ul class="notes">${m.why.slice(0, big ? 3 : 2).map(x => `<li class="ok">${ic('check')}<span>${esc(x)}</span></li>`).join('')}${m.gaps.slice(0, 1).map(x => `<li class="warn">${ic('alert')}<span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}</article>`;
}
function vJobs() {
  const p = S.profile, f = jf(), all = S.reqs, cities = [...new Set(all.map(r => r.loc))].sort();
  const sc = r => p ? matchJob(p, r) : null, scored = all.map(r => ({ r, m: sc(r) })).sort((x, y) => p ? y.m.score - x.m.score : new Date(y.r.publishedAt) - new Date(x.r.publishedAt));
  const keep = new Set(jobFilter(all, p).map(r => r.id)), list = scored.filter(x => keep.has(x.r.id)), act = jfActive();
  const best = p && !act ? list.filter(x => x.m.score >= 62 && !mine().some(a => a.reqId === x.r.id)).slice(0, 4) : [], bestIds = new Set(best.map(x => x.r.id)), rest = list.filter(x => !bestIds.has(x.r.id));
  const sel = (k, label, opts) => `<div class="jf-s"><label class="sr" for="jf-${k}">${label}</label><select id="jf-${k}" data-change="jfSet" data-k="${k}"><option value="">${label}</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${f[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
  return pageHead('Open roles', plural(all.length, 'role') + ' at ' + esc(S.company.name) + (p ? '. Match scores use your profile and preferences.' : '. Add your profile to see how you match.')) +
    (!p ? `<div class="banner ai-edge">${ic('sparkles')}<div class="grow"><b>See which roles match you, and why</b><p>Upload a resume or use a sample one. Credo then ranks every role for you and you can filter by what you hold.</p></div><div class="banner-a"><button class="btn primary small" data-act="makeProfile">Get started</button><button class="btn small" data-act="sampleResume">Sample resume</button></div></div>` : '') +
    `<div class="jf card pad" role="search" aria-label="Filter roles"><div class="search"><label class="sr" for="jf-q">Search roles</label>${ic('search')}<input id="jf-q" data-bind="U.jf.q" value="${esc(f.q)}" placeholder="Role, city or licence" autocomplete="off"></div>
  <div class="jf-r">${sel('city', 'All cities', cities.map(c => [c, c + ' (' + all.filter(r => r.loc === c).length + ')']))}${sel('func', 'All functions', FUNCS.map(c => [c, c]))}${p ? `<button type="button" class="chip" data-act="jfTog" data-k="held" aria-pressed="${f.held}">${ic('shield')}Licences I hold</button><button type="button" class="chip" data-act="jfTog" data-k="pay" aria-pressed="${f.pay}">${ic('wallet')}Fits my pay</button>` : ''}${act ? `<button class="link" data-act="jfClear">Clear filters</button>` : ''}</div></div>
  ${best.length ? `<div class="sec-h"><h2>Best matches for you</h2><span class="prog">Based on your profile and preferences</span></div><div class="jgrid">${best.map(x => jobCard(x.r, p, x.m, true)).join('')}</div>` : ''}
  <div class="sec-h"><h2>${best.length ? 'Other open roles' : act ? plural(list.length, 'role') + ' found' : 'All open roles'}</h2><span class="prog">${best.length ? rest.length + ' more' : p ? 'Best match first' : 'Newest first'}</span></div>
  ${rest.length ? `<div class="jgrid">${rest.map(x => jobCard(x.r, p, x.m)).join('')}</div>` : `<div class="card">${emptyState('search', 'No roles match these filters', 'Try another city or clear the filters to see all ' + all.length + ' roles.', '<button class="btn" data-act="jfClear">Clear filters</button>')}</div>`}`;
}
function ensureFit(id) { if (!S.fits[id] && !U.fitLoading[id]) { U.fitLoading[id] = true; setTimeout(() => runFit(id), 0); } }
async function runFit(id) {
  const r = job(id), p = S.profile; if (!r || !p) { U.fitLoading[id] = false; return; }
  const cr = p.creds.map(x => ({ name: x.name, status: credState(x), valid_till: x.exp || null }));
  const res = await ai(SYS.score, { job: { title: r.title, city: r.loc, must_have: r.must, nice_to_have: r.nice, required_credentials: r.creds }, company: S.company, candidate: { name: p.name, headline: p.headline, years: p.exp, city: p.loc, credentials: cr, summary: p.summary, skills: p.skills, experience: p.experience } }, () => scoreLocal(r, p), { min: 1200 });
  const d = res.data; U.fitLoading[id] = false;
  S.fits[id] = { fit: Math.max(0, Math.min(100, Math.round(Number(d.role_fit) || 0))), reasons: (d.reasons || []).map(noDash), gaps: (d.gaps || []).map(noDash), company_fit: d.company_fit || {}, fresh: true };
  render();
}
function prefLines(r, p) {
  const m = matchJob(p, r), pf = p.prefs || {}, L = [];
  L.push(m.here ? ['ok', 'check', 'You are based in ' + r.loc] : m.pref ? ['ok', 'check', r.loc + ' is one of your preferred cities'] : /open|support/i.test(pf.reloc || '') ? ['info', 'info', 'Outside your cities, but you are open to relocating'] : ['warn', 'alert', 'The role is in ' + r.loc + (pf.reloc ? '. You prefer not to relocate.' : '.')]);
  if (m.pay) L.push(m.pay.k === 'above' ? ['warn', 'alert', 'Your expected ' + lpa(pf.ectc) + ' is ' + m.pay.by + ' LPA above the ' + r.band + ' band'] : ['ok', 'check', 'The ' + r.band + ' band covers your expected ' + lpa(pf.ectc)]);
  return `<div><div class="lbl">Location and pay</div><ul class="notes">${L.map(([k, i, t]) => `<li class="${k}">${ic(i)}<span>${esc(t)}</span></li>`).join('')}</ul></div>`;
}
function fitCard(r, f) {
  const p = S.profile;
  if (!p) return `<div class="card pad fit"><h2 class="fs-t">Your match</h2><p class="rm mb">Import LinkedIn or upload a resume to see how you match this role.</p><button class="btn primary block" data-act="makeProfile">Get started</button></div>`;
  if (!f) return `<div class="card pad fit"><div class="fit-h">${spin()}<div><b>Reading your profile against the role</b><small>This takes a few seconds</small></div></div>${skel(3)}</div>`;
  const d = dims({ exp: p.exp === '' ? 0 : p.exp, loc: p.loc, creds: p.creds, fit: f.fit }, r), cf = f.company_fit || {}, fresh = f.fresh; f.fresh = false;
  const close = [...issueText(d.k).filter(t => !t.includes('not verified')), ...(f.gaps || [])];
  return `<div class="card pad fit"><div class="fit-h">${ring(d.comp, 76, fresh)}<div><div class="verdict ${tone(d.comp)}">${verdict(d.comp)}</div><small>Your match for this role</small></div></div>
  ${d.gated ? `<div class="note bad">${ic('alert')}<span>${esc([...d.k.missing.map(n => 'You need ' + n + ' for this role'), ...d.k.expired.map(n => n + ' has expired and needs renewal')].join('. '))}. Your score is held at 60 until this is closed. You can still apply.</span></div>` : ''}
  ${bars(d)}
  <div class="grid2 gap"><div><div class="lbl">What works</div><ul class="ul tight">${(f.reasons || []).map(t => `<li>${esc(t)}</li>`).join('') || '<li>Nothing noted</li>'}</ul></div><div><div class="lbl">What to close</div><ul class="ul tight">${close.map(t => `<li>${esc(t)}</li>`).join('') || '<li>No gaps found</li>'}</ul></div></div>
  ${prefLines(r, p)}
  <div class="cfit"><div class="lbl">Company fit: ${esc(cf.verdict || 'Unclear')}</div><p>${esc(cf.reason || '')}</p></div>${U.ai === 'sample' ? '<p class="hint">Sample mode: scores use built-in rules instead of the AI model.</p>' : ''}</div>`;
}
function vJob(r) {
  const p = S.profile, did = mine().find(a => a.reqId === r.id), f = S.fits[r.id]; if (p) ensureFit(r.id);
  const cta = did ? `<button class="btn primary lg block" data-act="nav" data-v="apps">View your application</button>` : p ? `<button class="btn primary lg block" data-act="applyOpen" data-id="${r.id}">Apply to this role</button>` : `<button class="btn primary lg block" data-act="makeProfile">Create a profile to apply</button>`;
  const k = p ? credCheck(r, p.creds) : null;
  return backLink('jobBack', 'All roles') + `<div class="job-grid"><div class="job-main">${pageHead(esc(r.title), esc(S.company.name) + ' · ' + esc(r.loc) + ' · ' + esc(r.band) + ' · ' + esc(r.work || 'On-site') + ' · ' + plural(Number(r.heads || 1), 'opening'))}
  <div class="card pad stack-l"><div><h2 class="fs-t">About the role</h2><p>${esc(r.summary)}</p></div><div><div class="lbl">Must have</div><ul class="ul">${r.must.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><div class="lbl">Nice to have</div><ul class="ul">${r.nice.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
  ${(r.creds || []).length ? `<div class="card pad"><h2 class="fs-t">Licences this role needs</h2><div class="creds">${r.creds.map(n => { const c = p && p.creds.find(x => x.name === n); return `<div class="cred-r"><div class="grow"><b>${esc(n)}</b></div>${p ? credBadge(c, n) : badge('neutral', 'Required', 'award')}</div>`; }).join('')}</div><p class="hint">${k ? (k.clear ? 'You hold every required licence.' : 'Add what is missing in your profile. You can still apply, and a recruiter reviews every application.') : 'Add your profile to see which you already hold.'}</p></div>` : ''}
  <div class="card pad"><h2 class="fs-t">About ${esc(S.company.name)}</h2><p>${esc(S.company.about)}</p><div class="lbl mt">How we work</div><p>${esc(S.company.culture)}</p></div></div>
  <aside class="job-aside">${fitCard(r, f)}<div class="cta-inline">${cta}</div></aside></div><div class="cta-spacer"></div><div class="sticky-cta">${cta}</div>`;
}
Object.assign(ACT, {
  openJob: d => { S.candJob = d.id; render(); window.scrollTo(0, 0); },
  jobBack: () => { S.candJob = null; render(); window.scrollTo(0, 0); },
  applyOpen: d => { U.lastFocus = document.activeElement; openSheet({ kind: 'apply', id: d.id }); },
  submitApply: d => {
    const p = S.profile, f = S.fits[d.id], r = job(d.id); if (!p || !r) return;
    const a = { id: uid('a'), reqId: d.id, me: true, name: p.name || 'You', exp: Number(p.exp) || 0, loc: p.loc || 'Not stated', creds: p.creds.map(k => ({ ...k })), fit: f ? f.fit : quickFit(r, p), reasons: f ? f.reasons : [], gaps: f ? f.gaps : [], stage: 'Applied', stageAt: new Date().toISOString(), source: 'Careers site', email: p.email || '', phone: p.phone || '', p: { role: p.headline || '', org: ((p.experience || [])[0] || {}).company || '', edu: '', ctc: (p.prefs || {}).ctc, ectc: (p.prefs || {}).ectc, notice: (p.prefs || {}).notice, cities: [...((p.prefs || {}).cities || [])], reloc: (p.prefs || {}).reloc, langs: [...(p.langs || [])] }, skills: [...(p.skills || [])], summary: p.summary || '', experience: (p.experience || []).map(e => ({ ...e })), log: [] };
    logEv(a, 'Applied through Credo with a composite score of ' + dims(a, r).comp, 'Candidate'); S.apps.push(a); U.sheet = { kind: 'applied', id: d.id }; render();
  }
});
SHEETS.apply = sh => {
  const r = job(sh.id), p = S.profile; if (!r || !p) return null; const f = S.fits[sh.id], d = dims({ exp: p.exp === '' ? 0 : p.exp, loc: p.loc, creds: p.creds, fit: f ? f.fit : quickFit(r, p) }, r);
  return {
    size: 'dialog', title: 'Apply to ' + esc(r.title), sub: esc(S.company.name) + ' · ' + esc(r.loc),
    body: `<div class="stack-l"><div class="apply-s">${ring(d.comp, 56)}<div><b>${verdict(d.comp)}</b><small>Your match for this role</small></div></div>${d.gated ? `<div class="note warn">${ic('alert')}<span>Your score is held at 60 because ${esc(issueText(d.k).filter(t => !t.includes('not verified') && !t.includes('expires'))[0] || 'a licence is missing')}. You can still apply. A recruiter reviews every application.</span></div>` : ''}
    <div><h3 class="sec-l">What ${esc(S.company.name)} will see</h3><ul class="ul"><li>${esc(p.name)}, ${esc(p.headline || 'candidate')}</li><li>${p.exp !== '' ? yrs(p.exp) + ' of experience' : 'Experience'} in ${esc(p.loc || 'your city')}</li><li>${p.creds.length ? esc(p.creds.map(c => c.name).join(', ')) : 'No licences listed'}</li><li>Your match breakdown</li></ul></div>${prefsOk(p) ? `<div><h3 class="sec-l">Your preferences, shared so nobody has to ask</h3><dl class="kv kv2"><div><dt>Cities</dt><dd>${esc(p.prefs.cities.join(', '))}</dd></div><div><dt>Relocation</dt><dd>${esc(p.prefs.reloc)}</dd></div><div><dt>Expected pay</dt><dd>${lpa(p.prefs.ectc)}${p.prefs.ctc !== '' && p.prefs.ctc != null ? ' <span class="rm">(now ' + lpa(p.prefs.ctc) + ')</span>' : ''}</dd></div><div><dt>Notice period</dt><dd>${esc(noticeText(p.prefs.notice))}</dd></div></dl></div>` : `<div class="note warn">${ic('alert')}<span>Add your preferences first so the recruiter has them upfront.</span></div>`}</div>`,
    foot: `<button class="btn" data-act="closeSheet">Cancel</button><button class="btn primary" data-act="submitApply" data-id="${r.id}" data-autofocus>${ic('send')}Submit application</button>`
  };
};
SHEETS.applied = sh => {
  const r = job(sh.id); if (!r) return null;
  return {
    size: 'dialog', title: 'Application sent', sub: esc(r.title),
    body: `<div class="sent sm"><span class="sent-i">${ic('check')}</span><p class="lead">A recruiter at ${esc(S.company.name)} will review your application. You can follow it under Applications.</p><ol class="next-steps"><li class="done"><span>${ic('check')}</span><div><b>Applied</b><small>Just now</small></div></li><li><span>2</span><div><b>Recruiter review</b><small>Credo has already ranked you.</small></div></li><li><span>3</span><div><b>Shortlist and interview</b><small>You will see each step here.</small></div></li></ol></div>`,
    foot: `<button class="btn" data-act="applyDone" data-v="jobs">Keep browsing</button><button class="btn primary" data-act="applyDone" data-v="apps" data-autofocus>View application</button>`
  };
};
ACT.applyDone = d => { U.sheet = null; S.candJob = null; S.nav.cand = d.v; render(); window.scrollTo(0, 0); };

/* ---------- applications ---------- */
function vMyApps() {
  const list = mine();
  return pageHead('Applications', 'Where each application stands.') + (list.length ? `<div class="stack">${list.map(a => {
    const r = job(a.reqId), d = dims(a, r);
    const next = { Applied: 'A recruiter is reviewing your application.', Shortlisted: 'You are on the shortlist. The hiring manager is reviewing.', Interview: a.slot ? 'Interview on ' + a.slot + '.' : a.slotOffered ? 'Pick a time from the slots we sent.' : 'Interview stage. A time will be shared soon.', Offer: 'An offer is being prepared.', Onboarding: 'Welcome aboard. Onboarding steps are in progress.' }[a.stage];
    return `<article class="card pad"><div class="row-s"><div class="grow"><div class="rt">${esc(r.title)}</div><div class="rm">${esc(S.company.name)} · ${esc(r.loc)}</div></div>${ring(d.comp, 48)}</div>${trackHtml(a)}<p class="mt">${esc(next)}</p></article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('inbox', 'No applications yet', 'Pick a role that fits and apply in one tap.', '<button class="btn primary" data-act="nav" data-v="jobs">Browse roles</button>')}</div>`);
}

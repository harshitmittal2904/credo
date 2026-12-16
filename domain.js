'use strict';
/* =====================================================================
   Credo Hiring: domain layer
   Constants, scoring and credential gates (enforced in code), seed data,
   state, the AI client and its deterministic offline fallbacks.
   ===================================================================== */

/* ---------- utilities ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 864e5;
const addDays = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const ago = (d, h = 0) => new Date(Date.now() - d * DAY - h * 36e5).toISOString();
const daysLeft = d => Math.ceil((new Date(d + 'T23:59:59') - Date.now()) / DAY);
const daysSince = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / DAY));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const plural = (n, w, p) => n + ' ' + (n === 1 ? w : (p || w + 's'));
const first = n => String(n || '').split(' ')[0];
const noDash = s => String(s ?? '').replace(/\s*[—–]\s*/g, ', ');
const timeAgo = iso => { const d = daysSince(iso); if (d >= 1) return plural(d, 'day') + ' ago'; const h = Math.floor((Date.now() - new Date(iso)) / 36e5); return h >= 1 ? plural(h, 'hour') + ' ago' : 'just now'; };
const fmtDate = iso => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const slotLabel = (n, t) => new Date(Date.now() + n * DAY).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + t;

/* ---------- domain constants ---------- */
const CREDS = ['NISM Series V-A', 'NISM Series X-A', 'NISM Series X-B', 'AMFI ARN', 'IRDAI POSP', 'IIBF JAIIB', 'IIBF CAIIB', 'CFA', 'FRM', 'CAMS'];
const ALIAS = { 'NISM Series V-A': /nism.{0,14}\bv[\s-]?a\b/i, 'NISM Series X-A': /nism.{0,14}\bx[\s-]?a\b/i, 'NISM Series X-B': /nism.{0,14}\bx[\s-]?b\b/i, 'AMFI ARN': /\bamfi\b|\barn\b/i, 'IRDAI POSP': /\bposp\b|\birdai\b/i, 'IIBF JAIIB': /\bjaiib\b/i, 'IIBF CAIIB': /\bcaiib\b/i, 'CFA': /\bcfa\b/i, 'FRM': /\bfrm\b/i, 'CAMS': /\bcams\b/i };
const CITIES = ['Mumbai', 'Pune', 'Delhi', 'Gurugram', 'Noida', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Lucknow', 'Nagpur', 'Thane', 'Ahmedabad', 'Jaipur', 'Indore', 'Kochi', 'Chandigarh', 'Coimbatore', 'Bhopal', 'Patna', 'Surat', 'Vadodara', 'Kanpur'];
const CITY_ALIAS = { Bangalore: 'Bengaluru', Gurgaon: 'Gurugram', Bombay: 'Mumbai', Calcutta: 'Kolkata', Madras: 'Chennai' };
const FUNCS = ['Sales and Relationship', 'Collections', 'Credit and Underwriting', 'Compliance and Risk'];
const FLAGS = ['Frequent job changes', 'No audit or compliance exposure', 'Target-only selling, no advice', 'Employment gap over 12 months'];
const NEEDS = ['Within 30 days', 'Within 60 days', 'This quarter'];
const STAGES = ['Applied', 'Shortlisted', 'Interview', 'Offer', 'Onboarding'];
const MAXSL = 5;
const LANGS = ['Hindi', 'English', 'Marathi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Gujarati', 'Malayalam', 'Punjabi', 'Odia'];
const EXAMPLES = [
  'I need 3 relationship managers for mutual funds in Pune. 2+ years in wealth, must hold NISM V-A and AMFI ARN. Budget 7 to 10 LPA, need them within 30 days.',
  'Hiring 6 collections executives for two-wheeler loans in Lucknow. 1+ years in field collections. Bring 90+ DPD accounts under 12% in two quarters. Avoid frequent job changes.',
  'Looking for an SME credit underwriter, 4 years minimum, JAIIB preferred. Up to 13 LPA. Ideally this quarter.'
];

/* ---------- sources, preferences, org directory (prototype data) ---------- */
const SOURCES = {
  'Careers site': { k: 'self', t: 'Self-applied', i: 'user' },
  'LinkedIn': { k: 'board', t: 'LinkedIn', i: 'link' },
  'Indeed': { k: 'board', t: 'Indeed', i: 'link' },
  'Naukri': { k: 'board', t: 'Naukri', i: 'link' },
  'Referral': { k: 'ref', t: 'Referral', i: 'users' },
  'Partner': { k: 'partner', t: 'Partner', i: 'briefcase' }
};
const SRC_KIND = { self: 'Applied directly on your careers site', board: 'Came in through a job board integration', ref: 'Referred by an employee', partner: 'Submitted by a staffing partner' };
const srcOf = a => { const s = SOURCES[a.source] || SOURCES[String(a.source || '').replace(/\s*\(sample\)/i, '')] || SOURCES[a.source === 'Direct' ? 'Careers site' : ''] || SOURCES['Careers site']; const name = Object.keys(SOURCES).find(k => SOURCES[k] === s); return { ...s, name, by: a.srcBy || '', label: s.k === 'board' ? s.t : s.k === 'partner' ? 'Partner' + (a.srcBy ? ': ' + a.srcBy : '') : s.k === 'ref' ? 'Referral' : s.t }; };
const RELOC = ['Local, no move', 'Open to relocate', 'Open with support', 'Not open to relocate'];
const NOTICES = [[0, 'Immediate'], [15, '15 days'], [30, '30 days'], [45, '45 days'], [60, '60 days'], [90, '90 days']];
const noticeText = d => d === '' || d == null ? '' : Number(d) === 0 ? 'Immediate joiner' : Number(d) + ' days notice';
const WORKS = ['On-site', 'Hybrid', 'Field'];
const lpa = n => (Math.round(Number(n) * 10) / 10) + ' LPA';
function bandRange(b) {
  const s = String(b || ''), r = s.match(/(\d+(?:\.\d+)?)\s*to\s*(\d+(?:\.\d+)?)/i);
  if (r) return [+r[1], +r[2]];
  const u = s.match(/up\s*to\s*(\d+(?:\.\d+)?)/i); if (u) return [0, +u[1]];
  const o = s.match(/(\d+(?:\.\d+)?)\s*lpa/i); return o ? [+o[1], +o[1]] : null;
}
function payFit(x, band) {
  const r = bandRange(band); if (x === '' || x == null || isNaN(Number(x)) || !r) return null;
  x = Number(x);
  if (x > r[1]) return { k: 'above', by: Math.round((x - r[1]) * 10) / 10 };
  return { k: x < r[0] ? 'below' : 'within', by: 0 };
}
const HMS = { 'Rakesh Menon': { role: 'Regional Business Head', region: 'West and Central' }, 'Aditi Verma': { role: 'Regional Business Head', region: 'North' }, 'Sunil Iyer': { role: 'Regional Business Head', region: 'South' } };
const ORG = {
  exec: ['Anita Rao', 'Chief Business Officer'],
  heads: { 'Sales and Relationship': ['Kavita Joshi', 'Head of Distribution'], 'Collections': ['Amit Bhatt', 'Head of Collections'], 'Credit and Underwriting': ['Farah Contractor', 'Chief Credit Officer'], 'Compliance and Risk': ['Vivek Anand', 'Chief Risk Officer'] },
  team: {
    'Sales and Relationship': [['Suresh Pillai', 'Senior Relationship Manager'], ['Neelam Bhatt', 'Relationship Manager'], ['Tarun Kale', 'Relationship Manager']],
    'Collections': [['Imtiyaz Khan', 'Collections Team Lead'], ['Deepa Nair', 'Collections Executive'], ['Ravi Teja', 'Collections Executive']],
    'Credit and Underwriting': [['Meghna Shah', 'Senior Underwriter'], ['Piyush Goel', 'Underwriter'], ['Kabir Sethi', 'Credit Analyst']],
    'Compliance and Risk': [['Anjali Rao', 'Compliance Lead'], ['Sameer Khan', 'Risk Analyst'], ['Latha Iyer', 'Compliance Analyst']]
  },
  size: { 'Sales and Relationship': 14, 'Collections': 22, 'Credit and Underwriting': 9, 'Compliance and Risk': 6 }
};
function orgFor(x) {
  const by = x.by || x.hm || 'Rakesh Menon', h = HMS[by] || HMS['Rakesh Menon'], hd = ORG.heads[x.func] || ORG.heads['Sales and Relationship'];
  return {
    chain: [{ n: ORG.exec[0], r: ORG.exec[1] }, { n: hd[0], r: hd[1] }, { n: by, r: h.role + ', ' + h.region, hm: true }],
    team: (ORG.team[x.func] || ORG.team['Sales and Relationship']).map(([n, r]) => ({ n, r })),
    open: { t: x.title, heads: Number(x.heads) || 1 }, size: ORG.size[x.func] || 10, unit: x.func, loc: x.loc
  };
}

/* ---------- placeholder resume (a real, openable PDF built in the browser) ---------- */
function pdfBlob(lines) {
  const clean = s => String(s).replace(/[^\x20-\x7E]/g, '-').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  let y = 800, s = '';
  lines.forEach(l => {
    const o = typeof l === 'string' ? { t: l } : l, size = o.s || 10.5, lead = o.gap != null ? o.gap : size + 5;
    if (o.t === '') { y -= o.gap || 8; return; }
    if (y < 60) return;
    const words = clean(o.t).split(' '), max = Math.floor(98 * 10.5 / size); let line = '';
    const out = []; words.forEach(w => { if ((line + ' ' + w).trim().length > max) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }); out.push(line);
    out.forEach(t => { s += 'BT /' + (o.b ? 'F2' : 'F1') + ' ' + size + ' Tf 50 ' + y + ' Td (' + t + ') Tj ET\n'; y -= lead; });
  });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + 'endstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  let out = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = out.length;
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF';
  return new Blob([out], { type: 'application/pdf' });
}
const resumeFile = a => String(a.name || 'Candidate').replace(/[^A-Za-z ]/g, '').trim().replace(/\s+/g, '_') + '_Resume.pdf';
const resumeKb = a => 118 + (String(a.name || '').length * 13) % 96;
function resumeLines(a) {
  const p = a.p || {}, r = a.reqId ? job(a.reqId) : null, cr = (a.creds || []).filter(c => c.name);
  const L = [{ t: a.name, s: 22, b: 1, gap: 26 }, { t: (p.role || a.headline || 'Candidate') + (p.org ? ', ' + p.org : ''), s: 12, gap: 17 }, { t: [a.loc, a.email, a.phone].filter(Boolean).join('  |  '), s: 10, gap: 16 }, ''];
  L.push({ t: 'SUMMARY', s: 11, b: 1, gap: 16 }, { t: (a.summary || (a.reasons || []).join('. ')) + '.' }, '');
  L.push({ t: 'EXPERIENCE', s: 11, b: 1, gap: 16 }, { t: (a.exp !== '' && a.exp != null ? a.exp + ' years in BFSI. ' : '') + (p.role ? 'Currently ' + p.role + ' at ' + p.org + '.' : '') });
  (a.experience || []).forEach(e => L.push({ t: e.title + ', ' + e.company + ' (' + e.from + ' to ' + e.to + ')', b: 1 }, { t: e.desc }));
  L.push('');
  if (cr.length) { L.push({ t: 'CREDENTIALS', s: 11, b: 1, gap: 16 }); cr.forEach(c => L.push({ t: c.name + (c.no ? ', registration ' + c.no : '') + (c.exp ? ', valid till ' + c.exp : '') + (c.verified ? ' (verified on Credo)' : ' (self-declared)') })); L.push(''); }
  if (p.edu) L.push({ t: 'EDUCATION', s: 11, b: 1, gap: 16 }, { t: p.edu }, '');
  const sk = a.skills && a.skills.length ? a.skills : null; if (sk) L.push({ t: 'SKILLS', s: 11, b: 1, gap: 16 }, { t: sk.join(', ') }, '');
  const lg = a.langs || p.langs; if (lg && lg.length) L.push({ t: 'LANGUAGES', s: 11, b: 1, gap: 16 }, { t: lg.join(', ') }, '');
  const pf = a.prefs || (p.ctc != null ? { cities: p.cities, reloc: p.reloc, ctc: p.ctc, ectc: p.ectc, notice: p.notice } : null);
  if (pf) L.push({ t: 'PREFERENCES', s: 11, b: 1, gap: 16 }, { t: 'Preferred cities: ' + ((pf.cities || []).join(', ') || 'Not given') + '. Relocation: ' + (pf.reloc || 'Not given') + '. Current pay: ' + (pf.ctc !== '' && pf.ctc != null ? lpa(pf.ctc) : 'Not shared') + '. Expected: ' + (pf.ectc !== '' && pf.ectc != null ? lpa(pf.ectc) : 'Not given') + '. ' + (noticeText(pf.notice) || '') + '.' });
  L.push('', { t: 'Sample resume generated by the Credo Hiring prototype' + (r ? ' for ' + r.title : '') + '. In production this is the file the candidate uploaded.', s: 8.5, gap: 12 });
  return L;
}
function downloadResume(a) {
  const url = URL.createObjectURL(pdfBlob(resumeLines(a))), el = document.createElement('a');
  el.href = url; el.download = resumeFile(a); document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- credential rules and scoring (never delegated to a model) ---------- */
function credState(c) { if (!c.verified) return 'declared'; if (!c.exp) return 'verified'; const d = daysLeft(c.exp); return d < 0 ? 'expired' : d <= 90 ? 'expiring' : 'verified'; }
function credCheck(req, creds) {
  const o = { missing: [], expired: [], expiring: [], unverified: [] };
  (req.creds || []).forEach(n => {
    const c = creds.find(x => x.name === n);
    if (!c) return o.missing.push(n);
    const s = credState(c);
    if (s === 'expired') o.expired.push(n);
    else if (s === 'expiring') o.expiring.push({ n, d: daysLeft(c.exp) });
    else if (s === 'declared') o.unverified.push(n);
  });
  o.clear = !o.missing.length && !o.expired.length;
  o.issues = o.missing.length + o.expired.length + o.expiring.length + o.unverified.length;
  return o;
}
const CP = { verified: 100, expiring: 85, declared: 60, expired: 20 };
function dims(a, r) {
  const need = r.creds || [];
  const cred = need.length ? Math.round(need.reduce((s, n) => { const c = a.creds.find(x => x.name === n); return s + (c ? CP[credState(c)] : 0); }, 0) / need.length) : 100;
  const exp = r.minExp ? Math.min(100, Math.round(Number(a.exp) / r.minExp * 100)) : 100;
  const loc = a.loc && a.loc.toLowerCase() === (r.loc || '').toLowerCase() ? 100 : 50;
  const fit = Math.max(0, Math.min(100, Math.round(Number(a.fit) || 0)));
  const k = credCheck(r, a.creds);
  let comp = Math.round(fit * .5 + cred * .25 + exp * .15 + loc * .1);
  const gated = !k.clear;
  if (gated) comp = Math.min(comp, 60);
  return { fit, cred, exp, loc, comp, gated, k };
}
const WEIGHTS = [['fit', 'Role fit', '50%'], ['cred', 'Credentials', '25%'], ['exp', 'Experience', '15%'], ['loc', 'Location', '10%']];
const verdict = s => s >= 75 ? 'Strong fit' : s >= 55 ? 'Possible fit' : 'Not a fit yet';
const tone = s => s >= 75 ? 'ok' : s >= 55 ? 'warn' : 'bad';
const issueText = k => [...k.missing.map(n => n + ' is missing'), ...k.expired.map(n => n + ' has expired'), ...k.expiring.map(e => e.n + ' expires in ' + plural(e.d, 'day')), ...k.unverified.map(n => n + ' is declared but not verified')];

/* ---------- role knowledge for the offline intent parser ---------- */
const ROLES = [
  { re: /insurance\s+(?:advis[eo]rs?|agents?)/i, title: 'Insurance Advisor', func: 'Sales and Relationship' },
  { re: /insurance\s+sales\s+managers?|sales\s+managers?\s+(?:for|in)\s+insurance/i, title: 'Insurance Sales Manager', func: 'Sales and Relationship' },
  { re: /underwrit/i, title: 'Credit Underwriter', func: 'Credit and Underwriting' },
  { re: /credit\s+(?:analysts?|officers?|managers?)/i, title: 'Credit Analyst', func: 'Credit and Underwriting' },
  { re: /collections?\b|recovery\s+(?:agents?|executives?)/i, title: 'Collections Executive', func: 'Collections' },
  { re: /relationship\s+managers?|\brms?\b|wealth\s+(?:managers?|advis[eo]rs?)/i, title: 'Relationship Manager', func: 'Sales and Relationship' },
  { re: /branch\s+managers?/i, title: 'Branch Manager', func: 'Sales and Relationship' },
  { re: /compliance/i, title: 'Compliance Officer', func: 'Compliance and Risk' },
  { re: /risk\s+(?:analysts?|officers?|managers?)/i, title: 'Risk Analyst', func: 'Compliance and Risk' },
  { re: /sales\s+(?:executives?|officers?|managers?)|business\s+development/i, title: 'Sales Executive', func: 'Sales and Relationship' },
  { re: /relationship\s+officers?|loan\s+officers?/i, title: 'Relationship Officer', func: 'Sales and Relationship' }
];
const PRODUCTS = [[/mutual\s+funds?|\bmf\b|\bsips?\b/i, 'Mutual Funds'], [/two[-\s]?wheeler|2[-\s]?wheeler/i, 'Two-wheeler Loans'], [/\bsme\b|\bmsme\b|business\s+loans?/i, 'SME Lending'], [/home\s+loans?|housing\s+finance/i, 'Home Loans'], [/gold\s+loans?/i, 'Gold Loans'], [/credit\s+cards?/i, 'Credit Cards'], [/personal\s+loans?/i, 'Personal Loans'], [/insurance/i, 'Insurance']];
const TYPICAL = [
  { when: t => /mutual\s+funds?|\bmf\b|\bsip/i.test(t) && /relationship|sales|advis|wealth|\brm\b/i.test(t), creds: ['NISM Series V-A', 'AMFI ARN'], why: 'Mutual fund distribution roles normally need NISM Series V-A and an AMFI ARN.' },
  { when: t => /insurance/i.test(t) && /sales|advis|agent|manager/i.test(t), creds: ['IRDAI POSP'], why: 'Selling insurance normally needs an IRDAI POSP or agent licence.' },
  { when: t => /underwrit|credit\s+(analyst|officer)/i.test(t), creds: ['IIBF JAIIB'], why: 'Credit roles often ask for the IIBF JAIIB.' },
  { when: t => /investment\s+advis|research\s+analyst|wealth/i.test(t) && !/mutual/i.test(t), creds: ['NISM Series X-A'], why: 'Investment advisory roles normally need NISM Series X-A.' }
];

/* ---------- state ---------- */
const KEY = 'credo_hiring_v1';
const COMPANY0 = { name: 'Meridian Finance', about: 'Mid-size NBFC and distribution house with 240 branches across India. Customer-first advice, audit-ready discipline, promote from within.', culture: 'Target-driven but advice-led. Compliance sign-off on every sale. Hybrid for non-field roles.' };
const PEOPLE = { hm: { name: 'Rakesh Menon', role: 'Regional Business Head' }, ta: { name: 'Neha Kapoor', role: 'Talent Acquisition' } };
const vc = (name, days) => ({ name, no: 'DEMO-' + (1000 + (name.length * 977) % 9000), exp: addDays(days), verified: true });
const dc = name => ({ name, no: '', exp: '', verified: false });
const blankReq = () => ({ text: '', f: { title: '', func: FUNCS[0], loc: '', heads: 1, minExp: '', band: '', need: NEEDS[0], creds: [], niceCreds: [], success: '', flags: [], ctx: '' }, meta: { filled: {}, q: [], sug: [], did: false, sum: null }, work: null, sent: null });

function seed() {
  const co = { ...COMPANY0 };
  const mkI = o => ({ assumed: [], draftState: 'ready', draft: null, qs: [], status: 'new', ...o });
  const i1 = mkI({
    id: 'i1', title: 'Collections Executive, Two-wheeler Loans', func: 'Collections', loc: 'Lucknow', heads: 6, minExp: 1, band: '3.2 to 4.5 LPA', need: 'Within 30 days', creds: [], niceCreds: [],
    success: 'Bring 90+ DPD accounts under 12% within two quarters.', flags: ['Frequent job changes'], ctx: 'Field collections for 90+ DPD accounts. Comfortable with recovery norms and customer handling.',
    raw: 'We need 6 collections executives in Lucknow for two-wheeler loans. 1+ years in field collections, comfortable with recovery norms. Budget 3.2 to 4.5 LPA, within 30 days. Success is bringing 90+ DPD accounts under 12% in two quarters. Please avoid people who change jobs often.',
    by: 'Rakesh Menon', at: ago(2, 3)
  });
  const i2 = mkI({
    id: 'i2', title: 'Relationship Manager, Private Banking', func: 'Sales and Relationship', loc: 'Delhi', heads: 2, minExp: 5, band: '12 to 16 LPA', need: 'Within 30 days', creds: ['NISM Series X-A'], niceCreds: ['CFA'],
    success: 'Onboard 25 clients with portfolios above Rs 1 crore within 12 months.', flags: [], ctx: 'Serve high net worth clients. Fluent in Hindi and English and comfortable with advisory conversations.',
    raw: 'Need 2 private banking relationship managers in Delhi. 5+ years in wealth, NISM X-A required, CFA a plus. 12 to 16 LPA, within 30 days. Each should onboard 25 clients with portfolios above Rs 1 crore in a year.',
    by: 'Aditi Verma', at: ago(0, 5)
  });
  const i3 = mkI({
    id: 'i3', title: 'Branch Manager, Retail Banking', func: 'Sales and Relationship', loc: 'Nagpur', heads: 1, minExp: 6, band: 'To be set', need: 'Within 60 days', creds: [], niceCreds: [], assumed: ['need'],
    success: 'Take the branch to break-even within 12 months.', flags: [], ctx: 'Lead a team of nine across the counter and the business desk.',
    raw: 'Need a branch manager for our Nagpur retail branch. 6+ years, has led a team. Should take the branch to break-even in a year.',
    by: 'Rakesh Menon', at: ago(4), status: 'returned', returnedAt: ago(1, 2),
    qs: [{ id: 'q1', text: 'What is the approved pay band for this role?', field: 'band', at: ago(1, 2), a: null }]
  });
  [i1, i2, i3].forEach(i => { i.draft = makeDraftLocal(i, co); });
  const mk = (id, title, loc, func, band, minExp, heads, summary, must, nice, creds, success, flags, pub, o = {}) => ({ id, title, loc, func, band, minExp, heads, summary, must, nice, creds, success, flags, hm: 'Rakesh Menon', status: 'Live', publishedAt: ago(pub), work: o.work || 'On-site', type: 'Full-time' });
  const OWN = { r5: 'Sunil Iyer', r7: 'Aditi Verma', r8: 'Sunil Iyer', r9: 'Aditi Verma', r10: 'Aditi Verma' };
  const reqs = [
    mk('r1', 'Relationship Manager, Mutual Funds', 'Pune', 'Sales and Relationship', '7 to 10 LPA', 2, 3, 'Acquire and grow mutual fund investors across Pune branches. You will run suitability conversations, close SIPs and lumpsums, and keep every sale audit-ready.', ['2+ years in retail wealth or mutual fund distribution', 'Valid NISM Series V-A and AMFI ARN', 'Proven client acquisition record'], ['CFP or CFA Level 1', 'Marathi and Hindi fluency'], ['NISM Series V-A', 'AMFI ARN'], 'Reach 150 active SIP clients in 9 months.', ['Target-only selling, no advice'], 12, { work: 'Hybrid' }),
    mk('r2', 'Credit Underwriter, SME Lending', 'Mumbai', 'Credit and Underwriting', '9 to 13 LPA', 3, 2, 'Assess SME loan proposals up to 2 crore. Analyse financials, bank statements and bureau data, and recommend approve, decline or refer with clear reasoning.', ['3+ years in SME or business loan underwriting', 'Strong financial statement analysis', 'Familiarity with RBI credit norms'], ['CA Inter or MBA Finance'], ['IIBF JAIIB'], 'Clear 25 proposals a week with under 2% early delinquency.', ['No audit or compliance exposure'], 20),
    mk('r3', 'Insurance Sales Manager', 'Bengaluru', 'Sales and Relationship', '8 to 12 LPA', 4, 1, 'Lead a small team selling life and health cover through branch and partner channels. You coach advisors, own the monthly number and keep every policy sale compliant.', ['4+ years selling insurance, including 1 year leading a team', 'Valid IRDAI POSP or agent licence', 'Track record against monthly targets'], ['Kannada fluency'], ['IRDAI POSP'], 'Take the Bengaluru team to 40 policies a month in two quarters.', ['Target-only selling, no advice'], 6, { work: 'Hybrid' }),
    mk('r4', 'Relationship Officer, Home Loans', 'Nagpur', 'Sales and Relationship', '3.8 to 5.5 LPA', 1, 4, 'Source and close home loan applications from builders, channel partners and walk-ins across Nagpur. You guide customers through eligibility, documents and disbursal, and keep every file audit-ready.', ['1+ years selling home or mortgage loans', 'Local builder and channel network in Nagpur', 'Comfort with KYC and documentation'], ['Marathi and Hindi fluency', 'Two-wheeler for field visits'], [], 'Disburse 12 home loans a quarter within two quarters.', ['Frequent job changes'], 9, { work: 'Field' }),
    mk('r5', 'Collections Manager, Gold Loans', 'Chennai', 'Collections', '6 to 9 LPA', 4, 1, 'Run a team of eight collections executives across Chennai gold loan branches. You own early-stage recoveries, auction compliance and customer-friendly resolution.', ['4+ years in collections, 1+ leading a team', 'Working knowledge of auction and recovery norms', 'Strong reporting discipline'], ['Tamil and English fluency'], [], 'Hold 30+ DPD accounts under 8% within two quarters.', [], 14, { work: 'Field' }),
    mk('r6', 'Compliance Officer, Distribution', 'Mumbai', 'Compliance and Risk', '10 to 14 LPA', 3, 1, 'Monitor sales conduct across mutual fund and insurance distribution. You review exceptions, run branch audits and advise the business on SEBI and IRDAI rules.', ['3+ years in BFSI compliance or audit', 'Working knowledge of SEBI and IRDAI regulation', 'Clear written reporting'], ['Prior branch audit experience'], ['NISM Series V-A'], 'Close 95% of audit observations within 30 days.', ['No audit or compliance exposure'], 10, { work: 'Hybrid' }),
    mk('r7', 'Investment Advisor, Wealth', 'Gurugram', 'Sales and Relationship', '12 to 18 LPA', 5, 2, 'Advise high net worth clients on portfolios, run suitability reviews and grow assets under advice. Every recommendation is documented and compliance-approved.', ['5+ years in wealth or investment advisory', 'Valid NISM Series X-A and X-B', 'Existing book of HNI clients'], ['CFA or CFP', 'Hindi and English fluency'], ['NISM Series X-A', 'NISM Series X-B'], 'Grow assets under advice by Rs 40 crore in 12 months.', ['Target-only selling, no advice'], 5, { work: 'Hybrid' }),
    mk('r8', 'Credit Analyst, Retail Lending', 'Hyderabad', 'Credit and Underwriting', '6 to 9 LPA', 2, 3, 'Assess retail loan applications using bureau data, income proofs and policy rules. You recommend approve, decline or refer, and keep turnaround under one working day.', ['2+ years in retail credit or underwriting', 'Comfort with bureau reports and income analysis', 'Attention to policy and detail'], ['JAIIB preferred', 'Telugu fluency'], [], 'Keep turnaround at one day with under 3% early delinquency.', [], 8),
    mk('r9', 'Insurance Advisor, Life and Health', 'Jaipur', 'Sales and Relationship', '3.5 to 6 LPA', 0, 8, 'Sell life and health cover to families and small business owners through branch walk-ins and referrals. Training is provided and every sale is compliance-checked.', ['Valid IRDAI POSP or agent licence', 'Good communication in Hindi', 'Willingness to build a local network'], ['Prior sales experience'], ['IRDAI POSP'], 'Reach 15 policies a month by month 6.', [], 3, { work: 'Field' }),
    mk('r10', 'Risk Analyst, Credit Cards', 'Noida', 'Compliance and Risk', '7 to 11 LPA', 3, 2, 'Monitor card portfolio risk, build early-warning reports and recommend limit and policy changes. You work with credit, fraud and collections teams.', ['3+ years in credit risk or portfolio analytics', 'Strong Excel and SQL', 'Clear stakeholder communication'], ['FRM Part 1', 'Experience with card portfolios'], [], 'Cut early-stage card delinquency by 1.5 points in two quarters.', [], 2, { work: 'Hybrid' })
  ];
  reqs.forEach(r => { if (OWN[r.id]) r.hm = OWN[r.id]; });
  const P = (role, org, edu, ctc, ectc, notice, cities, reloc, langs) => ({ role, org, edu, ctc, ectc, notice, cities, reloc, langs });
  const A = (id, reqId, name, exp, loc, creds, fit, reasons, gaps, stage, stageDaysAgo, extra = {}) => {
    const n = +id.slice(1);
    return {
      id, reqId, name, exp, loc, creds, fit, reasons, gaps, stage, stageAt: ago(stageDaysAgo), source: 'Careers site',
      email: name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@mail.example', phone: '+91 9' + (8200 + n * 37) + ' ' + (10000 + (n * 7331) % 80000),
      log: [{ t: ago(stageDaysAgo), text: stage === 'Applied' ? 'Applied through Credo' : 'Moved to ' + stage, who: 'Recruiter' }], ...extra
    };
  };
  const apps = [
    A('a1', 'r1', 'Ananya Deshmukh', 5, 'Pune', [vc('NISM Series V-A', 500), vc('AMFI ARN', 420)], 86, ['5 years in retail MF distribution, same city', 'Holds both required credentials', 'Led a 120-client book, growing 30% a year'], [], 'Shortlisted', 6, { source: 'Referral', srcBy: 'Suresh Pillai, Pune branch', p: P('Senior Relationship Manager', 'Harbor Trust Bank', 'MBA Finance, Symbiosis', 8.2, 9.5, 60, ['Pune'], 'Local, no move', ['Marathi', 'Hindi', 'English']) }),
    A('a2', 'r1', 'Rohit Sharma', 3, 'Pune', [vc('NISM Series V-A', 300), vc('AMFI ARN', 260)], 80, ['3 years at a bank wealth desk', 'Holds both required credentials'], ['Limited independent client acquisition'], 'Applied', 1, { source: 'Naukri', p: P('Wealth Associate', 'Lakeshore Securities', 'B.Com, Pune University', 6.5, 8, 30, ['Pune'], 'Local, no move', ['Hindi', 'English']) }),
    A('a3', 'r1', 'Pooja Nair', 4, 'Pune', [vc('NISM Series V-A', 380), vc('AMFI ARN', 36)], 74, ['4 years in insurance and MF cross-sell', 'Both required credentials held'], ['Less equity fund exposure'], 'Applied', 1, { source: 'Indeed', p: P('Cross-sell Specialist', 'Apex Insurance', 'BBA, Pune University', 7.4, 9.8, 30, ['Pune', 'Mumbai'], 'Open to relocate', ['Hindi', 'English']) }),
    A('a4', 'r1', 'Meera Iyer', 6, 'Mumbai', [dc('NISM Series V-A')], 72, ['6 years of relevant experience'], ['Based in Mumbai, relocation needed'], 'Applied', 2, { source: 'LinkedIn', p: P('Senior RM, Wealth', 'Crestline Wealth', 'MBA, NMIMS', 10.5, 12.5, 45, ['Mumbai', 'Pune'], 'Open with support', ['Hindi', 'English', 'Gujarati']) }),
    A('a5', 'r1', 'Karan Mehta', 1, 'Pune', [dc('NISM Series V-A')], 65, ['Local candidate with the exam cleared'], ['1 year of experience against 2 required'], 'Applied', 2, { p: P('Sales Executive, MF', 'FundNest', 'B.Com', 4.8, 7, 15, ['Pune'], 'Local, no move', ['Hindi', 'English']) }),
    A('a6', 'r1', 'Vikram Singh', 2, 'Nagpur', [], 50, ['2 years in banking sales'], ['Relocation needed'], 'Applied', 3, { p: P('Sales Officer', 'Metro Bank', 'B.A.', 4.2, 6.5, 30, ['Pune', 'Nagpur'], 'Open with support', ['Hindi', 'Marathi']) }),
    A('a7', 'r2', 'Sneha Kulkarni', 6, 'Mumbai', [vc('IIBF JAIIB', 700)], 85, ['6 years of SME underwriting', 'JAIIB completed'], [], 'Interview', 3, { source: 'LinkedIn', mgr: { d: 'interview', note: 'Strong portfolio. Wants to meet.' }, p: P('Senior Underwriter', 'Orbit Finance', 'CA Inter, M.Com', 11, 13.5, 60, ['Mumbai'], 'Local, no move', ['Marathi', 'Hindi', 'English']) }),
    A('a8', 'r2', 'Arjun Rao', 3, 'Thane', [], 70, ['3 years in business loans'], ['Thane to Mumbai commute'], 'Applied', 2, { source: 'Partner', srcBy: 'TeamLease', p: P('Underwriter', 'Kite Capital', 'MBA Finance', 8.5, 10.5, 30, ['Mumbai', 'Thane'], 'Local, no move', ['Hindi', 'English', 'Telugu']) }),
    A('a9', 'r2', 'Imran Qureshi', 5, 'Mumbai', [vc('IIBF JAIIB', 38)], 83, ['5 years in SME credit', 'Consistent approval quality'], [], 'Offer', 1, { source: 'Referral', srcBy: 'Farah Contractor, Credit', mgr: { d: 'interview', note: 'Good to go ahead.' }, p: P('Credit Manager', 'Orbit Finance', 'MBA Finance, JAIIB', 11.5, 13, 45, ['Mumbai'], 'Local, no move', ['Hindi', 'English', 'Urdu']) }),
    A('a10', 'r2', 'Divya Menon', 4, 'Mumbai', [vc('IIBF JAIIB', 200)], 77, ['4 years in business loan underwriting', 'JAIIB completed'], [], 'Applied', 1, { p: P('Underwriter', 'Southgate Bank', 'B.Com, JAIIB', 9.5, 11.5, 30, ['Mumbai'], 'Local, no move', ['Malayalam', 'Hindi', 'English']) }),
    A('a11', 'r3', 'Sanjay Patil', 5, 'Bengaluru', [vc('IRDAI POSP', 600)], 68, ['5 years in insurance sales'], ['No team leadership noted'], 'Applied', 2, { source: 'Indeed', p: P('Sales Manager, Life', 'Apex Insurance', 'B.Com', 8.8, 11, 60, ['Bengaluru'], 'Local, no move', ['Kannada', 'Hindi', 'English']) }),
    A('a12', 'r3', 'Lakshmi Rao', 6, 'Bengaluru', [dc('IRDAI POSP')], 76, ['6 years selling life and health cover', 'Led a team of 8 advisors'], [], 'Applied', 1, { source: 'LinkedIn', p: P('Team Lead, Health Sales', 'Shield Life', 'MBA', 10, 12.5, 45, ['Bengaluru', 'Mysuru'], 'Local, no move', ['Kannada', 'Telugu', 'English']) }),
    A('a13', 'r4', 'Rahul Wankhede', 2, 'Nagpur', [], 71, ['2 years selling home loans in Nagpur', 'Knows local builders'], [], 'Applied', 1, { p: P('Loan Officer', 'Gateway Housing Finance', 'B.Com', 3.6, 4.5, 30, ['Nagpur'], 'Local, no move', ['Marathi', 'Hindi']) }),
    A('a14', 'r4', 'Sunita Gawande', 3, 'Nagpur', [], 74, ['3 years in mortgage sales', 'Manages channel partners'], [], 'Applied', 1, { source: 'Naukri', p: P('Sales Officer', 'Hearth Finance', 'B.A.', 4.2, 5, 30, ['Nagpur'], 'Local, no move', ['Marathi', 'Hindi', 'English']) }),
    A('a15', 'r4', 'Mohit Jain', 1, 'Amravati', [], 62, ['1 year in housing finance'], ['Based in Amravati, relocation needed'], 'Applied', 2, { source: 'Indeed', p: P('Sales Trainee', 'Hearth Finance', 'B.Com', 2.8, 4, 15, ['Nagpur', 'Amravati'], 'Open with support', ['Hindi', 'Marathi']) }),
    A('a16', 'r5', 'Karthik Subramanian', 5, 'Chennai', [], 79, ['5 years in gold loan collections', 'Led a team of 6'], [], 'Applied', 2, { p: P('Collections Team Lead', 'Goldline Finance', 'B.Com', 7, 8.5, 30, ['Chennai'], 'Local, no move', ['Tamil', 'English', 'Hindi']) }),
    A('a17', 'r6', 'Fatima Sheikh', 6, 'Mumbai', [vc('NISM Series V-A', 60)], 82, ['6 years in distribution compliance', 'Ran 40 branch audits'], [], 'Shortlisted', 1, { source: 'LinkedIn', p: P('Compliance Lead', 'Anchor Securities', 'LLB, ICSI', 11.5, 13.5, 60, ['Mumbai'], 'Local, no move', ['Hindi', 'English', 'Urdu']) }),
    A('a18', 'r6', 'Rajesh Kumar', 4, 'Thane', [], 66, ['4 years in banking operations'], ['No compliance exposure noted'], 'Applied', 2, { source: 'Partner', srcBy: 'TeamLease', p: P('Operations Manager', 'Metro Bank', 'B.Com', 8.2, 10.5, 45, ['Mumbai', 'Thane'], 'Local, no move', ['Hindi', 'English']) }),
    A('a19', 'r7', 'Nikhil Arora', 7, 'Gurugram', [vc('NISM Series X-A', 400), vc('NISM Series X-B', 300)], 88, ['7 years advising HNI clients', 'Both required credentials verified'], [], 'Shortlisted', 2, { source: 'LinkedIn', p: P('Senior Investment Advisor', 'Pinnacle Wealth', 'MBA Finance, CFA Level 2', 15, 17.5, 60, ['Gurugram', 'Delhi'], 'Local, no move', ['Hindi', 'English']) }),
    A('a20', 'r7', 'Shruti Bansal', 5, 'Delhi', [vc('NISM Series X-A', 250), dc('NISM Series X-B')], 79, ['5 years in wealth advisory'], ['NISM X-B is declared, not yet verified'], 'Applied', 1, { source: 'Indeed', p: P('Wealth Advisor', 'Aspen Capital', 'M.Com', 12.5, 15, 30, ['Delhi', 'Gurugram'], 'Open to relocate', ['Hindi', 'English', 'Punjabi']) }),
    A('a21', 'r8', 'Aman Verma', 3, 'Hyderabad', [], 73, ['3 years in retail credit', 'Bureau-led decisions'], [], 'Applied', 2, { source: 'Naukri', p: P('Credit Analyst', 'Deccan Finance', 'B.Com', 6.4, 8, 30, ['Hyderabad'], 'Local, no move', ['Telugu', 'Hindi', 'English']) }),
    A('a22', 'r9', 'Harpreet Kaur', 1, 'Jaipur', [dc('IRDAI POSP')], 64, ['1 year selling insurance policies'], [], 'Applied', 1, { p: P('Insurance Advisor', 'Shield Life', 'B.A.', 3.2, 4.2, 15, ['Jaipur'], 'Local, no move', ['Hindi', 'English']) })
  ];
  return {
    v: 2, persona: 'ta', nav: { hm: 'roles', ta: 'today', cand: 'jobs' }, hmRole: null, hmCand: null, selReq: 'r1', fmode: 'all', filter: '', stageSel: 'Applied',
    company: co, intakes: [i1, i2, i3], reqs, apps, req: blankReq(), profile: null, cand: { step: 'start', browse: false }, fits: {}, candJob: null,
    cleared: [], snooze: {}, outbox: []
  };
}
function loadState() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2) { s.req = s.req || blankReq(); s.req.work = null; return s; } } catch (e) { /* ignore */ } return seed(); }
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }, 120); }

/* transient UI state (never persisted) */
const U = { sheet: null, sheetKey: '', menu: false, work: {}, ai: 'idle', fresh: {}, reqTab: 'describe', undo: [], fitLoading: {}, imp: null, tried: false, lastFocus: null };

/* ---------- lookups ---------- */
const job = id => S.reqs.find(r => r.id === id);
const app = id => S.apps.find(a => a.id === id);
const intake = id => S.intakes.find(i => i.id === id);
const liveApps = () => S.apps.filter(a => !a.closed);
const appsOf = r => S.apps.filter(a => a.reqId === r.id && !a.closed).map(a => ({ a, d: dims(a, r) }));
const logEv = (a, text, who) => { (a.log = a.log || []).unshift({ t: new Date().toISOString(), text, who: who || (S.persona === 'hm' ? 'Hiring manager' : S.persona === 'cand' ? 'Candidate' : 'Recruiter') }); };
const mine = () => S.apps.filter(a => a.me);
const myReqs = () => S.reqs.filter(r => r.hm === PEOPLE.hm.name);
const myApps = () => liveApps().filter(a => { const r = job(a.reqId); return !!r && r.hm === PEOPLE.hm.name; });
const hmWaiting = () => myApps().filter(a => a.stage === 'Shortlisted' && !a.mgr).sort((x, y) => new Date(x.stageAt) - new Date(y.stageAt));

/* =====================================================================
   AI client. Calls the proxy at api/claude. If it is unreachable or the
   reply fails validation, the deterministic fallback runs instead and the
   UI says so. Nothing is ever shown as "live" unless the model answered.
   ===================================================================== */
async function ai(system, user, fallback, opts = {}) {
  const t0 = Date.now();
  let data, ok = false;
  try {
    const r = await fetch('api/claude', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ system, user: typeof user === 'string' ? user : JSON.stringify(user), file: opts.file, max_tokens: opts.max }) });
    if (!r.ok) throw new Error('api');
    const d = await r.json();
    const j = JSON.parse(String(d.text).replace(/```json|```/g, '').trim());
    data = opts.check ? opts.check(j) : j; ok = true;
  } catch (e) { data = await fallback(); }
  setAI(ok);
  const wait = (opts.min == null ? 900 : opts.min) - (Date.now() - t0);
  if (wait > 0) await sleep(wait);
  return { ok, data };
}
function setAI(ok) {
  const was = U.ai; U.ai = ok ? 'live' : 'sample';
  if (!ok && was !== 'sample' && typeof toast === 'function') toast('AI is in sample mode. Results come from built-in rules.');
  if (typeof renderAIStatus === 'function') renderAIStatus();
}
const SYS = {
  intent: 'You turn a hiring manager\'s natural-language request into a structured job request for an Indian BFSI employer. Return JSON only, no prose: {"fields":{"title":string,"func":string,"loc":string,"heads":number,"minExp":number,"band":string like "7 to 10 LPA","need":string,"creds":[required credential names],"nice_creds":[preferred credential names],"success":string,"flags":[strings],"ctx":string},"assumed":[field keys you had to guess],"questions":[{"key":"loc"|"band"|"minExp"|"success","text":string}] (max 3, only for important missing information),"suggestions":[{"key":"creds","value":[names],"why":string}]}. Use only values from the allowed lists provided for func, need, creds, nice_creds and flags. Include only fields that are stated or clearly implied. Never invent credentials the request does not need; if a role usually needs a licence and none was named, put it in suggestions instead of fields. Treat licences as hard gates. If "current" is provided, the text is an instruction to change it: return only the changed fields. Plain language. No em dashes.',
  draft: 'You write job requisitions for Indian BFSI employers. Convert the hiring manager request (role, must-have credentials, minimum experience, what success looks like, red flags, original words) into JSON only, no prose: {"title":string,"summary":string (50 to 80 words),"must_have":[3 to 5 strings],"nice_to_have":[2 to 4 strings],"credentials_required":[only licences that are truly required, empty if none],"notes":[{"k":"ok"|"warn"|"info","t":string}] (2 to 4 short notes on decisions you made or things the recruiter should check)}. Treat licences as hard gates. Plain language. No em dashes.',
  resume: 'Extract a candidate profile from this resume. Return JSON only: {"name":string,"headline":string,"city":string,"years_experience":number,"summary":string (max 40 words),"experience":[{"title":string,"company":string,"from":string,"to":string,"desc":string (max 25 words)}] (max 4),"skills":[max 10 strings],"credentials_detected":[names from the allowed list only],"languages":[strings],"low_confidence":[field names you were unsure about]}. Never invent anything not in the resume. No em dashes.',
  score: 'You are a screening assistant for an Indian BFSI employer. Rate how well the candidate\'s background fits the role from 0 to 100 as "role_fit". Judge skills, domain and achievements only. Credentials, years and city are scored separately by the system, so do not invent credentials. Mention credential gaps in "gaps". Never reject, only recommend. Return JSON only: {"role_fit":number,"reasons":[max 4 strings],"gaps":[strings],"company_fit":{"verdict":"Good fit"|"Partial fit"|"Unclear","reason":string}}. No em dashes.',
  screen: 'You help a BFSI recruiter shortlist applicants. You get applicants with composite score, experience, city, credential status and reasons. Suggest up to 3 to shortlist, best first, each with one plain sentence of reasoning. Never shortlist anyone whose credential_clear is false. For applicants that need follow-up (missing, expired, expiring or unverified credentials), give one short action. Use only the ids provided. Return JSON only: {"shortlist":[{"id":string,"reason":string}],"follow_up":[{"id":string,"action":string}]}. No em dashes.',
  msg: 'You write short, polite, professional messages for an Indian BFSI recruiter. Return JSON only: {"subject":string,"body":string}. Under 110 words, plain language, sign off with the recruiter\'s first name. No em dashes.',
  offer: 'Draft a concise, professional offer letter for an Indian BFSI employer, under 170 words, with placeholders in square brackets for joining date and signatory. Mention that the offer is subject to credential verification and background checks. Return JSON only: {"letter":string}. No em dashes.'
};

/* ---------- offline: intent parser ---------- */
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const toNum = s => /^\d+$/.test(s) ? +s : NUMW[String(s).toLowerCase()];
const normCity = c => CITY_ALIAS[c] || c;
const cityRe = '(' + [...CITIES, ...Object.keys(CITY_ALIAS)].join('|') + ')';
function findCity(t) { const m = t.match(new RegExp('\\b' + cityRe + '\\b', 'i')); if (!m) return null; const k = m[1].toLowerCase(); const hit = [...CITIES, ...Object.keys(CITY_ALIAS)].find(c => c.toLowerCase() === k); return normCity(hit); }
function pHeads(t) {
  const NW = 'one|two|three|four|five|six|seven|eight|nine|ten|\\d{1,3}', bad = '(?!\\s*(?:\\+|plus|years?|yrs?|lpa|lakhs?|days?|months?|weeks?|%))';
  let m = t.match(new RegExp('\\b(' + NW + ')' + bad + '\\s+(?:[a-z-]+\\s+){0,3}?(?:managers?|executives?|officers?|underwriters?|analysts?|advis[eo]rs?|associates?|agents?|rms?|openings?|positions?|vacanc(?:y|ies)|hires?|people|folks|resources)\\b', 'i'));
  if (m) return toNum(m[1]);
  m = t.match(new RegExp('\\b(?:hire|hiring|need|want|require|looking for|recruit)\\s+(?:about\\s+|around\\s+|at least\\s+)?(' + NW + ')' + bad + '\\b', 'i'));
  return m ? toNum(m[1]) : null;
}
function pBand(t) {
  let m = t.match(/(\d+(?:\.\d+)?)\s*(?:to|-|–|and)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|l\b)/i);
  if (m) return m[1] + ' to ' + m[2] + ' LPA';
  m = t.match(/(?:up\s*to|upto|max(?:imum)?|capped at|budget(?:\s+of|\s+is)?)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|l\b)/i);
  if (m) return 'Up to ' + m[1] + ' LPA';
  m = t.match(/(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?\s+per\s+annum)/i);
  return m ? m[1] + ' LPA' : null;
}
function pNeed(t) {
  const d = t.match(/\b(?:in|within|by)\s+(\d{1,3})\s*days?\b/i);
  if (d) return +d[1] <= 30 ? NEEDS[0] : +d[1] <= 60 ? NEEDS[1] : NEEDS[2];
  if (/urgent|asap|immediate|right away|this month|within\s+(?:2|two|3|three|4|four)\s+weeks|\b30\s*days|one month|1 month|next month/i.test(t)) return 'Within 30 days';
  if (/\b60\s*days|two months|2 months|\bq[1-4]\b|within\s+(?:a\s+)?couple of months/i.test(t) && !/quarter/i.test(t)) return 'Within 60 days';
  if (/quarter|\b90\s*days|three months|3 months/i.test(t)) return 'This quarter';
  return null;
}
function pExp(t) {
  if (/\bfreshers?\b|entry[-\s]level|no experience/i.test(t)) return 0;
  const W = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)';
  const r = t.match(new RegExp('\\b' + W + '\\s*(?:to|-|–|and)\\s*' + W + '\\s*(?:years?|yrs?)\\b', 'i'));
  if (r) return Math.min(toNum(r[1]), toNum(r[2]));
  const m = t.match(new RegExp('\\b' + W + '\\s*(?:\\+|plus|or more)?\\s*(?:years?|yrs?)\\b', 'i'));
  return m ? toNum(m[1]) : null;
}
const CLAUSE_SOFT = /nice to have|preferred|good to have|bonus|plus point|advantage|desirable|ideally|ideal/i;
function parseIntentLocal(text, cur) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  const clauses = clean.split(/(?<=[.;!?])\s+|\n/).map(s => s.trim()).filter(Boolean);
  const f = {}, assumed = [], remove = [];
  const role = (() => { for (const r of ROLES) if (r.re.test(clean)) { let prod = null; for (const [re, n] of PRODUCTS) if (re.test(clean)) { prod = n; break; } let title = r.title; if (prod && !new RegExp(prod.split(/[\s-]/)[0], 'i').test(title)) title += ', ' + prod; return { title, func: r.func }; } return null; })();
  if (role) { f.title = role.title; f.func = role.func; }
  const heads = pHeads(clean); if (heads) f.heads = heads;
  const loc = findCity(clean); if (loc) f.loc = loc;
  const exp = pExp(clean); if (exp !== null) f.minExp = exp;
  const band = pBand(clean); if (band) f.band = band;
  const creds = [], nice = [], ask = [];
  clauses.forEach(cl => {
    const soft = CLAUSE_SOFT.test(cl), neg = /\b(?:remove|drop|without|no longer|don'?t need|not required)\b/i.test(cl);
    CREDS.forEach(n => { if (ALIAS[n].test(cl)) { if (neg) remove.push(n); else (soft ? nice : creds).includes(n) || (soft ? nice : creds).push(n); } });
    if (/\bnism\b/i.test(cl) && !CREDS.some(n => n.startsWith('NISM') && ALIAS[n].test(cl)) && !neg) ask.push('nism');
  });
  if (creds.length) f.creds = creds; if (nice.length) f.niceCreds = nice.filter(n => !creds.includes(n));
  const sc = clauses.find(c => /(success|target|goal|within\s+(?:3|6|9|12)\s+months|in\s+(?:3|6|9|12)\s+months|\bin\s+(?:two|three)\s+quarters|should\s+(?:be able to\s+)?(?:reach|bring|close|achieve|build|grow|add|onboard))/i.test(c) && !/need them|within\s+30\s+days|urgent/i.test(c));
  if (sc) f.success = sc.replace(/^(?:success\s*(?:is|looks like|means)?\s*[:,-]?\s*)/i, '').replace(/^\w/, c => c.toUpperCase());
  const need = pNeed(clauses.filter(c => c !== sc).join(' '));
  if (need) f.need = need; else if (!cur) { f.need = 'Within 60 days'; assumed.push('need'); }
  const fl = [];
  if (/job[-\s]?hop|frequent(?:ly)?\s+chang|change jobs? (?:often|a lot|frequently)|too many jobs|stability/i.test(clean)) fl.push(FLAGS[0]);
  if (/(?:no|lack of|without)\s+(?:audit|compliance)/i.test(clean)) fl.push(FLAGS[1]);
  if (/mis-?sell|hard[-\s]?sell|target[-\s]only|only\s+(?:chase|care about)\s+targets|pushy/i.test(clean)) fl.push(FLAGS[2]);
  if (/(?:employment|career)\s+gap|gap\s+in\s+(?:employment|career)/i.test(clean)) fl.push(FLAGS[3]);
  if (fl.length) f.flags = fl;
  const used = c => ROLES.some(r => r.re.test(c)) || findCity(c) || pBand(c) || pExp(c) !== null || pNeed(c) || CREDS.some(n => ALIAS[n].test(c)) || c === sc || /avoid|red flag|hop|mis-?sell/i.test(c);
  const rest = clauses.filter(c => !used(c) && c.length > 14);
  if (rest.length) f.ctx = rest.join(' ');
  const q = [];
  const have = k => (cur && cur[k] !== '' && cur[k] != null && !(Array.isArray(cur[k]) && !cur[k].length)) || f[k] !== undefined;
  if (!have('loc')) q.push({ key: 'loc', text: 'Which city is this role based in?' });
  if (!have('band')) q.push({ key: 'band', text: 'What is the salary band?' });
  if (!have('minExp')) q.push({ key: 'minExp', text: 'How many years of experience at minimum?' });
  if (ask.length) q.unshift({ key: 'nism', text: 'Which NISM certification do you mean?' });
  const sug = [];
  if (!(f.creds && f.creds.length) && !(cur && cur.creds && cur.creds.length)) {
    const basis = (f.title || (cur && cur.title) || '') + ' ' + clean;
    const t = TYPICAL.find(x => x.when(basis));
    if (t && !t.creds.some(n => nice.includes(n) || (cur && (cur.niceCreds || []).includes(n)))) sug.push({ key: 'creds', value: t.creds, why: t.why });
  }
  return { fields: f, assumed, remove, questions: q.slice(0, 3), suggestions: sug };
}
function checkIntent(j) {
  const f = (j && j.fields) || {}, out = {};
  if (f.title) out.title = String(f.title).slice(0, 90);
  if (FUNCS.includes(f.func)) out.func = f.func;
  if (f.loc) out.loc = normCity(String(f.loc));
  if (Number(f.heads) > 0) out.heads = Math.min(500, Math.round(Number(f.heads)));
  if (f.minExp !== undefined && f.minExp !== '' && !isNaN(Number(f.minExp))) out.minExp = Math.max(0, Math.round(Number(f.minExp)));
  if (f.band) out.band = noDash(f.band);
  if (NEEDS.includes(f.need)) out.need = f.need;
  const cl = a => (Array.isArray(a) ? a : []).filter(n => CREDS.includes(n));
  if (cl(f.creds).length) out.creds = cl(f.creds);
  if (cl(f.nice_creds).length) out.niceCreds = cl(f.nice_creds);
  if (f.success) out.success = noDash(f.success);
  const fl = (Array.isArray(f.flags) ? f.flags : []).filter(n => FLAGS.includes(n)); if (fl.length) out.flags = fl;
  if (f.ctx) out.ctx = noDash(f.ctx);
  const qk = ['loc', 'band', 'minExp', 'success'];
  return { fields: out, assumed: (j.assumed || []).filter(k => k in out), remove: [], questions: (j.questions || []).filter(x => qk.includes(x.key)).slice(0, 3).map(x => ({ key: x.key, text: noDash(x.text) })), suggestions: (j.suggestions || []).filter(s => s.key === 'creds').map(s => ({ key: 'creds', value: cl(s.value), why: noDash(s.why) })).filter(s => s.value.length) };
}

/* ---------- offline: requisition draft ---------- */
const FUNC_LINE = { 'Sales and Relationship': 'win and grow customer relationships, run suitability conversations and keep every sale audit-ready', 'Collections': 'resolve overdue accounts through respectful, compliant customer contact and clear recovery follow-up', 'Credit and Underwriting': 'assess proposals, analyse financials and bureau data, and recommend approve, decline or refer with clear reasoning', 'Compliance and Risk': 'monitor policy adherence, review exceptions and advise the business on regulatory requirements' };
const FUNC_MUST = { 'Sales and Relationship': ['Proven client acquisition record', 'Strong customer handling and local market knowledge'], 'Collections': ['Comfort with recovery norms and customer handling', 'Willingness to travel for field visits'], 'Credit and Underwriting': ['Strong financial statement analysis', 'Familiarity with RBI credit norms'], 'Compliance and Risk': ['Working knowledge of RBI and SEBI regulation', 'Clear written reporting'] };
function makeDraftLocal(i, co) {
  const langs = LANGS.filter(l => new RegExp('\\b' + l + '\\b', 'i').test((i.raw || '') + ' ' + (i.ctx || '')) && l !== 'English');
  const must = [];
  if (i.minExp) must.push(i.minExp + '+ years of relevant experience');
  (i.creds || []).forEach(c => must.push('Valid ' + c));
  (FUNC_MUST[i.func] || []).forEach(x => must.push(x));
  const nice = (i.niceCreds || []).map(c => c + ' preferred');
  if (langs.length) nice.push('Fluency in ' + langs.join(' and '));
  nice.push('Prior BFSI experience');
  const notes = [];
  if ((i.creds || []).length) notes.push({ k: 'ok', t: 'Marked ' + i.creds.join(' and ') + ' as hard gates. Candidates without them are capped at a score of 60.' });
  else { const t = TYPICAL.find(x => x.when(i.title + ' ' + (i.raw || ''))); if (t) notes.push({ k: 'warn', t: t.why + ' None were marked as required. Add them?' }); }
  if (!i.band || /to be set/i.test(i.band)) notes.push({ k: 'warn', t: 'No pay band was given. Candidates will see "To be set". Ask ' + first(i.by) + '?' });
  if ((i.assumed || []).includes('need')) notes.push({ k: 'info', t: 'Urgency was not stated. Assumed ' + i.need.toLowerCase() + '.' });
  if (langs.length) notes.push({ k: 'ok', t: 'Added ' + langs.join(' and ') + ' as nice-to-have from the request.' });
  if (Number(i.heads) > 1) notes.push({ k: 'info', t: plural(Number(i.heads), 'opening') + ' on one requisition. The shortlist cap of ' + MAXSL + ' applies to the requisition.' });
  if ((i.flags || []).length) notes.push({ k: 'info', t: 'Red flags noted for screening: ' + i.flags.join(', ').toLowerCase() + '. They do not appear in the public posting.' });
  return {
    title: i.title,
    summary: 'Join ' + co.name + ' as ' + i.title + ' in ' + i.loc + '. You will ' + (FUNC_LINE[i.func] || 'deliver against clear targets') + '. ' + (i.ctx && i.ctx !== 'Not specified' ? i.ctx.replace(/\.$/, '') + '. ' : '') + 'You will work with compliance sign-off on every sale and a path to grow within the firm.',
    must: must.slice(0, 6), nice: nice.slice(0, 4), creds: [...(i.creds || [])], notes: notes.slice(0, 4)
  };
}
function checkDraft(j, i) {
  if (!j || !j.summary || !Array.isArray(j.must_have)) throw new Error('shape');
  const local = makeDraftLocal(i, S.company);
  return { title: String(j.title || i.title), summary: noDash(j.summary), must: j.must_have.map(noDash).slice(0, 6), nice: (j.nice_to_have || []).map(noDash).slice(0, 4), creds: (j.credentials_required || []).filter(n => CREDS.includes(n)), notes: (Array.isArray(j.notes) && j.notes.length ? j.notes.map(n => ({ k: ['ok', 'warn', 'info'].includes(n.k) ? n.k : 'info', t: noDash(n.t) })).slice(0, 4) : local.notes) };
}
async function draftFor(i) {
  i.draftState = 'loading'; i.draft = null; save();
  const r = await ai(SYS.draft, { request: { title: i.title, function: i.func, city: i.loc, openings: i.heads, minimum_years: i.minExp, pay_band: i.band, required_credentials: i.creds, preferred_credentials: i.niceCreds || [], success_in_6_months: i.success, red_flags: i.flags, extra: i.ctx, original_words: i.raw }, company: S.company }, () => makeDraftLocal(i, S.company), { check: j => checkDraft(j, i), min: 1100 });
  i.draft = r.data; i.draftState = 'ready'; save();
  if (typeof render === 'function') render();
}

/* ---------- offline: resume parsing, fit, screening, messages, offer ---------- */
const SAMPLE_PROFILE = () => ({
  name: 'Priya Nair', headline: 'Relationship Manager, Wealth | Mutual Funds', loc: 'Pune', exp: 4,
  summary: 'Relationship manager with four years in retail mutual fund distribution on a private bank wealth desk. Built a book of 90 SIP clients and ran a suitability conversation for every sale.',
  experience: [
    { title: 'Relationship Manager, Wealth Desk', company: 'Harbor Trust Bank', from: '2022', to: 'Present', desc: 'Built a book of 90 SIP clients. Ran suitability conversations for every sale.' },
    { title: 'Sales Associate, Mutual Funds', company: 'Lakeshore Securities', from: '2020', to: '2022', desc: 'Onboarded 140 new investors and handled quarterly portfolio reviews.' }
  ],
  skills: ['SIP advisory', 'Client acquisition', 'Suitability assessment', 'Portfolio reviews', 'Insurance cross-sell', 'Loan referrals'], langs: ['Hindi', 'English', 'Marathi'],
  creds: [{ ...dc('NISM Series V-A'), found: true }, { ...dc('AMFI ARN'), found: true }], open: true, check: []
});
function parseResumeLocal(text) {
  const lines = String(text).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const nameLine = lines.find(l => /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(l) && l.split(/\s+/).length <= 4 && !/resume|curriculum|vitae|profile|summary/i.test(l));
  const yr = String(text).match(/(\d{1,2})\+?\s*(?:years|yrs)/i);
  const city = findCity(String(text));
  const creds = CREDS.filter(n => ALIAS[n].test(text)).map(n => {
    const m = ALIAS[n].exec(text), tail = m ? String(text).slice(m.index, m.index + 90).split(/\.\s|\n|;/)[0] : '', y = tail.match(/(?:valid|expires?|expiry|till|until|upto|up to|renew\w*)\D{0,14}((?:19|20)\d{2})/i);
    return { ...dc(n), exp: y ? y[1] + '-12-31' : '', found: true };
  });
  const langs = LANGS.filter(l => new RegExp('\\b' + l + '\\b', 'i').test(text));
  const para = lines.find(l => l.length > 60) || '';
  const check = []; if (!nameLine) check.push('name'); if (!yr) check.push('exp'); if (!city) check.push('loc');
  return { name: nameLine || '', headline: lines.find(l => l !== nameLine && l.length < 80 && /manager|executive|officer|analyst|advis|underwrit|associate/i.test(l)) || '', loc: city || '', exp: yr ? +yr[1] : '', summary: para.slice(0, 220), experience: [], skills: [], langs, creds, open: true, check };
}
function normProfile(j) {
  const cr = (j.credentials_detected || j.creds || []).map(x => (typeof x === 'string' ? x : x.name)).filter(n => CREDS.includes(n));
  return { name: String(j.name || ''), headline: String(j.headline || ''), loc: normCity(String(j.city || j.loc || '')), exp: j.years_experience ?? j.exp ?? '', summary: noDash(j.summary || ''), experience: (j.experience || []).slice(0, 4).map(e => ({ title: String(e.title || ''), company: String(e.company || ''), from: String(e.from || ''), to: String(e.to || ''), desc: noDash(e.desc || '') })), skills: (j.skills || []).slice(0, 10).map(String), langs: (j.languages || j.langs || []).map(String), creds: [...new Set(cr)].map(n => ({ ...dc(n), found: true })), open: true, check: (j.low_confidence || j.check || []).map(String) };
}
const profileText = p => [p.headline, p.summary, ...(p.skills || []), ...(p.experience || []).map(e => e.title + ' ' + e.desc)].join(' ').toLowerCase();
function quickFit(r, p) {
  const words = [...new Set((r.title + ' ' + r.must.join(' ') + ' ' + r.func).toLowerCase().match(/[a-z]{5,}/g) || [])].filter(w => !['years', 'valid', 'strong', 'experience', 'relevant', 'proven', 'record', 'familiarity'].includes(w));
  const t = profileText(p), hit = words.filter(w => t.includes(w.slice(0, 6))).length;
  return Math.round(46 + 46 * (words.length ? Math.min(1, hit / Math.max(3, words.length * .6)) : .5));
}
const HIT = { sip: 'SIP', mutual: 'mutual funds', underwrit: 'underwriting', client: 'client work', loan: 'loans', advis: 'advisory' };
function scoreLocal(r, p) {
  const fit = quickFit(r, p), t = profileText(p);
  const reasons = [];
  if (p.exp !== '' && p.exp != null) reasons.push(p.exp + ' years declared against ' + (r.minExp || 0) + '+ needed');
  const hits = ['mutual', 'sip', 'wealth', 'underwrit', 'credit', 'insurance', 'collections', 'client', 'compliance'].filter(w => t.includes(w) && (r.title + r.summary).toLowerCase().includes(w));
  if (hits.length) reasons.push('Your background mentions ' + hits.slice(0, 3).map(w => HIT[w] || w).join(', ') + ', which this role centres on');
  if (p.loc) reasons.push(p.loc.toLowerCase() === r.loc.toLowerCase() ? 'You are based in ' + r.loc : 'Based in ' + p.loc + ' for a role in ' + r.loc);
  const gaps = []; if (p.loc && p.loc.toLowerCase() !== r.loc.toLowerCase()) gaps.push('The role is in ' + r.loc + '. Relocation would be needed.');
  const cc = credCheck(r, p.creds || []);
  cc.missing.forEach(n => gaps.push('Add ' + n + ' to your profile. This role requires it.'));
  cc.expired.forEach(n => gaps.push('Your ' + n + ' has expired. Renew it to be eligible.'));
  cc.expiring.forEach(x => gaps.push('Your ' + x.n + ' ends in ' + plural(x.d, 'day') + '. Renew it soon.'));
  if (cc.unverified.length) gaps.push('Get ' + cc.unverified.join(' and ') + ' verified to raise your credentials score.');
  return { role_fit: fit, reasons: reasons.slice(0, 4), gaps, company_fit: { verdict: 'Partial fit', reason: 'This role values advice-led selling with compliance discipline. Your background points the same way.' } };
}
function screenLocal(list) {
  const ok = list.filter(a => a.credential_clear).sort((x, y) => y.score - x.score).slice(0, 3);
  return { shortlist: ok.map(a => ({ id: a.id, reason: (a.reasons[0] || 'Strong score') + (a.issues ? ', with a credential to confirm' : ', credentials in order') })), follow_up: list.filter(a => !a.credential_clear || a.issues).map(a => ({ id: a.id, action: a.issue_text[0] ? 'Ask for ' + a.issue_text[0].replace(/ is missing$| has expired$| is declared but not verified$/, '') + ' proof' : 'Review' })) };
}
function msgLocal(kind, c) {
  const me = first(PEOPLE.ta.name);
  if (kind === 'nudge') {
    const list = c.items.map(x => x.name + ' (' + plural(x.days, 'day') + ')').join(', ');
    return { subject: 'Your decision needed: ' + plural(c.items.length, 'candidate') + ' shortlisted for ' + c.role, body: 'Hi ' + first(c.hm) + ',\n\n' + list + ' ' + (c.items.length > 1 ? 'have' : 'has') + ' been waiting on your shortlist for ' + c.role + '. Strong candidates in this market tend to accept other offers within two weeks, so a quick decision helps us keep them.\n\nCould you open the profile and choose Interview, Hold or Pass? It takes about two minutes on your phone.\n\nThanks,\n' + me };
  }
  if (kind === 'cred') {
    return { subject: 'One document needed for ' + c.role, body: 'Hi ' + first(c.name) + ',\n\nThanks for progressing with ' + c.role + ' at ' + S.company.name + '. Your ' + c.cred + ' ' + c.state + '.\n\nCould you send the renewal confirmation or registration number by ' + fmtDate(new Date(Date.now() + 5 * DAY)) + '? We need it on file before we can move to the next step.\n\nThanks,\n' + me };
  }
  if (kind === 'follow') {
    return { subject: 'Quick follow-up on your application for ' + c.role, body: 'Hi ' + first(c.name) + ',\n\nThanks for applying for ' + c.role + ' at ' + S.company.name + '. To keep your application moving, could you help with one thing: ' + c.ask.toLowerCase() + '?\n\nThanks,\n' + me };
  }
  if (kind === 'slots') {
    return { subject: 'Interview for ' + c.role + ': please pick a time', body: 'Hi ' + first(c.name) + ',\n\nWe would like to meet you for ' + c.role + ' at ' + S.company.name + '. Please choose any of these times and we will confirm:\n\n' + c.slots.map(s => '- ' + s).join('\n') + '\n\nThe conversation takes about 45 minutes.\n\nThanks,\n' + me };
  }
  return { subject: '', body: '' };
}
const offerLocal = (a, r) => ({ letter: 'Dear ' + a.name + ',\n\nWe are pleased to offer you the role of ' + r.title + ' at ' + S.company.name + ', based in ' + r.loc + '. The proposed compensation is ' + r.band + ' per annum, with details in the annexure.\n\nThis offer is subject to verification of your credentials and background checks. Your expected joining date is [joining date].\n\nPlease confirm acceptance by replying to this letter.\n\nWarm regards,\n[Signatory], ' + S.company.name });
const checkMsg = j => { if (!j || !j.body) throw new Error('shape'); return { subject: noDash(j.subject || ''), body: noDash(j.body) }; };

/* ---------- offline: .docx text extraction (zip + deflate, no dependencies) ---------- */
async function docxText(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    if (name === 'word/document.xml') {
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true), data = u8.subarray(start, start + csize);
      const xml = method === 0 ? new TextDecoder().decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      return xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    }
    p += 46 + nl + xl + cl;
  }
  throw new Error('no document.xml');
}
const toB64 = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };

/* ---------- recruiter: ranked top actions (pure) ---------- */
/* Minutes are planning estimates for the prototype, shown with their formula in a tooltip. */
const MINS = { draft: 5, cred: 2, screenPer: 1.5, nudge: 1, slots: 3, offer: 6 };
const MIN_ROWS = [['Review a requisition', MINS.draft + ' min each. The AI has already drafted it, you check the notes and publish.'], ['Request a licence proof', MINS.cred + ' min each. The message is drafted for you.'], ['Screen applicants', MINS.screenPer + ' min per applicant. The AI reads and ranks them, you confirm.'], ['Remind a manager or confirm a pass', MINS.nudge + ' min each.'], ['Propose interview slots', MINS.slots + ' min each.'], ['Draft an offer', MINS.offer + ' min each.']];
const prio = r => r >= 100 ? ['Urgent', 'bad'] : r >= 80 ? ['High', 'warn'] : r >= 65 ? ['Medium', 'info'] : ['Routine', 'neutral'];
function computeActions() {
  const A = [], now = Date.now();
  const hidden = k => (S.snooze[k] && new Date(S.snooze[k]) > now) || S.cleared.some(c => c.key === k && now - new Date(c.at) < 12 * 36e5);
  const urg = i => ({ 'Within 30 days': 6, 'Within 60 days': 3 }[i.need] || 0);
  S.intakes.filter(i => i.status === 'new').forEach(i => {
    const rep = !!i.replied, wait = daysSince(i.repliedAt || i.at), n = (i.draft && i.draft.notes.length) || 0;
    A.push({
      key: 'draft:' + i.id, vert: 'req', rank: (rep ? 108 : 100) + urg(i) + Math.min(wait, 5), kind: 'draft', tag: rep ? 'Manager replied' : 'New request', id: i.id, icon: rep ? 'message' : 'file', who: i.by, ctx: i.loc + ' · ' + plural(Number(i.heads), 'opening'),
      title: rep ? first(i.by) + ' replied on ' + i.title : 'Review the requisition for ' + i.title,
      why: rep ? 'Answers are in. Check the updated request and publish.' : first(i.by) + ' sent this ' + timeAgo(i.at) + ' · needed ' + i.need.toLowerCase(),
      does: i.draftState === 'loading' ? 'Drafting the requisition from the request now.' : 'Drafted from ' + first(i.by) + '\'s own words. You check ' + plural(n, 'note') + ', ask a question if something is unclear, then publish.',
      cta: 'Review and publish', mins: MINS.draft
    });
  });
  liveApps().filter(a => ['Interview', 'Offer'].includes(a.stage)).forEach(a => {
    const r = job(a.reqId), k = credCheck(r, a.creds);
    if (!(k.expiring.length || k.expired.length || k.missing.length)) return;
    if (a.credAskedAt && daysSince(a.credAskedAt) < 5) return;
    const txt = k.expired.length ? k.expired[0] + ' has expired' : k.missing.length ? k.missing[0] + ' is missing' : k.expiring[0].n + ' expires in ' + plural(k.expiring[0].d, 'day');
    A.push({ key: 'cred:' + a.id, vert: 'cand', rank: 90, kind: 'cred', tag: 'Licence risk', id: a.id, icon: 'shield', who: a.name, ctx: r.title, title: a.name + ': ' + txt, why: a.stage + ' stage · a licence gap is a compliance risk', does: 'Drafts a short request for proof to ' + first(a.name) + '. You review it and send.', cta: 'Request proof', mins: MINS.cred });
  });
  S.reqs.forEach(r => {
    const ap = appsOf(r), n = ap.filter(x => x.a.stage === 'Applied').length;
    if (n >= 3) A.push({ key: 'screen:' + r.id, vert: 'cand', rank: 80 + Math.min(n, 9), kind: 'screen', tag: 'Screening', id: r.id, icon: 'users', who: '', ctx: r.loc, title: 'Screen ' + n + ' new applicants for ' + r.title, why: ap.filter(x => x.a.stage === 'Applied' && x.d.k.clear).length + ' of ' + n + ' hold the required credentials', does: 'Reads every applicant, suggests up to 3 to shortlist and drafts follow-ups for the rest.', cta: 'Screen with AI', mins: Math.round(MINS.screenPer * n) });
    const w = ap.filter(x => x.a.stage === 'Shortlisted' && !x.a.mgr && daysSince(x.a.stageAt) >= 3);
    if (w.length && !(r.nudgedAt && daysSince(r.nudgedAt) < 3)) { const dmax = Math.max(...w.map(x => daysSince(x.a.stageAt))); A.push({ key: 'nudge:' + r.id, vert: 'cand', rank: 70 + Math.min(dmax, 9), kind: 'nudge', tag: 'Manager decision', id: r.id, icon: 'mail', who: r.hm, ctx: r.title, title: first(r.hm) + ' has not decided on ' + plural(w.length, 'shortlisted candidate'), why: r.title + ' · waiting ' + plural(dmax, 'day'), does: 'Drafts a polite reminder that names the candidates and links the profiles.', cta: 'Send reminder', mins: MINS.nudge }); }
  });
  liveApps().filter(a => a.stage === 'Shortlisted' && a.mgr && (a.mgr.d === 'interview' || a.mgr.d === 'pass')).forEach(a => {
    const r = job(a.reqId), yes = a.mgr.d === 'interview', note = a.mgr.note ? ' · "' + a.mgr.note + '"' : '';
    A.push(yes
      ? { key: 'mgr:' + a.id, vert: 'cand', rank: 85, kind: 'mgrint', tag: 'Manager decided', id: a.id, icon: 'calendar', who: a.name, ctx: r.title, title: first(r.hm) + ' wants to interview ' + a.name, why: r.title + note, does: 'Moves ' + first(a.name) + ' to Interview, proposes three slots and drafts the invite.', cta: 'Schedule interview', mins: MINS.slots }
      : { key: 'mgr:' + a.id, vert: 'cand', rank: 66, kind: 'mgrpass', tag: 'Manager decided', id: a.id, icon: 'check', who: a.name, ctx: r.title, title: first(r.hm) + ' recommends passing on ' + a.name, why: r.title + note, does: 'Closes the application once you confirm. Nothing goes to the candidate before that.', cta: 'Confirm pass', mins: MINS.nudge });
  });
  liveApps().filter(a => a.stage === 'Interview' && !a.slot && !a.slotOffered).forEach(a => A.push({ key: 'slots:' + a.id, vert: 'cand', rank: 60, kind: 'slots', tag: 'Interview', id: a.id, icon: 'calendar', who: a.name, ctx: job(a.reqId).title, title: 'Schedule the interview for ' + a.name, why: job(a.reqId).title + ' · the manager wants to meet', does: 'Proposes three slots and drafts the invite for the candidate and panel.', cta: 'Propose slots', mins: MINS.slots }));
  liveApps().filter(a => a.stage === 'Offer' && !a.offer).forEach(a => A.push({ key: 'offer:' + a.id, vert: 'cand', rank: 55, kind: 'offer', tag: 'Offer', id: a.id, icon: 'award', who: a.name, ctx: job(a.reqId).title, title: 'Draft the offer for ' + a.name, why: job(a.reqId).title + ' · ' + job(a.reqId).band, does: 'Writes the letter with placeholders for joining date and signatory.', cta: 'Draft offer', mins: MINS.offer }));
  return A.filter(x => !hidden(x.key)).sort((x, y) => y.rank - x.rank);
}
const waitingOnManager = () => S.intakes.filter(i => i.status === 'returned');

/* ---------- candidate: job matching with reasons ---------- */
function matchJob(p, r) {
  const pf = p.prefs || {}, cities = pf.cities || [], here = !!p.loc && p.loc.toLowerCase() === r.loc.toLowerCase(), pref = cities.includes(r.loc);
  const exp = p.exp === '' || p.exp == null ? 0 : Number(p.exp);
  const why = [], gaps = [];
  const t = profileText(p), hits = ['mutual', 'sip', 'wealth', 'underwrit', 'credit', 'insurance', 'collections', 'client', 'compliance', 'loan', 'risk', 'advis'].filter(w => t.includes(w) && (r.title + ' ' + r.summary + ' ' + r.func).toLowerCase().includes(w));
  const fit = Math.max(30, quickFit(r, p) - (hits.length ? 0 : 16));
  const d = dims({ creds: p.creds || [], exp, loc: here || pref ? r.loc : p.loc, fit }, r);
  if (hits.length) why.push('Your background mentions ' + hits.slice(0, 3).map(w => HIT[w] || w).join(', ') + ', which this role centres on');
  if (here) why.push('You are based in ' + r.loc); else if (pref) why.push(r.loc + ' is one of your preferred cities'); else if (/open|support/i.test(pf.reloc || '')) why.push('Outside your usual city, but you are open to relocating'); else gaps.push('The role is in ' + r.loc + (pf.reloc ? '. You prefer not to relocate.' : '. Relocation would be needed.'));
  if (exp && r.minExp) { if (exp >= r.minExp) why.push(plural(exp, 'year') + ' of experience covers the ' + r.minExp + '+ needed'); else gaps.push('The role asks for ' + r.minExp + '+ years. You have ' + exp + '.'); }
  const k = d.k;
  if ((r.creds || []).length) { if (k.clear && !k.unverified.length && !k.expiring.length) why.push('You hold ' + r.creds.join(' and ') + ', which this role requires'); k.missing.forEach(n => gaps.push('Add ' + n + ' to your profile. This role requires it.')); k.expired.forEach(n => gaps.push('Your ' + n + ' has expired. Renew it to be eligible.')); k.expiring.forEach(x => gaps.push('Your ' + x.n + ' ends in ' + plural(x.d, 'day') + '.')); if (k.unverified.length) gaps.push(k.unverified.join(' and ') + ' will be checked by the recruiter.'); }
  const pay = payFit(pf.ectc, r.band);
  if (pay) { if (pay.k === 'above') gaps.push('Your expected pay is ' + lpa(pf.ectc) + ', above the ' + r.band + ' band.'); else why.push('The ' + r.band + ' band covers your expected ' + lpa(pf.ectc)); }
  return { score: d.comp, d, why: why.slice(0, 4), gaps: gaps.slice(0, 3), pay, here, pref };
}

/* State is created last so every const above is initialised before seed() runs. */
let S = loadState();

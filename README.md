# Credo Hiring

AI-native hiring for banks, lenders, insurers and wealth firms in India. A working prototype with three roles: hiring manager, recruiter and candidate. Everything runs on sample data for a fictional company, Meridian Finance.

## What is different from v1

| Area | v1 | Credo Hiring |
|---|---|---|
| Hiring manager | Form only | **AI first.** The request page opens on one box: describe the hire, Credo fills the form. The manual form is the second section, behind a **Fill the form** button, same state |
| Recruiter | Pipeline first | Opens on **Today**: two lanes of prepared actions as swipeable cards, highest priority first. Review, approve, done. Undo on every action |
| Candidate | Paste resume text | **Continue with LinkedIn** or **Upload your resume** (PDF, DOCX, TXT), or browse all 10 roles first. After a resume, roles are ranked with reasons |
| Layout | Desktop only | Phone first. Bottom tab bar, bottom sheets, 44 px touch targets, safe-area insets. Sidebar and board on desktop |
| Look | Prototype | One design system: tokens, 8 px grid, blue for actions, violet for "AI did this", green, amber and red for state only |

## What is new in v2.1

**Hiring manager**
- Request page is AI first. One sentence in, form out. **Fill the form** sits in the second section for people who prefer fields.
- Candidate review is a full page: credentials first (state, registration number, valid-till date), then why Credo suggests an interview or what to weigh, facts the candidate shared up front, the score breakdown, resume download and what you asked for. Interview, Hold or Pass sit in a bar that stays in reach. A pass asks for a reason and the recruiter confirms it. After a decision the next waiting candidate opens.
- Recruiter questions arrive on the manager's home page. Answering sends the request back to the recruiter.

**Recruiter**
- **Today** is two lanes: *New hiring requests* and *Candidates*. Each lane is a carousel of cards sorted by priority, with a count, dots, arrows and a "swipe for the next one" prompt. Cards: review a requisition, licence proof, screening, manager decisions (schedule or confirm a pass), reminders, interview slots, offers.
- **Minutes of work** is smaller and has a tooltip that shows the formula (planning estimates per action, listed line by line).
- **Roles** show the pipeline as five bars (Applied to Onboarding) with counts, the current screening position and chips for what needs doing.
- **Review the requisition** shows *Where this role sits*: a small org chart (leadership, the hiring manager, team, and the new openings as a dashed node). The recruiter can **ask the manager** questions (suggested or their own), send the form back, and see it return when the manager answers.
- **Pipeline** cards are information rich: source pill, location and experience, expected pay against the band, notice period, credential state, resume download and the next step for that stage (Shortlist, Schedule interview, Draft offer, Start onboarding). Source summary above the board. Horizontal board on desktop, stage tabs on phones.
- **Source pills**: self-applied, job boards (Naukri, Indeed, LinkedIn), referrals and partners.

**Candidate**
- Start screen cards are equal height and centred on desktop. The preview card no longer tilts.
- All 10 roles are visible before sign-in, with search, city and function filters. After a resume, roles are ranked by match, with *why this fits* and *what to close*, plus **Licences I hold** and **Fits my pay** filters.
- Profile collects what recruiters usually chase: preferred cities, relocation, notice period, expected pay (required) and current pay (optional). The apply step shows what will be shared. Recruiters see it on the pipeline card and the dossier.
- **Try it with a sample resume** uses a placeholder profile and a generated sample PDF.

Not built in v2.1: real resume files (downloads are a generated one-page sample PDF), real calendars, live job-board feeds. Match reasons use keyword and rule logic in sample mode.

## Run it

No build step.

```bash
cd credo-hiring
python3 -m http.server 4173
```

Open http://localhost:4173. Use the avatar (top right on a phone, bottom left on desktop) to switch between **Neha, Recruiter**, **Rakesh, Hiring manager** and **a candidate**. The same menu has **Reset demo data**, which restores the sample data.

To open it on your phone, use your computer's local network address, for example `http://192.168.1.20:4173`, on the same Wi-Fi.

## Turn on live AI

Without a key the app runs in **AI sample mode**: built-in rules parse the request, draft the requisition, read resumes, score fit and write messages. The app says so in the UI and never pretends otherwise.

For live AI, deploy to Vercel. The browser never sees the key.

1. Import this folder as a Vercel project. Framework preset: Other. No build command, no output directory.
2. Add environment variables: `ANTHROPIC_API_KEY` (required) and `CLAUDE_MODEL` (optional, default `claude-sonnet-5-5`).
3. Deploy. The function `api/claude.js` is the only server code.

The function limits each visitor to 30 requests a minute, accepts PDFs up to about 5 MB and does not log request bodies. Turn on Vercel password protection for any link that is not a private demo.

## What is real and what is simulated

| Real | Simulated |
|---|---|
| Natural-language intake and form fill (live with a key, rule-based without) | Email and messages. "Send" saves to the activity log. Nothing is delivered |
| Resume reading: PDF, DOCX (read in the browser), TXT | Credential verification against IIBF, NISM, AMFI and IRDAI registers |
| Scoring, caps, verdicts and the shortlist limit (same rules in both modes) | LinkedIn sign-in. See below |
| Undo, activity log, persistence in the browser (`localStorage`) | Calendar. Interview slots are suggested, not booked |

### Scoring rules

- Composite = role fit 50% + credentials 25% + experience 15% + location 10%.
- A missing or expired required credential caps the composite at 60.
- Credential points: verified 100, expiring within 90 days 85, declared 60, expired 20, missing 0.
- 75 and above is Strong fit, 55 and above is Possible fit, below that is Not a fit yet.
- Shortlist cap is 5 per role. Credo recommends, people decide. Nobody is rejected automatically.

## LinkedIn, honestly

LinkedIn does not let ordinary apps read a member's full profile. The public "Sign In with LinkedIn" product returns name, email and photo only. Work history and skills need partner-level access.

So the prototype shows its own consent screen, loads a clearly labelled sample profile, and offers the route that works today: on LinkedIn choose **More, Save to PDF**, then upload that file. It uses no LinkedIn logo or imitation login page.

For production, either apply for LinkedIn partner access or keep the PDF route and add a resume-parsing service. The rest of the flow does not change.

## Files

| File | Purpose |
|---|---|
| `index.html` | Shell and script loading |
| `styles.css` | Design tokens, components, responsive layout (breakpoints 640, 768, 1024, 1280) |
| `domain.js` | Rules, scoring, sample data, offline AI, prompts, `ai()` helper |
| `ui.js` | Icons, components, navigation, sheets, undo, global events |
| `views-hm.js` | Hiring manager: home, AI-first request, candidate review and decisions |
| `views-ta.js` | Recruiter: Today, requisitions, pipeline, company, action sheets |
| `views-cand.js` | Candidate: start, import, profile and preferences, jobs and matching, apply, applications |
| `api/claude.js` | Vercel function that calls the Anthropic Messages API |

Plain scripts, no framework, no dependencies. It uses no ES modules, so opening `index.html` directly should also work in sample mode (not tested that way; the local server above is the tested route).

## Before real candidates use it

- Add authentication and a database. Today the data lives in one browser.
- Get legal review for consent, retention, and India's DPDP Act obligations.
- Keep the human decision step. Do not add automatic rejection.
- Test with a screen reader and on real devices. Text and control colours were checked against WCAG AA contrast (text at least 5.7:1, field borders 3.3:1), and sheets trap focus, close on Escape and return focus. There has been no formal accessibility audit.

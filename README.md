<div align="center">

# Meridian

**An AI-powered freelance career assistant — from resume to sent application.**

Parse your resume, discover live jobs, score how well you fit them, and generate
grounded application material you can actually send.

[![Status](https://img.shields.io/badge/status-in%20development-blue)]()
[![Tests](https://img.shields.io/badge/tests-243%20passing-brightgreen)]()
[![Modules](https://img.shields.io/badge/modules-6%20of%2010-orange)]()
[![License](https://img.shields.io/badge/license-academic-lightgrey)]()

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)]()
[![Node.js](https://img.shields.io/badge/Node.js-Express%205-339933?logo=nodedotjs&logoColor=white)]()
[![Python](https://img.shields.io/badge/Python-FastAPI-3776AB?logo=python&logoColor=white)]()
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)]()

Final Year Project · BS Computer Science · SZABIST University, Karachi

</div>

---

<div align="center">
  <img src="docs/screenshots/studio-generated.png" alt="Meridian Application Studio" width="880">
</div>

---

## What it does

Freelancers and job seekers repeat the same loop: find a listing, judge whether
they fit it, rewrite their resume for it, write a cover letter, send it, and try
to remember what they sent to whom. Meridian automates the mechanical parts of
that loop while keeping the human in control of everything that matters.

| | |
|---|---|
| **Resume intelligence** | Extracts text and skills from a PDF resume using PyMuPDF and a spaCy `PhraseMatcher`, with ambiguity handling so "Go" in "go to market" is not logged as a programming language. |
| **Live job discovery** | Pulls listings from the RapidAPI JSearch API, de-duplicated on URL, with a built-in sample mode so development and demos never depend on a quota or a network. |
| **Hybrid matching** | Scores every job as **70% skill overlap + 30% TF-IDF cosine similarity**, and tells you *which* skills you are missing — advice, not just a number. |
| **Application Studio** | Generates cover letters, freelance proposals and tailored resumes through an LLM gateway with automatic multi-model fallback, grounded strictly in your own resume. |
| **Application tracking** | Every saved item moves through draft → sent → interviewing → archived, searchable by job title or company. |

Everything the AI writes is explicitly a **draft for review**. It is told never
to invent experience, it leaves `[PLACEHOLDERS]` rather than guessing, and the UI
highlights each one before you send anything.

---

## Project status

Built in sequenced modules, each with its own test gate before the next begins.

| Module | Scope | Status | Tests |
|---|---|:---:|---|
| 0 | Repo hygiene, migrations, environment setup | ✅ Done | `npm run doctor` |
| 1 | Email delivery, OTP, auth hardening | ✅ Done | 27 passing |
| 2 | Resume upload, parsing, file access lockdown | ✅ Done | 39 passing |
| 3 | Frontend data integrity | ✅ Done | included above |
| 4 | Job Discovery (REQ-5.x) | ✅ Done | 46 passing |
| 5 | Hybrid Matching (REQ-6.x) | ✅ Done | included above |
| 6 | Application Studio (REQ-7.x–9.x) | ✅ Done | 107 passing |
| 7 | Communication Hub — Gmail sync | ⬜ Not started | — |
| 8 | WhatsApp job leads (read-only) | ⬜ Not started | — |
| 9 | Auto-Apply assistant + Junni chatbot | ⬜ Not started | — |
| 10 | Analytics and notifications | ⬜ Not started | — |

**243 automated tests pass, 0 fail** — 219 API/integration tests plus 24
browser tests driven through Playwright.

Unbuilt features are marked as locked in the sidebar rather than linking to an
empty placeholder, so the UI never implies something that is not there.

---

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/dashboard.png" alt="Dashboard"><br><em>Dashboard — real counts only, no invented figures</em></td>
<td width="50%"><img src="docs/screenshots/jobs-matches.png" alt="Jobs and matches"><br><em>Jobs &amp; Matches — score rings, filters, skill gaps</em></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/match-detail.png" alt="Match detail"><br><em>Match detail — the arithmetic behind every score</em></td>
<td width="50%"><img src="docs/screenshots/studio-history.png" alt="Application history"><br><em>Application Studio — history and lifecycle tracking</em></td>
</tr>
</table>

---

## Architecture

A polyglot service-oriented design: each language does what it is best at, and
the two backend services share one PostgreSQL database.

```mermaid
flowchart LR
    subgraph Client
        UI["React 19 + Vite<br/>:5173"]
    end

    subgraph Server["Private network"]
        API["Node.js + Express 5<br/>:5000<br/><br/>auth · orchestration<br/>persistence · access control"]
        AI["Python + FastAPI<br/>:8000<br/><br/>NLP · matching<br/>LLM gateway"]
    end

    DB[("PostgreSQL 16<br/>10 tables")]

    JS["RapidAPI JSearch"]
    OR["OpenRouter<br/>multi-model fallback"]
    SMTP["SMTP"]

    UI -->|"JWT · REST"| API
    API -->|"X-Internal-Key"| AI
    API --> DB
    AI --> DB
    API --> JS
    API --> SMTP
    AI --> OR
```

**Why two backend services.** The NLP work — PyMuPDF text extraction, spaCy
phrase matching, scikit-learn TF-IDF — has no good equivalent in the Node
ecosystem, and the API layer is far more natural in Express. Rather than
compromise on either, each runs where it belongs.

The AI service binds to `127.0.0.1` and requires a shared secret on every
request, so it is never reachable from the public internet (SRS 3.4, 5.3).

### Request flow: generating a cover letter

```
Browser  ──POST /api/proposals/generate──▶  Node
                                             │  verify JWT, load active resume
                                             │  check a match record exists (BR-3)
                                             ▼
                              Python  ◀──X-Internal-Key──
                                 │  build grounded prompt from resume + job + match
                                 ▼
                          OpenRouter  ──try model 1 → 429 → model 2 → 200──▶
                                 │
                                 ▼  text + which model answered
                              Node ──▶ Browser   (nothing saved until "Save")
```

---

## Tech stack

**Frontend** — React 19, Vite 6, React Router 7, Axios, Lucide icons.
No UI framework: a custom design system ("Aurora Obsidian") built on CSS
variables, with light and dark themes.

**Backend** — Node.js, Express 5, PostgreSQL via `pg`, JWT auth, bcrypt,
Multer uploads, Nodemailer. Layered as router → controller → service →
repository, so business rules never live in route handlers and SQL never
leaks upward.

**AI service** — Python, FastAPI, PyMuPDF, spaCy (`en_core_web_md`),
scikit-learn, psycopg2.

**Database** — PostgreSQL 16, 11 versioned migrations applied through a
ledger table, with partial unique indexes enforcing rules like "one active
resume per user" at the database level rather than in application code.

---

## Features in detail

<details>
<summary><b>Authentication &amp; account security</b></summary>

- Email OTP verification on signup and password reset
- Codes generated with `crypto.randomInt`, compared with `timingSafeEqual`
- Attempt limits, resend cooldowns, and identical responses for registered and
  unregistered emails so the endpoint cannot be used to enumerate accounts
- Passwords hashed with bcrypt; JWT on every route except signup and login
- Development mode prints OTPs to the terminal — no SMTP account needed to work
  on the project

</details>

<details>
<summary><b>Resume parsing</b></summary>

- PDF, DOC and DOCX accepted up to 5 MB; file type verified by **magic bytes**,
  not by the extension or the browser-supplied MIME type
- Stored under unguessable generated filenames, served only through an
  authenticated, ownership-checked route
- Text extracted with PyMuPDF; skills matched with a spaCy `PhraseMatcher`
- Ambiguous skill names (`Go`, `Rust`, `Swift`, `React`, `R`, `C#`) require
  supporting context before being recorded
- Scanned image PDFs are detected and reported clearly rather than silently
  producing an empty skill list

</details>

<details>
<summary><b>Job discovery</b></summary>

- Searches RapidAPI JSearch using the skills from your active resume
- De-duplicated on the `job_url` unique index via `ON CONFLICT DO NOTHING`
- Listings with no apply link are dropped rather than shown as dead ends
- `JSEARCH_MODE=mock` serves built-in samples; those are badged **SAMPLE** in
  the UI and stored with `source = 'sample'`, so test data can never be
  mistaken for a real listing

</details>

<details>
<summary><b>Hybrid matching</b></summary>

- `score = 0.70 × skill_coverage + 0.30 × tfidf_cosine`
- Skill coverage is *coverage*, not Jaccard: a long job description should not
  dilute a candidate who genuinely has the required skills
- When a job lists no extractable skills, the score falls back to 100% TF-IDF
  rather than reporting a misleading zero
- Results upsert on `(user_id, resume_id, job_id)`, so re-running is safe and
  switching your active resume never overwrites another resume's scores
- Aggregated skill gaps turn a score into advice: *"Docker appears in 7 of your
  12 matches"*

</details>

<details>
<summary><b>Application Studio</b></summary>

- Cover letters, freelance proposals, and tailored resumes
- Requires an existing match record before generating (BR-3) — the match data is
  what tells the model which skills to lead with and which gaps to avoid
  overclaiming
- Tailored resumes must return a fixed JSON structure, validated before use;
  malformed output is rejected and nothing is stored
- Every keyword the model introduced is listed for your approval
- Nothing is saved until you click **Save**
- Edit, copy, export to PDF, and track through four lifecycle states

</details>

<details>
<summary><b>LLM gateway with multi-model fallback</b></summary>

One reusable function handles every AI request in the system. It walks an
ordered chain of models and classifies failures rather than blindly retrying:

| Failure | Behaviour | Reason |
|---|---|---|
| `401` `402` `403` | **Stop immediately** | Account-wide — every model returns the same answer, and retrying burns the daily allowance |
| `429` `404` `5xx` timeout | **Try the next model** | Per-model — another model may well be up |
| `400` `422` | **Stop immediately** | A malformed request fails identically against every model |

Runs in **mock mode without an API key**, returning clearly-labelled placeholder
text so the whole feature can be developed and demonstrated for free.

</details>

---

## Quick start

### Prerequisites

- Node.js 18+
- Python 3.10+
- PostgreSQL 14+

### 1. Database

```bash
createdb meridian_db_fvp
```

### 2. Backend

```bash
cd Backend
npm install
cp .env.example .env          # fill in DB_* and JWT_SECRET
npm run migrate               # applies all 11 migrations
npm run dev                   # http://localhost:5000
```

`npm run doctor` reports exactly which tables, columns and indexes are present
if anything looks wrong.

### 3. AI service

```bash
cd freelance-assistant-ai
pip install -r requirements.txt
python -m spacy download en_core_web_md
cp .env.example .env          # INTERNAL_API_KEY must match Backend/.env
python main.py                # http://127.0.0.1:8000
```

> **The two `.env` files must agree** on `INTERNAL_API_KEY` and every `DB_*`
> value. A mismatch is the single most common setup problem, and it surfaces in
> the UI as a vague "could not extract skills" while the real error sits in the
> backend terminal.

### 4. Frontend

```bash
cd freelance-ai-frontend
npm install
npm run dev                   # http://localhost:5173
```

No API keys are required to run the project. Email prints OTPs to the terminal,
job discovery serves sample listings, and the Application Studio returns
labelled placeholder text until you add an OpenRouter key.

---

## Configuration

Full variable tables are in [`docs/SETUP.md`](docs/SETUP.md). The ones worth
knowing about:

| Variable | Where | Effect |
|---|---|---|
| `MAIL_TRANSPORT=console` | `Backend/.env` | OTPs print to the terminal; no SMTP account needed |
| `JSEARCH_MODE=mock` | `Backend/.env` | Serves sample jobs instead of calling RapidAPI |
| `INTERNAL_API_KEY` | **both** `.env` files | Shared secret between Node and Python — must match |
| `OPENROUTER_API_KEY` | `freelance-assistant-ai/.env` | Blank = mock mode |
| `OPENROUTER_MODELS` | `freelance-assistant-ai/.env` | Ordered fallback chain |

### Enabling real AI generation

1. Create a key at **openrouter.ai → Settings → Keys**. Set a credit limit on it.
2. Add it to `freelance-assistant-ai/.env` as `OPENROUTER_API_KEY`.
3. Verify before relying on it:

   ```bash
   cd freelance-assistant-ai
   python test_openrouter.py
   ```

   This reports whether the key is valid, how much of today's allowance remains,
   and whether a real generation succeeds — with a specific fix for each failure.

> **On the free tier:** models ending in `:free` cost nothing per token, but are
> capped at 20 requests/minute and 50/day (rising permanently to 1,000/day once
> $10 of credits has been purchased). That daily counter is **account-wide and
> shared across every free model**, so a longer fallback chain does not raise the
> cap — it exists to survive a model being down, retired or overloaded.

---

## Testing

```bash
cd Backend

npm test                # all four suites — 219 tests
npm run test:auth       # OTP, login, routing
npm run test:resume     # upload, parsing, access control
npm run test:jobs       # discovery and matching
npm run test:studio     # Application Studio
```

The AI service must be running. For the Application Studio's provider-failure
tests, also start the local fake provider:

```bash
npm run fake-openrouter      # scriptable stand-in on :8899
```

Provider failures cannot be tested against the real API — you cannot ask
OpenRouter for a `402`, each attempt would spend one of the day's 50 free
requests, and results would depend on which models happen to be up. The fake
provider returns whatever status the test asks for, and the code under test is
unchanged and unaware.

The suites verify behaviour rather than shape: match arithmetic is checked
against a hand calculation, cross-user access is attempted and must return 404,
SQL injection is attempted against the status field, and the "nothing is saved
before you click Save" rule is asserted against the database, not the response.

---

## Project structure

```
Backend/                       Node.js API
├── config/                    Database pool
├── controllers/               HTTP in, HTTP out
├── services/                  Business rules
│   ├── jsearchClient.js       JSearch fetch + normalise
│   ├── matchService.js        Matching orchestration
│   └── proposalService.js     Application Studio
├── repositories/              SQL, one per table
├── middleware/                Auth, uploads, rate limits, errors
├── migrations/                11 versioned SQL migrations
├── sql/                       Drop-and-recreate schema scripts
└── scripts/                   migrate · doctor · test suites

freelance-assistant-ai/        Python AI service
├── main.py                    FastAPI routes
├── extractor.py               PDF text extraction
├── skill_extractor.py         spaCy skill matching
├── matcher.py                 Hybrid scoring
├── llm_gateway.py             OpenRouter gateway + fallback
├── prompts.py                 Grounded prompts + validation
└── test_openrouter.py         Live key check

freelance-ai-frontend/         React client
└── src/
    ├── pages/                 Dashboard · Resume · Jobs · Studio · Profile
    ├── components/            AppShell · ErrorBoundary · ProtectedRoute
    ├── context/               Auth · Theme
    └── services/api.js        Axios client

docs/
├── SETUP.md                   Detailed setup and troubleshooting
└── screenshots/
CHANGELOG_FIXES.md             Every change, with the reasoning
```

---

## Design decisions worth reading

A few choices that are not obvious from the code, recorded so they can be
defended rather than rediscovered.

**An invalid LLM API key returns `502`, never `401`.** The Axios interceptor
clears the session and redirects to `/login` on any `401`. Returning `401` for a
bad server-side key would throw the user to the login screen over a
misconfiguration they cannot fix, and the real cause would never reach the
screen. There is a test that fails if this regresses.

**Mock data is labelled at every layer it passes through.** Sample jobs carry
`source = 'sample'` in the database and a **SAMPLE** badge in the UI; mock AI
output sets `is_mock` and is badged too. This followed a real incident during
development: unlabelled sample jobs looked live, and clicking Apply led to
`example.com`.

**Grounding is three layers, and the limits are stated.** The model is
instructed not to invent facts; it receives only the resume, the job and the
match data — never the user's name, email or phone, so it cannot fill a
letterhead from context; and structured output is mechanically validated.
Structure is checkable, truthfulness is not — the user is the final check, which
is what the SRS requires.

**"No active resume" returns an empty list, not a `400`.** An empty state is not
a malformed request. The earlier behaviour painted every new user's console red
on first load.

**The rate limiter is keyed per account, not per IP.** A campus NAT would
otherwise put every student behind one shared quota.

**Database constraints enforce business rules.** "One active resume per user" is
a partial unique index, not an application check, so a race between two requests
cannot produce two active resumes.

---

## Known deviations from the approved proposal

Recorded honestly rather than quietly worked around.

1. **PostgreSQL instead of Microsoft SQL Server.** The approved proposal names
   SQL Server; the SRS and implementation both use PostgreSQL. Sharing one
   database between a Node service and a Python service is cleaner with `pg` and
   `psycopg2` than with an ODBC layer. *Needs formal supervisor sign-off.*

2. **The default LLM named in all three documents is retired.** The SRS, report
   and proposal all specify `google/gemini-2.0-flash-001`. No provider has served
   that model on OpenRouter since 6 July 2026, so it returns `404` on every call.
   The architecture those documents describe — one gateway function, automatic
   fallback — is implemented exactly as written; only the model ids were
   replaced. *Needs formal supervisor sign-off.*

3. **Email OTP verification is implemented but absent from the SRS**, which
   describes a single-step signup in section 4.1. The SRS needs a feature section,
   REQ IDs, and `Email_OTPs` added to its table list.

Open requirement contradictions and remaining limitations are tracked in
[`CHANGELOG_FIXES.md`](CHANGELOG_FIXES.md).

---

## Team

| | |
|---|---|
| **Abdul Wajid** | 2380273 |
| **Junaid Bin Waqar** | 2380233 |
| **Supervisor** | Dr. Muhammad Danish Khan |

Submitted in partial fulfillment of the requirements for the degree of Bachelor
of Science in Computer Science, Faculty of Computing and Engineering Sciences,
SZABIST University, Karachi Campus.

---

## License

Academic project submitted for degree requirements. Not licensed for commercial
use or redistribution.

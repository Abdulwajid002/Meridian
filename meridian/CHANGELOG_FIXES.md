# Meridian — Corrections applied (Modules 0–3)

Audit date: 2026-11-28. Every change below was verified against a live
PostgreSQL 16 database with all three services running. **27 automated tests
pass, 0 fail.**

Modules 4 (Job Discovery) and 5 (Hybrid Matching) are new features and have
**not** been started.

---

## Before you run anything

1. **Revoke the Gmail App Password and rotate the Postgres password** that were
   committed in the original `Backend/.env`. Both values left your machine
   inside that zip, so treat them as public. (They are deliberately not
   reprinted here — this file is meant to be committed.)
2. `.env` files are no longer in the package. Copy each `.env.example` and fill
   it in.
3. Run `node scripts/migrate.js` before starting the backend.

Setup instructions are in `README.md`.

---

## Verification summary

| Check | Result |
|---|---|
| All 10 migrations apply to an empty database | 10/10 applied |
| Migrations are idempotent (safe to re-run) | all skipped on second run |
| One-active-resume constraint rejects a second active row | rejected by `idx_resumes_one_active` |
| `job_matches` allows two resumes to score the same job | allowed |
| `job_matches` rejects an exact duplicate | rejected by 3-column index |
| `job_url` de-duplication | `ON CONFLICT DO NOTHING`, count stays 1 |
| Frontend production build | 1661 modules, no errors |
| Auth / OTP / routing test suite | 27 passed, 0 failed |
| Cross-user resume download | 404 |
| Anonymous access to old `/uploads` path | 404 |
| `.exe` renamed to `.pdf` | rejected by magic bytes |
| Scanned-image PDF | 422 (was incorrectly 500) |
| AI service without internal key | 401 |
| AI service, resume belonging to another user | 404 |
| `NODE_ENV=production` hides stack traces | no `stack` field in response |
| Real CV parsed | 26 skills, phone + LinkedIn + GitHub correct |

---

## Module 0 — Repo hygiene and schema recovery

**New files**

| File | Purpose |
|---|---|
| `.gitignore` | Excludes `.env`, `node_modules`, `dist`, `uploads`, `__pycache__`. There was no `.gitignore` anywhere before. |
| `Backend/migrations/001…010_*.sql` | The schema for all 10 tables. Previously only `email_otps` had a script, so 9 tables existed nowhere in the repo. |
| `Backend/scripts/migrate.js` | Applies migrations in order inside transactions, records them in `schema_migrations`, skips what is already applied. Satisfies SRS 5.4 and 6.1. |
| `README.md` | The setup guide SRS 2.6 requires: every environment variable, commands for all services. |
| `freelance-assistant-ai/.env.example` | Did not exist. |
| `freelance-ai-frontend/.env.example` | Did not exist. |

**Changed**

- `Backend/.env.example` — added the missing `EMAIL_*`/`SMTP_*` and
  `INTERNAL_API_KEY` entries. A teammate copying the old file got a backend
  that could not send mail, with no hint why.
- `freelance-assistant-ai/requirements.txt` — added **`spacy`** (imported by
  the code but never installed, so the NLP pass silently never ran),
  `scikit-learn` and `numpy` for Module 5.
- Deleted `Backend/scripts/migrate_otps.js`, superseded by `003_email_otps.sql`.
- Removed the committed CV from `Backend/uploads/` and the committed `dist/`.

**Schema additions beyond a straight recovery**

- `resumes.manual_skills` — REQ-4.7 requires letting users add a skill;
  manual skills now persist in their own column.
- `email_otps.attempts` — backs the brute-force lock.
- `idx_resumes_one_active` — partial unique index, so SRS 6.1's "only one
  active resume per user" is enforced by the database, not just by code.
- `job_matches` unique on `(user_id, resume_id, job_id)` — three columns. The
  Nexus report documents the two-column version breaking scoring when a user
  switches active resume.
- `jobs.job_url` unique — makes REQ-5.2 de-duplication race-free.
- `whatsapp_jobs.message_hash` unique — de-duplicates forwarded group posts.
- `gmail_tokens` columns named `*_enc` with `token_iv` and `token_auth_tag`,
  so the AES-256-GCM requirement in SRS 5.3 is visible in the schema.
- CHECK constraints on `resumes.status`, `proposals.status` (BR-4),
  `emails.direction`, `emails.category` and `job_matches.match_score`.

---

## Module 1 — Email delivery and auth hardening

### The SMTP problem

`emailService.js` used `service: 'gmail'`, which forces `smtp.gmail.com:465`
and silently ignores any host or port set alongside it. It was pointed at
`bsse2380273@szabist.pk` — an institutional address. That fails outright if the
domain is not hosted on Google, and also fails if it is on Google Workspace but
the campus admin has disabled App Passwords, which is the usual default.

Three things made the cause invisible:

- No `transporter.verify()` anywhere, so nothing checked the connection.
- The OTP row was written **before** the send was awaited, so a failed send
  left a valid code in the database that the user never received. That is why
  it looked like "the flow works but no email arrives".
- The nodemailer error carried no `statusCode`, so `errorMiddleware` flattened
  it into a generic 500 and the real SMTP response never reached the terminal.

### What changed

| File | Change |
|---|---|
| `services/emailService.js` | Rewritten. Generic SMTP transport configured from env — works with any provider. `MAIL_TRANSPORT=console` prints the OTP to the terminal instead of sending, so development needs no mail server and a dead network cannot break a demo. `verifyTransport()` runs at startup. Failures are wrapped with a 502 and a readable reason, and the real SMTP code is logged. Styles inlined, because Gmail and Outlook strip `<style>` from the head. Plain-text alternative added for deliverability. |
| `scripts/test_smtp.js` | **New.** Prints the full SMTP conversation and the actual error code, with a table mapping `EAUTH` / `ECONNREFUSED` / `ESOCKET` to what to do. Warns if Node is below 20, which `nodemailer@10` requires. |
| `services/authService.js` | Rewritten — see below. |
| `repositories/otpRepository.js` | `createOtp` now transactional. `findValidOtp` no longer takes the submitted code, so a mismatch can be counted. Added `recordFailedAttempt`, `findLatestForCooldown`, `deleteExpired`. |
| `middleware/rateLimitMiddleware.js` | **New.** In-process limiter, no new dependency. Login 10/15min; OTP requests 5/hour; OTP verifies 10/15min; general API 300/15min. |
| `utils/validators.js` | **New.** Email format (REQ-1.2 required it and there was none), password policy, OTP format, name length. |
| `middleware/errorMiddleware.js` | Reads `err.statusCode` directly instead of inferring from `res.statusCode`. Logs 5xx server-side. Inverted the production default, so a missing `NODE_ENV` suppresses stack traces rather than leaking them. |
| `controllers/authController.js` | Simplified to pass-throughs. |
| `routes/authRoutes.js` | Rate limiters attached. |
| `server.js` | Required-env check at boot, security headers, body-size caps, DB and schema verification at startup, `emailService.verifyTransport()`, `unhandledRejection` handler. |

### Auth fixes in `authService.js`

| Issue | Before | After |
|---|---|---|
| OTP randomness | `Math.random()` | `crypto.randomInt` |
| Code comparison | `===` | `crypto.timingSafeEqual` |
| Send ordering | row written, then email sent | email sent, then row written |
| Brute force | unlimited guesses | locked after `OTP_MAX_ATTEMPTS`, code destroyed |
| Resend throttle | client-side 60s timer only | enforced server-side |
| User enumeration | 404 "No account found with this email address" | identical response either way |
| Email validation | none | `requireEmail()` everywhere |
| Password policy | 6 characters, no composition rule | 8 characters, letter + digit |
| Signup race | none | re-checks the email between step 1 and 2 |

Client-side password checks in `Register.jsx` and `ForgotPassword.jsx` were
updated from 6 to 8 to match.

---

## Module 2 — File access lockdown

### The resume exposure

`server.js` had `app.use('/uploads', express.static(...))` with no
authentication. Filenames were `resume_<userId>_<timestamp>_<originalName>` —
trivially enumerable — and a real CV was committed in that folder. This
violated SRS 5.3 (JWT on all non-auth routes; every query filtered by user id)
and BR-1.

| File | Change |
|---|---|
| `server.js` | Static mount removed, with a comment recording what it broke. |
| `routes/resumeUploadRoutes.js` | `router.use(protect)` on the whole router. Added `GET /:id/download`, `POST /:id/skills`, `DELETE /:id/skills/:skill`. |
| `controllers/resumeUploadController.js` | Added `downloadResume` (correct content type, sanitised `Content-Disposition`, `no-store`), `addManualSkill`, `removeManualSkill`. |
| `services/resumeService.js` | `getResumeFileForDownload` verifies ownership and confines the path to the uploads directory. AI dispatch now sends `{resume_id, user_id}` with the shared secret and a 30s timeout, and marks the resume `failed` on error instead of leaving it `pending` forever. Upload wrapped in a transaction; the file is removed from disk if the DB insert fails. |
| `repositories/resumeRepository.js` | `createActiveResume` and `setActiveResume` are transactional. Every mutation now filters on `user_id`. Added `updateStatus`, `updateManualSkills`, `getStatsForUser`. |
| `middleware/resumeUploadMiddleware.js` | Filenames are now `resume_<timestamp>_<16 random bytes><ext>` — unguessable, and carry no user id. Added `verifyMagicBytes` (PDF `%PDF`, DOCX `PK\x03\x04`, DOC OLE2) and `handleUploadErrors`. Rejected files are deleted rather than left on disk. |

### AI service

`main.py` accepted a caller-supplied `file_path`, bound `0.0.0.0`, set
`allow_origins=["*"]`, and had no authentication — an unauthenticated
arbitrary file read for anyone who could reach port 8000.

| Change | Detail |
|---|---|
| Request contract | `{resume_id, user_id}`; the path is resolved from the database, scoped to the owner |
| Authentication | `X-Internal-Key` shared secret required; refuses with 503 if unconfigured rather than defaulting to open |
| Binding | `127.0.0.1` by default, with a warning if set to `0.0.0.0` (SRS 3.4) |
| CORS | driven by `ALLOWED_ORIGINS`, empty by default |
| Path safety | confined to `Backend/uploads` |
| **`except HTTPException: raise`** | Added before the general handler. Without it the deliberate 422 for a scanned PDF was caught by `except Exception` — `HTTPException` subclasses `Exception` — and re-raised as a 500. |
| Failure handling | rolls back first, and writes the failure on a fresh connection |
| NFR-P5 | the 50,000-character cap is applied before **both** extraction passes; previously only the spaCy pass respected it while the regex pass scanned the whole document with 90+ patterns |
| DOC/DOCX | returns 415 with a clear message rather than a silent `failed` |

### `skill_extractor.py`

| Issue | Fix |
|---|---|
| spaCy pass never ran | `spacy` added to requirements; load reports its state instead of failing silently |
| Pass 2 was useless | replaced single-token comparison with `PhraseMatcher`, so multi-word skills like "Machine Learning" match; POS filtering now **rejects** false positives rather than adding duplicates |
| Phone regex matched dates and CGPAs | prefers a number next to a contact label, requires 10–15 digits, rejects year ranges and concatenated years |
| Email domain became the portfolio URL | matches preceded by `@` are skipped, along with known platforms and `.js`/`.ts`/`.py`/`.net` library names |

Verified: on a sample CV the spaCy pass correctly drops "Go" matched from
"go-to person" and "go live", while keeping it in "written in Go and Rust".
`2021 - 2025`, `CGPA: 3.42 / 4.00` and `Page 1 of 2` are all rejected as phone
numbers.

---

## Module 3 — Honest frontend

### The fake data

`Resume.jsx` ended its skills chain with a hardcoded fallback:

```javascript
: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'REST APIs', 'Python', 'Git', 'Docker'];
```

When extraction returned nothing, the page showed eight invented skills as
though parsed from the user's CV. There was also a hardcoded education block
("BS Computer Science · SZABIST · 2022 – 2026") and
`displayName = user?.full_name || 'Abdul Wajid'` in both pages.

`Dashboard.jsx` was 830 lines that made **zero API calls** — every KPI, the
"+12 new matched today", the 74% average score, three invented job cards with
company names and match percentages, and a notification badge hardcoded to
`'4'`.

| File | Change |
|---|---|
| `components/AppShell.jsx` | **New.** Shared sidebar, user card and top bar, extracted from ~250 lines duplicated across both pages. Unbuilt sections render as locked with a padlock and the module number, instead of 9 of 10 links silently pointing at `/dashboard`. Aurora Obsidian styling unchanged. |
| `pages/Dashboard.jsx` | Rewritten against `GET /api/users/dashboard`. Real resume and skill counts; jobs and matches show a locked state naming the module that will deliver them, rather than a fabricated figure. |
| `pages/Resume.jsx` | Rewritten. Fake fallbacks removed; real empty, failed and zero-skill states. Manual skills persist via the API and display alongside extracted ones, visually distinguished. Download button wired. Polling capped at 24 attempts with a message naming the likely cause. |
| `pages/Profile.jsx` | **New.** SRS 4.3 is a documented feature whose backend already existed but which had no page. Flags auto-filled fields so the heuristic phone number gets checked. |
| `components/ErrorBoundary.jsx` | **New.** A render error previously blanked the page with nothing but a console message. |
| `App.jsx` | Added `/profile`, wrapped in the error boundary, replaced the catch-all redirect with a real 404. |
| `context/AuthContext.jsx` | `logout` defined before use and in the effect's deps; added `refreshUser()`; `localStorage` reads wrapped in try/catch, since a corrupt value used to throw inside a `useState` initialiser and blank the app. |
| `services/api.js` | `baseURL` reads `VITE_API_URL`, defaulting to `/api`, so the Vite proxy is actually used. Added `apiErrorMessage()` so the API's own message reaches the user instead of "Request failed with status code 429". |
| `services/userService.js` | Added `getDashboardStats`, scoped by `user_id`. Jobs and matches report `available: false` until Modules 4 and 5, so the UI never presents an empty table as a measurement. |

---

## Troubleshooting

### `column "attempts" of relation "email_otps" does not exist`

This was a bug in the first version of these migrations, fixed on 2026-11-29.

Your `email_otps` table already existed, created by the original
`scripts/migrate_otps.js`, and held rows whose `purpose` value did not match
the two the new CHECK constraint allowed. Because each migration runs inside a
single transaction, that constraint failing rolled back the
`ALTER TABLE ... ADD COLUMN attempts` above it — and `migrate.js` then aborted,
so migrations 004 through 010 never ran either. The server started against a
half-migrated database and failed on the first OTP insert.

**Fix:** pull the updated `002_resumes.sql`, `003_email_otps.sql`,
`006_proposals.sql` and `008_emails.sql`, then re-run:

```bash
cd Backend
node scripts/migrate.js --status
node scripts/migrate.js
```

`--status` will show `CHANGED SINCE APPLIED` for the files that were edited;
re-running is safe, as every statement is guarded.

What the updated migrations do differently:

- **Ephemeral data is cleaned, not preserved.** `email_otps` rows all expire
  within minutes, so expired rows are deleted, `purpose` is upper-cased (a
  legacy lowercase `signup` becomes `SIGNUP`), and anything still invalid is
  deleted. The user just requests a new code.
- **Real data is never deleted.** For `resumes`, `proposals` and `emails`, a
  CHECK constraint is added *only* if no existing row violates it. Otherwise
  the migration prints a `NOTICE` naming the offending values and carries on,
  so one unexpected value cannot block the other nine migrations. Fix those
  rows and re-run, and the constraint gets added.
- **Duplicate active resumes are repaired.** `CREATE UNIQUE INDEX` on
  `(user_id) WHERE is_active` would fail if a user already had two active
  resumes. The migration now deactivates all but the most recently uploaded
  one first. No resume is deleted, and you can re-activate a different one
  from the UI.

Verified by reproducing your exact failure on a legacy-shaped database, then
confirming the updated migrations take it to all 10 tables with the `attempts`
column present.

### Other things worth knowing

- **The OTP request limit is 5 per hour per email address.** Repeated testing
  trips it. Restart the backend to clear the in-memory counters.
- **`node scripts/migrate.js --status`** is the fastest way to see whether a
  database is fully migrated.
- **The startup banner** reports how many of the 10 tables are present. If it
  says fewer than 10, run the migrations before anything else.

---

## One bug I introduced and fixed

The first version of the MIME check rejected `application/octet-stream`, which
browsers, curl and mobile clients all send for valid files. It blocked a
legitimate `.docx` upload during testing. The filter now treats unknown types
as unknown and defers to the magic-byte check, while still rejecting a
positively contradictory type. Verified: a real `.docx` is accepted, a fake one
is rejected, and a `.pdf` declared as `image/png` is rejected.

---

## Still outstanding

**Needs your supervisor**

1. The approved proposal names Microsoft SQL Server four times; the code and
   SRS use PostgreSQL. Get the change recorded.
2. The SRS has **no** OTP or forgot-password requirement — section 4.1
   describes a single-step signup. Add a feature section with REQ IDs, and add
   `Email_OTPs` to section 6.1's nine-table list.
3. `REQ-6.2`/`BR-8` (always 70/30) contradict `REQ-6.3` (TF-IDF only when no
   skills). Reword 6.3 as a fallback before implementing Module 5.
4. `REQ-5.4` (show 7 days) contradicts `REQ-5.6` (delete after 3 days).
5. The Nexus report. See the audit document.

**Needs code, later**

- Module 4: Job Discovery. Module 5: Hybrid Matching.
- `multer@1.x` is deprecated with known advisories; migrate to `2.x`.
- The rate limiter is in-process. Fine for the single-host demo the proposal
  scopes, but move to Redis if you ever run more than one Node process.
- AES-256-GCM encryption for Gmail tokens (Module 7) — columns are ready.
- `docker-compose.yml` (Module 10). `resumeService` no longer passes absolute
  paths between services, so containerising is now possible.

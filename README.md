# Axis: hospital operations platform

Axis helps a hospital's staff see where every patient and bed is. It also shows what the next few hours are likely to bring.

- Receptionists register patients, book appointments and admit people from the ER queue into beds.
- Doctors move patients between beds, discharge them and update their vitals.
- Admins see live occupancy, ER waits and department workload, plus alerts and bed recommendations from an hourly analytics job.

**Live demo:** https://axis-flame.vercel.app. Sign in with one of the demo logins at the bottom of this page.

**Stack:** React 19 + Vite + Tailwind + Recharts · Node.js + Express 5 · PostgreSQL (plain SQL with `pg`) · Python 3.12 + pandas · Vercel + Neon + GitHub Actions.

## Architecture

```
  Browser (React SPA)
      │  /api/*  (JWT in the Authorization header)
      ▼
  Express API  ───────────────►  PostgreSQL
  (Vercel function)   plain SQL     ▲   patients, beds, wards, doctors, appointments,
  auth · patients · beds ·          │   alerts, activity_log, er_visits,
  appointments · dashboard          │   analytics_results, analytics_runs
                                    │
  Hourly Python job ────────────────┘
  (GitHub Actions; schedule off in the demo)
    1. load the ER dataset into er_visits
    2. simulate the hours since the last run (demo activity)
    3. compute 11 analytics results → analytics_results
    4. raise / resolve alerts, write recommendations
    5. record the run in analytics_runs
```

The API and the Python job never call each other. They share the database. Bed moves are PL/pgSQL functions (`admit_patient`, `transfer_patient`, `discharge_patient`), so the API and the simulator use the same locking code.

## Data

**ER dataset.** [ER Wait Time](https://www.kaggle.com/datasets/rivalytics/er-wait-time) by Riv on Kaggle, CC BY-SA 4.0, is in `data/raw/`. It holds 5,000 **simulated** ER visits across 5 hospitals during 2024. Each visit has an urgency, the minutes spent at each stage (registration, triage, waiting for the doctor), the nurse-to-patient ratio and the outcome. Axis uses it as its **ER baseline**: how many people arrive, how urgent they are, how long they wait and how many get admitted. The charts built from it say "ER baseline · simulated public dataset (2024)".

Two findings from cleaning it:
- **The hour in `Visit Date` is noise.** Every hour of the day has 171–231 visits, and the hour has no link to the wait (correlation 0.005). The separate `Time of Day` column does carry the pattern: Early Morning 52 min average wait vs Evening 100 min. Axis uses the `Time of Day` bands. In IST they are Early Morning 05–08, Late Morning 08–12, Afternoon 12–17, Evening 17–21 and Night 21–05.
- **The file is UTF-8.** Read as cp1252, the hospital names come out garbled. The loader also checks that every visit's total wait equals the sum of its stages.

**Seed (`server/src/seed`).** This builds a hospital and 30 days of history from the baseline's own rates:
- 8 departments (7 inpatient + OPD), 9 wards and 200 beds (40 ICU, 128 General, 32 Private).
- 24 doctors on three shifts.
- About 1,000 patients and appointments.
- ER patients arrive at 13.7 per day, the dataset's rate, with its urgency mix and its admit rate per urgency.
- 25 planned admissions a day (surgery, transfers) fill the wards to a realistic occupancy. ER admissions alone (about 5 a day) would leave most beds empty.

**Simulator (`analytics/axis_analytics/simulate.py`).** This keeps the demo alive. Each run fills in the hours since the last one, capped at 24 hours. In each simulated hour:
- ER patients arrive.
- Planned admissions come in.
- Waiting patients get seen, admitted or leave.
- Inpatients go home.

All of it happens at the baseline's rates. Simulated events appear in the activity feed like any other.

## Analytics (Python, `analytics/axis_analytics`)

| Module | What it computes |
|---|---|
| `wait_times.py` | Wait distribution, minutes per stage by urgency, a day × time-of-day heatmap, waits by nurse ratio, left-without-being-seen rate |
| `patient_flow.py` | Visits per weekday, arrivals per hour for each day/time band, admit rate by urgency, length of stay by department (live) |
| `department_workload.py` | Efficiency scores per department (live, last 7 days), all 0–100 |
| `bed_allocation.py` | Expected ER admissions for the coming time bands, plus rule-based bed recommendations |
| `alerts.py` | Raises and resolves alerts from the current state |

**Efficiency scores:**
- **Throughput** = discharges in the last 7 days ÷ (beds × 7 ÷ 4.5). This is the department's turnover against a typical 4.5-day stay.
- **Wait score** = 100 − average ER wait ÷ 240 min × 100.
- **Bed use** = occupied ÷ beds.
- **Doctor load** = inpatients ÷ (on-duty doctors × 8).

**Expected ER admissions** = arrivals per hour for that weekday and time band × hours in the band × admit rate. Example: Saturday Evening = 1.11 × 4 h × 0.374 ≈ **1.66**.

**Recommendations** (rule-based, no machine learning):
- If fewer than 3 ICU beds are free, step stable ICU patients down to a ward.
- If expected admissions are more than the free General + Private beds, prepare discharges.
- If a ward is at 90% or more, send new admissions elsewhere.

## Alerts

| Alert | Raised when | Severity |
|---|---|---|
| `ward_full:<ward>` | ward ≥ 95% occupied | Critical |
| `ward_high:<ward>` | ward ≥ 90% occupied | Warning |
| `er_wait_high` | last-24 h ER wait > 1.5 × the dataset's average (82 min) | Warning |
| `bed_shortfall` | expected ER admissions this band > free General + Private beds | Critical |

- A unique index allows only one open alert per condition.
- An alert resolves itself when its condition clears.
- A dismissed alert stays dismissed while the condition still holds.

## Running locally

You need Node.js 20.19+ (or 22.9+, for `--env-file-if-exists`) and Python 3.12. Start in the repository root.

```bash
# 1. API dependencies and settings
cd server
npm install
cp .env.example .env          # then set JWT_SECRET to any long random string

# 2. Local Postgres (PGlite, no install needed). Leave it running in its own terminal.
npm run db                    # serves Postgres on 127.0.0.1:5433, data kept in server/.pglite

# 3. Schema and demo data (second terminal, in server/)
npm run migrate
npm run seed

# 4. The analytics job (in analytics/)
cd ../analytics
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt        # macOS/Linux: .venv/bin/pip
DATABASE_URL=postgres://postgres@127.0.0.1:5433/postgres .venv/Scripts/python -m axis_analytics.run
#   PowerShell: $env:DATABASE_URL="postgres://postgres@127.0.0.1:5433/postgres"; .venv/Scripts/python -m axis_analytics.run

# 5. The API (in server/) and the client (in client/), each in its own terminal
cd ../server && npm run dev   # http://localhost:5000
cd ../client && npm install && npm run dev   # http://localhost:5173 (proxies /api to :5000)
```

Run step 4 again whenever you like. Each run simulates the time since the last run and refreshes the analytics. `--no-simulate` skips the simulation.

## Tests

```bash
cd server && npm test                                   # 79 tests: API, auth, bed locking, metrics
cd analytics && .venv/Scripts/pip install -r requirements-dev.txt   # adds pytest
.venv/Scripts/python -m pytest -q                       # 43 tests: ETL, analytics, alerts, simulator, the whole job
cd client && npm run lint && npm run build
```

Both suites run against a real Postgres: an in-memory PGlite started for the test run. The tests check real SQL, constraints and the bed functions, not mocks. PGlite runs one transaction at a time, so a true two-transaction lock wait isn't exercised.

## Deploying

Three free services: **Neon** (Postgres), **Vercel** (the API and the client, as two projects) and **GitHub Actions** (the hourly job).

1. **Neon:** create a project. Copy the **pooled** connection string (the host contains `-pooler`).
2. **Schema and data, once, from your machine:** run `npm run migrate` and `npm run seed` in `server/`, with `DATABASE_URL` set to the Neon string.
3. **Vercel API project:** import this repo with **Root Directory `server`**. Set the env vars `DATABASE_URL` (Neon pooled) and `JWT_SECRET` (a long random string). `server/api/index.js` and `server/vercel.json` turn the Express app into one serverless function.
4. **Vercel client project:** Root Directory `client`. In `client/vercel.json`, replace `https://AXIS-API-DOMAIN.invalid` with the API project's URL (e.g. `https://axis-api-xyz.vercel.app`), and commit that **before** this branch reaches `main`. Until then the placeholder points at the reserved `.invalid` domain, which can never exist, so nothing can receive login traffic by mistake. The client then calls `/api/...` on its own domain, and Vercel forwards those calls to the API, so no CORS setup is needed.
5. **GitHub (optional):** the live demo runs the job only by hand, because nobody is using the demo to generate new activity. To make it hourly, add `DATABASE_URL` (the Neon string) in Settings → Secrets → Actions, uncomment the `schedule` block in `.github/workflows/analytics.yml`, and run **Hourly analytics** once from the Actions tab. After that it runs at :17 past every hour.

> With the schedule off, the "Analytics updated" label shows the time of the last manual run. If you turn the schedule on: GitHub pauses scheduled workflows in a repository with no commits for 60 days; re-enable the workflow in the Actions tab or push a commit.

## API

Every route except login needs `Authorization: Bearer <token>`. A ✎ marks routes that change data and check the user's role.

| Method & path | What it does | Who |
|---|---|---|
| `POST /api/auth/login`, `GET /api/auth/me` | Sign in (12 h JWT), current user | all |
| `GET /api/dashboard` | Stat cards, 7-day flow, department load, activity, analytics freshness | all |
| `GET /api/patients?status&search&departmentId&limit` · `GET /api/patients/queue` · `GET /api/patients/:id` | List, ER waiting queue, one patient | all |
| `POST /api/patients` ✎ | Register a patient | Receptionist, Admin |
| `PATCH /api/patients/:id` ✎ | Status, priority, vitals, condition, doctor | Doctor, Admin |
| `POST /api/patients/:id/admit` ✎ | Admit into a bed (`409 BED_TAKEN` if someone got there first) | Receptionist, Admin |
| `POST /api/patients/:id/transfer` · `/discharge` ✎ | Move to another bed, or discharge | Doctor, Admin |
| `GET /api/departments` · `/doctors` · `/beds` · `/beds/summary` | Resources and the bed map | all |
| `GET /api/appointments?date` · `POST` ✎ · `PATCH /:id` ✎ | Calendar, booking (`409 DOCTOR_BUSY` on overlap) | Receptionist, Admin (+ Doctor for PATCH) |
| `GET /api/alerts` · `GET /api/alerts/recommendations` · `POST /api/alerts/:id/dismiss` ✎ | Open alerts, bed recommendations, dismiss | all / Admin |
| `GET /api/analytics/trends?days` · `/status` · `/:key` | Live admissions vs discharges, last run time, one computed result | all |

## Demo logins

All three use the password `password123`.

| Role | Email | Can |
|---|---|---|
| Admin | `admin@axis.health` | everything, including dismissing alerts |
| Doctor | `doctor@axis.health` | edit patients, transfer and discharge |
| Receptionist | `reception@axis.health` | register patients, admit from the queue, book appointments |

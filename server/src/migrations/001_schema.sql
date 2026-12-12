-- Axis schema. IDs are readable text (PX-0001, BED-100, ...) so they show up nicely in the UI.

CREATE TABLE users (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          text NOT NULL CHECK (role IN ('Admin', 'Doctor', 'Receptionist')),
  avatar        text NOT NULL
);

CREATE TABLE departments (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  color       text NOT NULL,
  kind        text NOT NULL CHECK (kind IN ('inpatient', 'outpatient')),
  daily_slots int            -- outpatient capacity (OPD); inpatient capacity = number of beds
);

CREATE TABLE wards (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  department_id text NOT NULL REFERENCES departments(id)
);

CREATE TABLE doctors (
  id             text PRIMARY KEY,
  name           text NOT NULL,
  department_id  text NOT NULL REFERENCES departments(id),
  specialization text NOT NULL,
  status         text NOT NULL CHECK (status IN ('Available', 'In-Surgery', 'On-Break', 'Off-Duty')),
  shift_start    time NOT NULL,
  shift_end      time NOT NULL
);

CREATE SEQUENCE patient_seq;

CREATE TABLE patients (
  id                      text PRIMARY KEY DEFAULT 'PX-' || lpad(nextval('patient_seq')::text, 4, '0'),
  name                    text NOT NULL,
  age                     int  NOT NULL CHECK (age BETWEEN 0 AND 120),
  gender                  text NOT NULL,
  contact                 text,
  department_id           text NOT NULL REFERENCES departments(id),
  doctor_id               text REFERENCES doctors(id),
  condition               text NOT NULL,
  status                  text NOT NULL CHECK (status IN ('Waiting', 'Admitted', 'Critical', 'Discharged')),
  priority                text NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  vitals                  jsonb,
  arrived_at              timestamptz NOT NULL DEFAULT now(),
  seen_at                 timestamptz,   -- left the waiting queue (wait time = seen_at - arrived_at)
  admitted_at             timestamptz,
  discharged_at           timestamptz,
  left_without_being_seen boolean NOT NULL DEFAULT false
);
CREATE INDEX patients_status_idx ON patients (status);
CREATE INDEX patients_arrived_idx ON patients (arrived_at);

CREATE TABLE beds (
  id         text PRIMARY KEY,
  ward_id    text NOT NULL REFERENCES wards(id),
  type       text NOT NULL CHECK (type IN ('ICU', 'General', 'Private')),
  status     text NOT NULL CHECK (status IN ('Available', 'Occupied', 'Maintenance')),
  patient_id text REFERENCES patients(id),
  -- an occupied bed must have a patient, and only an occupied bed may have one
  CHECK ((status = 'Occupied') = (patient_id IS NOT NULL))
);
-- One patient can hold at most one bed.
CREATE UNIQUE INDEX beds_one_bed_per_patient ON beds (patient_id) WHERE patient_id IS NOT NULL;

CREATE SEQUENCE appointment_seq;

CREATE TABLE appointments (
  id           text PRIMARY KEY DEFAULT 'APT-' || lpad(nextval('appointment_seq')::text, 4, '0'),
  patient_id   text NOT NULL REFERENCES patients(id),
  doctor_id    text NOT NULL REFERENCES doctors(id),
  starts_at    timestamptz NOT NULL,
  duration_min int NOT NULL DEFAULT 30 CHECK (duration_min > 0),
  status       text NOT NULL CHECK (status IN ('Scheduled', 'In-Progress', 'Completed', 'Cancelled')),
  notes        text NOT NULL DEFAULT ''
);
CREATE INDEX appointments_doctor_idx ON appointments (doctor_id, starts_at);

CREATE SEQUENCE alert_seq;

CREATE TABLE alerts (
  id            text PRIMARY KEY DEFAULT 'ALT-' || lpad(nextval('alert_seq')::text, 4, '0'),
  condition_key text NOT NULL,       -- e.g. ward_full:WARD-ICU; one open alert per key
  severity      text NOT NULL CHECK (severity IN ('Critical', 'Warning', 'Info')),
  message       text NOT NULL,
  department_id text REFERENCES departments(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  dismissed_at  timestamptz,
  resolved_at   timestamptz
);
CREATE UNIQUE INDEX alerts_one_open_per_key ON alerts (condition_key) WHERE resolved_at IS NULL;

CREATE TABLE activity_log (
  id         bigserial PRIMARY KEY,
  type       text NOT NULL,
  message    text NOT NULL,
  source     text NOT NULL DEFAULT 'user' CHECK (source IN ('user', 'simulator')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON activity_log (created_at DESC);

-- Cleaned copy of the Kaggle "ER Wait Time" dataset (simulated, 5,000 visits in 2024).
CREATE TABLE er_visits (
  visit_id             text PRIMARY KEY,
  patient_id           text NOT NULL,
  hospital_id          text NOT NULL,
  hospital_name        text NOT NULL,
  region               text NOT NULL,
  visit_date           date NOT NULL,
  day_of_week          text NOT NULL,
  season               text NOT NULL,
  time_of_day          text NOT NULL,
  urgency_level        text NOT NULL,
  nurse_patient_ratio  int  NOT NULL,
  specialist_available int  NOT NULL,
  facility_beds        int  NOT NULL,
  registration_min     int  NOT NULL,
  triage_min           int  NOT NULL,
  doctor_min           int  NOT NULL,
  total_wait_min       int  NOT NULL,
  outcome              text NOT NULL,
  satisfaction         int  NOT NULL
);

-- Results of the Python analytics job, one JSON document per key.
CREATE TABLE analytics_results (
  key         text PRIMARY KEY,
  data        jsonb NOT NULL,
  computed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE analytics_runs (
  id     bigserial PRIMARY KEY,
  ran_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL CHECK (status IN ('ok', 'error')),
  detail text
);

CREATE TABLE simulator_state (
  id                int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  last_simulated_at timestamptz
);

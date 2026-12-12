"""Demo simulator: keeps the hospital "alive" between visits, driven by the ER dataset's rates.

Each hour since the last run (at most 24 hours back):
1. ER arrivals ~ Poisson(arrivals per hour for that weekday and time band, from the dataset).
2. Planned admissions ~ Poisson(25 a day), straight into a free bed (skipped if none is free).
3. Every waiting ER patient has a chance of being seen this hour: 1 - e^(-minutes / mean wait for
   their urgency). Nobody waits past 4 hours: at the 4-hour mark they are seen.
   When seen: they may have left (dataset LWBS rate), be admitted (dataset admission rate), or be
   treated and sent home. Admission with no free bed: keep waiting, or be transferred out at 4 h.
4. Every inpatient has a chance of going home this hour: 1 - e^(-hours / mean stay in their dept).
Then past appointments are marked Completed and last_simulated_at is saved.

Beds always move through the same SQL functions the API uses (admit_patient, discharge_patient).
"""
import json
import math
from datetime import timedelta

import numpy as np

from . import patient_flow, wait_times
from .bands import IST, band_for_hour

MAX_WINDOW = timedelta(hours=24)
MAX_WAIT = timedelta(hours=4)
PLANNED_ADMISSIONS_PER_DAY = 25
DEFAULT_LOS_DAYS = 3

# Same values as server/src/seed/baseline.js, so simulated days look like the seeded history.
MEAN_LOS_DAYS = {"DEPT-001": 2, "DEPT-002": 5, "DEPT-003": 5, "DEPT-004": 6, "DEPT-005": 5, "DEPT-006": 3, "DEPT-007": 4.5}
ER_DEPARTMENT_WEIGHTS = {"DEPT-001": 40, "DEPT-003": 12, "DEPT-004": 8, "DEPT-005": 12, "DEPT-006": 8, "DEPT-007": 20}
PLANNED_DEPARTMENT_WEIGHTS = {"DEPT-002": 5.5, "DEPT-003": 2.5, "DEPT-004": 2, "DEPT-005": 2.5, "DEPT-006": 4.5, "DEPT-007": 8}
URGENCY_TO_PRIORITY = {"Critical": "High", "High": "High", "Medium": "Medium", "Low": "Low"}


def baseline(er):
    """(profile, rates) from the cleaned dataset: what step() needs."""
    mix = er.urgency_level.value_counts(normalize=True)
    rates = {
        "mix": {u: float(mix.get(u, 0)) for u in wait_times.URGENCIES},
        "wait": {r["urgency"]: r["total"] for r in wait_times.by_urgency_stage(er)},
        "admit": {r["urgency"]: r["rate"] for r in patient_flow.admission_rate_by_urgency(er)},
        "lwbs": {r["urgency"]: r["rate"] for r in wait_times.lwbs_by_urgency(er)},
    }
    return patient_flow.arrival_profile(er), rates


def catch_up(conn, er, now):
    profile, rates = baseline(er)
    return step(conn, profile, rates, now)


class _Sim:
    def __init__(self, conn, rng):
        self.conn, self.rng = conn, rng
        names = [n for (n,) in conn.run("SELECT name FROM patients")] or ["Alex Doe"]
        self.first = sorted({n.split(" ")[0] for n in names})
        self.last = sorted({n.split(" ")[-1] for n in names})
        self.conditions = sorted({c for (c,) in conn.run("SELECT DISTINCT condition FROM patients")}) or ["Observation"]
        self.doctors = {}
        for doc_id, dept in conn.run("SELECT id, department_id FROM doctors ORDER BY id"):
            self.doctors.setdefault(dept, []).append(doc_id)
        self.counts = {"arrived": 0, "admitted": 0, "discharged": 0, "left": 0}

    def pick(self, items):
        return items[int(self.rng.integers(len(items)))]

    def weighted(self, weights: dict):
        keys = list(weights)
        p = np.array([weights[k] for k in keys], dtype=float)
        return keys[int(self.rng.choice(len(keys), p=p / p.sum()))]

    def log(self, at, type_, message):
        self.conn.run("INSERT INTO activity_log (type, message, source, created_at) VALUES (:t, :m, 'simulator', :at)",
                      t=type_, m=message, at=at)

    def vitals(self, critical):
        r = lambda lo, hi: int(self.rng.integers(lo, hi + 1))  # noqa: E731
        return {"bp": f"{r(85 if critical else 110, 170 if critical else 140)}/{r(60, 95)}",
                "heartRate": r(50 if critical else 60, 130 if critical else 100),
                "temp": f"{r(970, 1030 if critical else 995) / 10:.1f}",
                "spO2": r(85 if critical else 95, 100)}

    def new_patient(self, at, source, urgency, dept, priority):
        [[pid, name]] = self.conn.run(
            """INSERT INTO patients (name, age, gender, contact, department_id, condition, status, priority,
                                     admission_source, urgency, arrived_at)
               VALUES (:name, :age, :gender, :contact, :dept, :condition, 'Waiting', :priority, :source, :urgency, :at)
               RETURNING id, name""",
            name=f"{self.pick(self.first)} {self.pick(self.last)}", age=int(self.rng.integers(1, 86)),
            gender=self.pick(["Male", "Female"]), contact=f"+91 98{int(self.rng.integers(10_000_000, 100_000_000))}",
            dept=dept, condition=self.pick(self.conditions), priority=priority, source=source,
            urgency=urgency, at=at)
        return pid, name

    def free_bed(self, dept):
        beds = [b for (b,) in self.conn.run(
            """SELECT b.id FROM beds b JOIN wards w ON w.id = b.ward_id
                WHERE w.department_id = :dept AND b.status = 'Available' ORDER BY b.id""", dept=dept)]
        return self.pick(beds) if beds else None

    def admit(self, pid, name, dept, bed, at, critical):
        self.conn.run("SELECT admit_patient(:p, :b)", p=pid, b=bed)
        doctors = self.doctors.get(dept) or [None]
        self.conn.run("""UPDATE patients SET department_id = :dept, status = :status, doctor_id = :doc,
                                vitals = CAST(:vitals AS jsonb), seen_at = :at, admitted_at = :at WHERE id = :p""",
                      dept=dept, status="Critical" if critical else "Admitted", doc=self.pick(doctors),
                      vitals=json.dumps(self.vitals(critical)), at=at, p=pid)
        [[ward]] = self.conn.run("SELECT w.name FROM beds b JOIN wards w ON w.id = b.ward_id WHERE b.id = :b", b=bed)
        self.log(at, "Admission", f"{name} admitted to {ward} ({bed})")
        self.counts["admitted"] += 1

    def send_home(self, pid, at, left=False):
        # Only a patient still in the queue: never someone a receptionist admitted in the meantime.
        self.conn.run("""UPDATE patients SET status = 'Discharged', seen_at = :at, discharged_at = :at,
                                left_without_being_seen = :left WHERE id = :p AND status = 'Waiting'""",
                      at=at, left=left, p=pid)


def step(conn, profile, rates, now, seed=None) -> dict:
    sim = _Sim(conn, np.random.default_rng(seed))
    rng = sim.rng
    [[last]] = conn.run("SELECT last_simulated_at FROM simulator_state WHERE id = 1") or [[None]]
    start = max(last or now - timedelta(hours=1), now - MAX_WINDOW)
    vph = {(p["day"], p["band"]): p["visitsPerHour"] for p in profile}

    t0 = start
    while t0 < now:
        t1 = min(t0 + timedelta(hours=1), now)
        hours = (t1 - t0).total_seconds() / 3600
        ist = t0.astimezone(IST)
        at_random = lambda: t0 + (t1 - t0) * float(rng.random())  # noqa: E731

        # 1. ER arrivals
        for _ in range(int(rng.poisson(vph[(ist.strftime("%A"), band_for_hour(ist.hour))] * hours))):
            urgency = sim.weighted(rates["mix"])
            at = at_random()
            pid, name = sim.new_patient(at, "ER", urgency, sim.weighted(ER_DEPARTMENT_WEIGHTS),
                                        URGENCY_TO_PRIORITY[urgency])
            sim.log(at, "Registration", f"{name} registered at the ER ({urgency} urgency)")
            sim.counts["arrived"] += 1

        # 2. Planned admissions
        for _ in range(int(rng.poisson(PLANNED_ADMISSIONS_PER_DAY / 24 * hours))):
            dept = sim.weighted(PLANNED_DEPARTMENT_WEIGHTS)
            bed = sim.free_bed(dept)
            if bed is None:
                continue  # postponed, as in the seeded history
            at = at_random()
            pid, name = sim.new_patient(at, "Planned", None, dept, sim.pick(["Medium", "Low"]))
            sim.admit(pid, name, dept, bed, at, critical=dept == "DEPT-002")

        # 3. The ER queue
        queue = conn.run("""SELECT id, name, urgency, arrived_at FROM patients
                             WHERE status = 'Waiting' AND admission_source = 'ER' AND arrived_at < :t1
                             ORDER BY arrived_at FOR UPDATE""", t1=t1)
        # FOR UPDATE: until this run commits, an admit from the UI on one of these patients waits,
        # then sees they are no longer Waiting (409 PATIENT_NOT_WAITING) instead of racing the job.
        for pid, name, urgency, arrived in queue:
            urgency = urgency or "Medium"
            from_ = max(arrived, t0)
            if t1 - arrived >= MAX_WAIT:
                seen_at, forced = arrived + MAX_WAIT, True
            else:
                minutes = (t1 - from_).total_seconds() / 60
                if rng.random() >= 1 - math.exp(-minutes / rates["wait"][urgency]):
                    continue
                seen_at, forced = from_ + (t1 - from_) * float(rng.random()), False

            if rng.random() < rates["lwbs"][urgency]:
                sim.send_home(pid, seen_at, left=True)
                sim.log(seen_at, "Discharge", f"{name} left the ER without being seen")
                sim.counts["left"] += 1
            elif rng.random() < rates["admit"][urgency]:
                [[dept]] = conn.run("SELECT department_id FROM patients WHERE id = :p", p=pid)
                if urgency == "Critical" and rng.random() < 0.5:
                    dept = "DEPT-002"
                bed = sim.free_bed(dept)
                if bed:
                    critical = dept == "DEPT-002" or (urgency == "Critical" and rng.random() < 0.4)
                    sim.admit(pid, name, dept, bed, seen_at, critical)
                elif forced:
                    sim.send_home(pid, seen_at)
                    sim.log(seen_at, "Discharge", f"{name} stabilised and transferred out (no bed free)")
                # else: no bed yet, keeps waiting
            else:
                sim.send_home(pid, seen_at)

        # 4. Inpatients going home
        inpatients = conn.run("""SELECT p.id, p.name, p.department_id, p.admitted_at, w.name FROM patients p
                                   JOIN beds b ON b.patient_id = p.id JOIN wards w ON w.id = b.ward_id
                                  WHERE p.status IN ('Admitted', 'Critical') AND p.admitted_at < :t1""", t1=t1)
        for pid, name, dept, admitted, ward in inpatients:
            from_ = max(admitted, t0)
            stay_hours = MEAN_LOS_DAYS.get(dept, DEFAULT_LOS_DAYS) * 24
            if rng.random() < 1 - math.exp(-((t1 - from_).total_seconds() / 3600) / stay_hours):
                at = from_ + (t1 - from_) * float(rng.random())
                conn.run("SELECT discharge_patient(:p)", p=pid)
                conn.run("UPDATE patients SET discharged_at = :at WHERE id = :p", at=at, p=pid)
                sim.log(at, "Discharge", f"{name} discharged from {ward}")
                sim.counts["discharged"] += 1
        t0 = t1

    conn.run("""UPDATE appointments SET status = 'Completed'
                 WHERE status = 'Scheduled' AND starts_at + make_interval(mins => duration_min) < :now""", now=now)
    conn.run("""INSERT INTO simulator_state (id, last_simulated_at) VALUES (1, :now)
                ON CONFLICT (id) DO UPDATE SET last_simulated_at = EXCLUDED.last_simulated_at""", now=now)
    return sim.counts

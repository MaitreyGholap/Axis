"""Department workload and the efficiency scores on the Analytics page. Every score is 0-100:

- throughput:    inpatient discharges in the last 7 days, as a share of what the department's beds
                 would turn over at the hospital's typical 4.5-day stay (beds x 7 / 4.5). 100 = beds
                 are turning over at the expected pace.
- waitTimeScore: 100 - (average ER wait in the last 7 days / 240 min) x 100. 0 min = 100, 4 h = 0.
- bedUtil:       occupied beds / beds x 100. None for OPD (no beds).
- docUtil:       patients in a bed / (on-duty doctors x 8 patients each) x 100. None for OPD.
"""
from datetime import timedelta

import pandas as pd

TYPICAL_STAY_DAYS = 4.5
WAIT_CEILING_MIN = 240
PATIENTS_PER_DOCTOR = 8


def _clip(x):
    return int(round(max(0.0, min(100.0, x))))


def efficiency(departments, beds, doctors, patients, now) -> list[dict]:
    week_ago = pd.Timestamp(now - timedelta(days=7))
    p = patients.copy()
    for col in ["arrived_at", "seen_at", "admitted_at", "discharged_at"]:
        p[col] = pd.to_datetime(p[col], utc=True)

    rows = []
    for dept in departments.itertuples():
        dp = p[p.department_id.eq(dept.id)]
        n_beds = int(beds.department_id.eq(dept.id).sum())
        on_duty = int((doctors.department_id.eq(dept.id) & doctors.status.ne("Off-Duty")).sum())
        in_bed = dp.status.isin(["Admitted", "Critical"])

        er_seen = dp[dp.admission_source.eq("ER") & dp.seen_at.notna() & (dp.seen_at > week_ago)]
        avg_wait = ((er_seen.seen_at - er_seen.arrived_at).dt.total_seconds() / 60).mean() if len(er_seen) else None

        if dept.kind == "outpatient" or n_beds == 0:
            throughput = bed_util = doc_util = None
        else:
            discharged_7d = int((dp.status.eq("Discharged") & dp.admitted_at.notna() & (dp.discharged_at > week_ago)).sum())
            throughput = _clip(discharged_7d / (n_beds * 7 / TYPICAL_STAY_DAYS) * 100)
            occupied = int((beds.department_id.eq(dept.id) & beds.status.eq("Occupied")).sum())
            bed_util = _clip(occupied / n_beds * 100)
            doc_util = _clip(int(in_bed.sum()) / (on_duty * PATIENTS_PER_DOCTOR) * 100) if on_duty else None

        rows.append({
            "departmentId": dept.id,
            "department": dept.name,
            "throughput": throughput,
            "waitTimeScore": None if avg_wait is None or pd.isna(avg_wait) else _clip(100 - avg_wait / WAIT_CEILING_MIN * 100),
            "bedUtil": bed_util,
            "docUtil": doc_util,
        })
    return rows

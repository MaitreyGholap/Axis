"""The hourly analytics job (GitHub Actions runs it; you can run it by hand too).

    python -m axis_analytics.run            # uses DATABASE_URL
    python -m axis_analytics.run --no-simulate

Steps, all inside one transaction (a failure leaves yesterday's results untouched):
1. (optional) simulate the hours since the last run, so the demo hospital stays alive
2. load the ER dataset into er_visits
3. compute every analytics result and upsert it into analytics_results
4. raise / resolve alerts
5. record the run in analytics_runs
"""
import argparse
import json
import os
import sys
import traceback
from datetime import datetime, timedelta, timezone
from pathlib import Path

from . import alerts, bed_allocation, department_workload, patient_flow, wait_times
from .bands import band_for_hour
from .db import connect, read_df
from .etl import load_er_csv, replace_er_visits

IST = timezone(timedelta(hours=5, minutes=30))  # India has no daylight saving
DEFAULT_CSV = Path(__file__).resolve().parents[2] / "data" / "raw" / "ER Wait Time Dataset.csv"


def live_frames(conn):
    return {
        "departments": read_df(conn, "SELECT id, name, kind FROM departments ORDER BY id"),
        "beds": read_df(conn, "SELECT b.id, b.type, b.status, w.department_id FROM beds b JOIN wards w ON w.id = b.ward_id"),
        "doctors": read_df(conn, "SELECT id, department_id, status FROM doctors"),
        "patients": read_df(conn, """SELECT department_id, status, doctor_id, admission_source,
                                            arrived_at, seen_at, admitted_at, discharged_at FROM patients"""),
        "wards": read_df(conn, """SELECT w.id, w.name, w.department_id,
                                         count(b.id) FILTER (WHERE b.status = 'Occupied') AS occupied,
                                         count(b.id) AS total
                                    FROM wards w JOIN beds b ON b.ward_id = w.id
                                   GROUP BY w.id ORDER BY w.id"""),
    }


def er_wait_last_24h(conn):
    [[avg]] = conn.run("""SELECT avg(extract(epoch FROM seen_at - arrived_at) / 60) FROM patients
                           WHERE admission_source = 'ER' AND seen_at > now() - interval '24 hours'""")
    return None if avg is None else float(avg)


def compute(conn, er, now):
    live = live_frames(conn)
    beds = live["beds"]
    free = {t: int(((beds.type == t) & (beds.status == "Available")).sum()) for t in ["ICU", "General", "Private"]}

    profile = patient_flow.arrival_profile(er)
    admit_rate = float(er.outcome.eq("Admitted").mean())
    ist = now.astimezone(IST)
    # the current band and the four after it (about the next 24 hours), walking forward hour by hour
    bands_ahead, t = [], ist
    while len(bands_ahead) < 5:
        key = (t.strftime("%A"), band_for_hour(t.hour))
        if key not in bands_ahead:
            bands_ahead.append(key)
        t += timedelta(hours=1)
    forecast = [{"day": d, "band": b,
                 "expectedAdmissions": round(bed_allocation.expected_admissions(profile, admit_rate, d, b), 2)}
                for d, b in bands_ahead]
    now_day, now_band = bands_ahead[0]
    expected_now = bed_allocation.expected_admissions(profile, admit_rate, now_day, now_band)

    wards = live["wards"].to_dict("records")
    for w in wards:
        w["occupied"], w["total"] = int(w["occupied"]), int(w["total"])

    results = {
        "wait_distribution": wait_times.distribution(er),
        "wait_by_urgency_stage": wait_times.by_urgency_stage(er),
        "wait_heatmap": wait_times.heatmap(er),
        "nurse_ratio_effect": wait_times.nurse_ratio_effect(er),
        "lwbs_by_urgency": wait_times.lwbs_by_urgency(er),
        "arrival_profile": profile,
        "admission_rate_by_urgency": patient_flow.admission_rate_by_urgency(er),
        "los_by_department": patient_flow.los_by_department(live["patients"]),
        "dept_efficiency": department_workload.efficiency(
            live["departments"], beds, live["doctors"], live["patients"], now=now),
        "bed_forecast": {"admitRate": round(admit_rate, 3), "freeBeds": free, "bands": forecast},
        "recommendations": bed_allocation.recommend(
            expected_now, free, {w["name"]: w for w in wards}, now_band),
    }
    state = {
        "wards": wards,
        "er_wait_24h": er_wait_last_24h(conn),
        "baseline_wait": float(er.total_wait_min.mean()),
        "expected_admissions": expected_now,
        "free_general_private": free["General"] + free["Private"],
        "band": now_band,
    }
    return results, alerts.conditions(state)


def save_results(conn, results: dict):
    for key, data in results.items():
        conn.run("""INSERT INTO analytics_results (key, data, computed_at) VALUES (:key, CAST(:data AS jsonb), now())
                    ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, computed_at = EXCLUDED.computed_at""",
                 key=key, data=json.dumps(data))


def main(db_url: str, csv_path=DEFAULT_CSV, simulate: bool = True) -> int:
    conn = connect(db_url)
    try:
        conn.run("START TRANSACTION")
        now = datetime.now(timezone.utc)
        if simulate:
            from . import simulate as sim
            sim.catch_up(conn, now)
        replace_er_visits(conn, load_er_csv(csv_path))
        er = read_df(conn, "SELECT * FROM er_visits")
        results, current = compute(conn, er, now)
        save_results(conn, results)
        summary = alerts.sync(conn, current)
        conn.run("INSERT INTO analytics_runs (status, detail) VALUES ('ok', :detail)", detail=json.dumps(summary))
        conn.run("COMMIT")
        print(f"analytics ok: {len(results)} results, alerts {summary}")
        return 0
    except Exception as exc:  # record the failure, keep the old results
        conn.run("ROLLBACK")
        conn.run("INSERT INTO analytics_runs (status, detail) VALUES ('error', :detail)",
                 detail=f"{type(exc).__name__}: {exc}"[:2000])
        traceback.print_exc()
        return 1
    finally:
        conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run the Axis analytics job")
    parser.add_argument("--csv", default=DEFAULT_CSV)
    parser.add_argument("--no-simulate", action="store_true", help="skip the demo simulator")
    args = parser.parse_args()
    url = os.environ.get("DATABASE_URL")
    if not url:
        sys.exit("DATABASE_URL is not set")
    sys.exit(main(url, args.csv, simulate=not args.no_simulate))

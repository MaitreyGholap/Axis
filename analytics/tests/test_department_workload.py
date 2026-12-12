from datetime import datetime, timedelta, timezone

import pandas as pd

from axis_analytics.department_workload import efficiency

NOW = datetime(2026, 12, 12, 9, tzinfo=timezone.utc)


def frames():
    departments = pd.DataFrame({"id": ["DEPT-007", "DEPT-008"], "name": ["General Medicine", "OPD"],
                                "kind": ["inpatient", "outpatient"]})
    beds = pd.DataFrame({"id": [f"B{i}" for i in range(10)], "department_id": ["DEPT-007"] * 10,
                         "status": ["Occupied"] * 6 + ["Available"] * 4})
    doctors = pd.DataFrame({"id": ["D1", "D2", "D3"], "department_id": ["DEPT-007", "DEPT-007", "DEPT-008"],
                            "status": ["Available", "Off-Duty", "Available"]})
    h = lambda hours: NOW - timedelta(hours=hours)  # noqa: E731
    patients = pd.DataFrame({
        "department_id": ["DEPT-007"] * 4,
        "status": ["Admitted", "Admitted", "Discharged", "Discharged"],
        "doctor_id": ["D1", "D1", "D1", None],
        "admission_source": ["ER", "Planned", "ER", "ER"],
        "arrived_at": [h(50), h(30), h(100), h(20)],
        "seen_at": [h(49), h(30), h(98), h(19)],
        "admitted_at": [h(49), h(30), h(98), None],
        "discharged_at": [None, None, h(10), h(19)],
    })
    return departments, beds, doctors, patients


def test_scores_stay_between_0_and_100_and_opd_has_no_bed_score():
    rows = {r["department"]: r for r in efficiency(*frames(), now=NOW)}
    for r in rows.values():
        for key in ["throughput", "waitTimeScore", "bedUtil", "docUtil"]:
            assert r[key] is None or 0 <= r[key] <= 100
    assert rows["OPD"]["bedUtil"] is None
    assert rows["General Medicine"]["bedUtil"] == 60


def test_doctor_utilisation_counts_on_duty_doctors_only():
    rows = {r["department"]: r for r in efficiency(*frames(), now=NOW)}
    # 2 active patients for 1 on-duty doctor at 8 patients each = 25%
    assert rows["General Medicine"]["docUtil"] == 25


def test_wait_score_is_100_minus_average_wait_as_share_of_4_hours():
    rows = {r["department"]: r for r in efficiency(*frames(), now=NOW)}
    # ER patients seen in the last 7 days: waits 60, 120 and 60 min -> 80 min avg -> 100 - 80/240*100
    assert rows["General Medicine"]["waitTimeScore"] == round(100 - 80 / 240 * 100)

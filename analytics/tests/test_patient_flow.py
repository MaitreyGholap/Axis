from datetime import datetime, timedelta, timezone

import pandas as pd

from axis_analytics import patient_flow
from axis_analytics.bands import BAND_HOURS


def test_arrival_profile_reconstructs_the_visit_count(er):
    profile = patient_flow.arrival_profile(er)
    assert len(profile) == 35
    counts = patient_flow.weekday_counts(er)
    total = sum(p["visitsPerHour"] * len(BAND_HOURS[p["band"]]) * counts[p["day"]] for p in profile)
    assert abs(total - len(er)) < 1


def test_admission_rate_by_urgency(er):
    rates = {r["urgency"]: r["rate"] for r in patient_flow.admission_rate_by_urgency(er)}
    assert abs(rates["Critical"] - 0.50) < 0.02
    assert abs(rates["Low"] - 0.09) < 0.02


def test_los_by_department_uses_discharged_inpatients_only():
    now = datetime(2026, 12, 12, tzinfo=timezone.utc)
    patients = pd.DataFrame({
        "department_id": ["DEPT-007", "DEPT-007", "DEPT-007", "DEPT-002"],
        "status": ["Discharged", "Discharged", "Admitted", "Discharged"],
        "admitted_at": [now - timedelta(days=4), now - timedelta(days=6), now - timedelta(days=1), None],
        "discharged_at": [now - timedelta(days=1), now - timedelta(days=4), None, now],
    })
    rows = {r["departmentId"]: r["avgLosDays"] for r in patient_flow.los_by_department(patients)}
    assert rows == {"DEPT-007": 2.5}

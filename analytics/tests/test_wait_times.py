import pandas as pd

from axis_analytics import wait_times


def small():
    return pd.DataFrame({
        "urgency_level": ["Critical", "Low", "Low", "Medium"],
        "registration_min": [2, 10, 20, 5],
        "triage_min": [3, 30, 40, 10],
        "doctor_min": [5, 60, 80, 15],
        "total_wait_min": [10, 100, 140, 30],
        "day_of_week": ["Monday", "Monday", "Sunday", "Monday"],
        "time_of_day": ["Evening", "Evening", "Night", "Evening"],
        "nurse_patient_ratio": [1, 4, 4, 2],
        "outcome": ["Admitted", "Left Without Being Seen", "Discharged", "Discharged"],
    })


def test_distribution_buckets_and_counts():
    out = wait_times.distribution(small())
    assert [b["bucket"] for b in out] == ["0-15m", "15-30m", "30-45m", "45-60m", "60m+"]
    assert {b["bucket"]: b["count"] for b in out} == {"0-15m": 1, "15-30m": 0, "30-45m": 1, "45-60m": 0, "60m+": 2}


def test_distribution_counts_every_visit(er):
    assert sum(b["count"] for b in wait_times.distribution(er)) == len(er)


def test_stages_add_up_to_the_total_per_urgency(er):
    rows = wait_times.by_urgency_stage(er)
    assert [r["urgency"] for r in rows] == ["Critical", "High", "Medium", "Low"]
    for r in rows:
        assert abs(r["registration"] + r["triage"] + r["doctor"] - r["total"]) <= 0.2


def test_stage_means_match_the_dataset_profile(er):
    rows = {r["urgency"]: r for r in wait_times.by_urgency_stage(er)}
    assert abs(rows["Critical"]["total"] - 18.4) <= 0.1
    assert abs(rows["Low"]["total"] - 173.5) <= 0.1


def test_heatmap_has_7_days_by_5_bands(er):
    cells = wait_times.heatmap(er)
    assert len(cells) == 35
    assert sum(c["visits"] for c in cells) == len(er)
    evening = [c["avgWait"] for c in cells if c["band"] == "Evening"]
    early = [c["avgWait"] for c in cells if c["band"] == "Early Morning"]
    assert sum(evening) / 7 > sum(early) / 7


def test_heatmap_small():
    cells = {(c["day"], c["band"]): c for c in wait_times.heatmap(small())}
    assert cells[("Monday", "Evening")]["visits"] == 3
    assert cells[("Monday", "Evening")]["avgWait"] == round((10 + 100 + 30) / 3, 1)
    assert cells[("Tuesday", "Night")]["visits"] == 0
    assert cells[("Tuesday", "Night")]["avgWait"] is None


def test_more_patients_per_nurse_means_longer_waits(er):
    rows = wait_times.nurse_ratio_effect(er)
    assert [r["ratio"] for r in rows] == [1, 2, 3, 4, 5]
    waits = [r["avgWait"] for r in rows]
    assert waits == sorted(waits)


def test_lwbs_rate_by_urgency():
    rows = {r["urgency"]: r["rate"] for r in wait_times.lwbs_by_urgency(small())}
    assert rows["Low"] == 0.5
    assert rows["Critical"] == 0.0

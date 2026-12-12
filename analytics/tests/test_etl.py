import pandas as pd
import pytest

from axis_analytics.etl import load_er_csv


def test_real_file_has_5000_visits(er):
    assert len(er) == 5000


def test_columns_are_snake_case(er):
    for col in ["visit_id", "visit_date", "time_of_day", "urgency_level", "registration_min",
                "triage_min", "doctor_min", "total_wait_min", "outcome", "nurse_patient_ratio"]:
        assert col in er.columns


def test_hospital_names_are_decoded(er):
    assert "St. Mary’s Regional Health" in set(er["hospital_name"])


def test_visit_date_is_a_date_without_the_random_hour(er):
    assert str(er["visit_date"].iloc[0]) == "2024-02-10"


def test_total_is_checked_against_the_stages(tmp_path):
    good = pd.read_csv(
        __import__("tests.conftest", fromlist=["CSV"]).CSV, encoding="utf-8", nrows=3
    )
    good.loc[0, "Total Wait Time (min)"] += 1
    bad = tmp_path / "bad.csv"
    good.to_csv(bad, index=False, encoding="utf-8")
    with pytest.raises(ValueError, match="Total Wait Time"):
        load_er_csv(bad)

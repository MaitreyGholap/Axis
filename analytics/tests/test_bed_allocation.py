from axis_analytics import bed_allocation
from axis_analytics.bands import BAND_HOURS

PROFILE = [{"day": "Monday", "band": "Evening", "visitsPerHour": 0.5},
           {"day": "Monday", "band": "Night", "visitsPerHour": 0.25}]


def test_expected_admissions_is_visits_per_hour_x_hours_x_admit_rate():
    assert bed_allocation.expected_admissions(PROFILE, 0.4, "Monday", "Evening") == 0.5 * len(BAND_HOURS["Evening"]) * 0.4
    assert bed_allocation.expected_admissions(PROFILE, 0.4, "Monday", "Night") == 0.25 * 8 * 0.4


HEALTHY_WARDS = {"Ward F": {"occupied": 10, "total": 20}}


def test_no_recommendations_when_everything_is_healthy():
    assert bed_allocation.recommend(2.0, {"ICU": 10, "General": 20, "Private": 5}, HEALTHY_WARDS, "Evening") == []


def test_icu_rule_fires_when_fewer_than_3_icu_beds_are_free():
    recs = bed_allocation.recommend(2.0, {"ICU": 2, "General": 20, "Private": 5}, HEALTHY_WARDS, "Evening")
    assert [r["id"] for r in recs] == ["icu-low"]
    assert "2 ICU beds" in recs[0]["description"]


def test_shortfall_rule_fires_when_expected_admissions_exceed_free_beds():
    recs = bed_allocation.recommend(4.2, {"ICU": 10, "General": 2, "Private": 1}, HEALTHY_WARDS, "Evening")
    assert [r["id"] for r in recs] == ["prepare-discharges"]
    assert "4.2" in recs[0]["description"]


def test_full_ward_rule():
    recs = bed_allocation.recommend(1.0, {"ICU": 10, "General": 20, "Private": 5},
                                    {"Ward F": {"occupied": 19, "total": 20}}, "Evening")
    assert [r["id"] for r in recs] == ["divert-ward-f"]
    assert "95%" in recs[0]["description"]
    assert set(recs[0]) == {"id", "title", "description", "action"}

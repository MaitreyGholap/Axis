from axis_analytics import run
from tests.conftest import CSV

KEYS = {"wait_distribution", "wait_by_urgency_stage", "wait_heatmap", "nurse_ratio_effect", "lwbs_by_urgency",
        "arrival_profile", "admission_rate_by_urgency", "los_by_department", "dept_efficiency",
        "bed_forecast", "recommendations"}


def test_job_loads_the_dataset_and_writes_every_result(db_url, conn):
    assert run.main(db_url, CSV, simulate=False) == 0
    assert conn.run("SELECT count(*) FROM er_visits")[0][0] == 5000
    assert {k for (k,) in conn.run("SELECT key FROM analytics_results")} == KEYS
    assert conn.run("SELECT status FROM analytics_runs ORDER BY id DESC LIMIT 1")[0][0] == "ok"


def test_rerunning_does_not_duplicate_alerts(db_url, conn):
    run.main(db_url, CSV, simulate=False)
    before = conn.run("SELECT count(*) FROM alerts")[0][0]
    run.main(db_url, CSV, simulate=False)
    assert conn.run("SELECT count(*) FROM alerts")[0][0] == before


def test_a_failure_rolls_back_and_is_recorded(db_url, conn, tmp_path):
    conn.run("DELETE FROM analytics_results")
    assert run.main(db_url, tmp_path / "missing.csv", simulate=False) == 1
    assert conn.run("SELECT count(*) FROM analytics_results")[0][0] == 0
    status, detail = conn.run("SELECT status, detail FROM analytics_runs ORDER BY id DESC LIMIT 1")[0]
    assert status == "error" and detail

from axis_analytics import alerts

BASE = {"wards": [], "er_wait_24h": None, "baseline_wait": 80.0, "expected_admissions": 1.0,
        "free_general_private": 10, "band": "Evening"}


def keys(state):
    return {c["condition_key"]: c for c in alerts.conditions({**BASE, **state})}


def test_ward_at_19_of_20_is_full():
    ks = keys({"wards": [{"id": "WARD-F", "name": "Ward F", "department_id": "DEPT-007", "occupied": 19, "total": 20}]})
    assert ks["ward_full:WARD-F"]["severity"] == "Critical"
    assert "ward_high:WARD-F" not in ks


def test_ward_at_18_of_20_is_high():
    ks = keys({"wards": [{"id": "WARD-F", "name": "Ward F", "department_id": "DEPT-007", "occupied": 18, "total": 20}]})
    assert set(ks) == {"ward_high:WARD-F"}


def test_er_wait_alert_needs_one_and_a_half_times_the_baseline():
    assert "er_wait_high" not in keys({"er_wait_24h": 119.0})
    assert keys({"er_wait_24h": 121.0})["er_wait_high"]["severity"] == "Warning"


def test_bed_shortfall():
    assert keys({"expected_admissions": 3.5, "free_general_private": 3})["bed_shortfall"]["severity"] == "Critical"
    assert "bed_shortfall" not in keys({"expected_admissions": 3.0, "free_general_private": 3})


def _open(conn):
    return conn.run("SELECT condition_key, dismissed_at FROM alerts WHERE resolved_at IS NULL ORDER BY condition_key")


COND = {"condition_key": "ward_full:WARD-F", "severity": "Critical", "message": "Ward F is full", "department_id": "DEPT-007"}


def test_sync_raises_once_keeps_dismissed_and_reraises_after_resolving(conn):
    conn.run("DELETE FROM alerts")
    assert alerts.sync(conn, [COND]) == {"raised": 1, "resolved": 0}
    assert alerts.sync(conn, [COND]) == {"raised": 0, "resolved": 0}
    assert len(_open(conn)) == 1

    conn.run("UPDATE alerts SET dismissed_at = now()")
    alerts.sync(conn, [COND])
    [[_, dismissed]] = _open(conn)
    assert dismissed is not None  # still dismissed while the condition holds

    assert alerts.sync(conn, []) == {"raised": 0, "resolved": 1}
    assert _open(conn) == []
    assert alerts.sync(conn, [COND]) == {"raised": 1, "resolved": 0}
    [[_, dismissed]] = _open(conn)
    assert dismissed is None  # a new occurrence is a new alert

from datetime import datetime, timedelta, timezone

import numpy as np
import pytest

from axis_analytics import simulate
from axis_analytics.etl import load_er_csv
from tests.conftest import CSV, reseed


@pytest.fixture(scope="module")
def baseline():
    return simulate.baseline(load_er_csv(CSV))


@pytest.fixture
def fresh(db_url, conn):
    reseed(db_url)
    now = datetime.now(timezone.utc)
    conn.run("UPDATE simulator_state SET last_simulated_at = :t", t=now - timedelta(days=3))
    return now


def _max_activity(conn):
    return conn.run("SELECT coalesce(max(id), 0) FROM activity_log")[0][0]


def _patient_count(conn):
    return conn.run("SELECT count(*) FROM patients")[0][0]


def test_a_three_day_gap_is_capped_to_24_hours(conn, baseline, fresh):
    last_id = conn.run("SELECT max(id) FROM patients")[0][0]
    result = simulate.step(conn, *baseline, now=fresh, seed=1)
    assert 0 < result["arrived"] <= 40  # about 14 ER arrivals a day
    created = conn.run("SELECT min(arrived_at) FROM patients WHERE admission_source = 'ER' AND id > :last",
                       last=last_id)[0][0]
    assert created >= fresh - timedelta(hours=24)


def test_rerunning_with_the_same_now_adds_nothing(conn, baseline, fresh):
    simulate.step(conn, *baseline, now=fresh, seed=1)
    patients, activity = _patient_count(conn), _max_activity(conn)
    assert simulate.step(conn, *baseline, now=fresh, seed=2) == {"arrived": 0, "admitted": 0, "discharged": 0, "left": 0}
    assert (_patient_count(conn), _max_activity(conn)) == (patients, activity)


def test_nobody_is_left_waiting_more_than_4_hours(conn, baseline, fresh):
    simulate.step(conn, *baseline, now=fresh, seed=1)
    late = conn.run("SELECT count(*) FROM patients WHERE status = 'Waiting' AND arrived_at < :t",
                    t=fresh - timedelta(hours=4))[0][0]
    assert late == 0
    over = conn.run("SELECT count(*) FROM patients WHERE seen_at - arrived_at > interval '4 hours'")[0][0]
    assert over == 0


def test_beds_and_inpatients_still_match(conn, baseline, fresh):
    result = simulate.step(conn, *baseline, now=fresh, seed=1)
    assert result["admitted"] > 0 and result["discharged"] > 0
    [[beds, inpatients, mismatched]] = conn.run("""
        SELECT (SELECT count(*) FROM beds WHERE status = 'Occupied'),
               (SELECT count(*) FROM patients WHERE status IN ('Admitted', 'Critical')),
               (SELECT count(*) FROM beds b JOIN patients p ON p.id = b.patient_id
                 WHERE p.status NOT IN ('Admitted', 'Critical'))""")
    assert beds == inpatients and mismatched == 0


def test_occupancy_stays_steady_over_a_day(conn, baseline, fresh):
    occupied = lambda: conn.run("SELECT count(*) FROM beds WHERE status = 'Occupied'")[0][0]  # noqa: E731
    before = occupied()
    simulate.step(conn, *baseline, now=fresh, seed=1)
    assert abs(occupied() - before) <= 30


def test_simulated_events_are_logged_as_simulator(conn, baseline, fresh):
    start = _max_activity(conn)
    simulate.step(conn, *baseline, now=fresh, seed=1)
    sources = conn.run("SELECT DISTINCT source FROM activity_log WHERE id > :id", id=start)
    assert sources == [["simulator"]]
    assert conn.run("SELECT last_simulated_at FROM simulator_state")[0][0] == fresh


def test_past_appointments_are_completed(conn, baseline, fresh):
    simulate.step(conn, *baseline, now=fresh, seed=1)
    stale = conn.run("SELECT count(*) FROM appointments WHERE status = 'Scheduled' "
                     "AND starts_at + make_interval(mins => duration_min) < :t", t=fresh)[0][0]
    assert stale == 0


def test_send_home_never_touches_a_patient_who_was_admitted_meanwhile(conn, fresh):
    # The job read P as Waiting, then a receptionist admitted P before the job sent P home.
    [[pid, bed]] = conn.run("SELECT patient_id, id FROM beds WHERE status = 'Occupied' ORDER BY id LIMIT 1")
    s = simulate._Sim(conn, np.random.default_rng(1))
    s.send_home(pid, datetime.now(timezone.utc))
    [[status]] = conn.run("SELECT status FROM patients WHERE id = :p", p=pid)
    assert status in ("Admitted", "Critical")
    assert conn.run("SELECT patient_id FROM beds WHERE id = :b", b=bed) == [[pid]]

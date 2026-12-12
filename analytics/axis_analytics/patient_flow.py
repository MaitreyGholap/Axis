"""Patient-flow analytics: when ER patients arrive (from the baseline) and how long inpatients stay (live)."""
import pandas as pd

from .bands import BAND_HOURS, BANDS, DAYS
from .wait_times import URGENCIES


def weekday_counts(er: pd.DataFrame) -> dict:
    """How many Mondays, Tuesdays, ... the dataset covers (each calendar day in its date range)."""
    days = pd.date_range(min(er.visit_date), max(er.visit_date), freq="D")
    counts = pd.Series(days.day_name()).value_counts()
    return {d: int(counts.get(d, 0)) for d in DAYS}


def arrival_profile(er: pd.DataFrame) -> list[dict]:
    """Average ER arrivals per clock hour for each weekday x band.

    visits in the cell / (number of that weekday in the data x hours in the band)
    e.g. 60 Monday-evening visits over 53 Mondays x 4 evening hours = 0.28 arrivals per hour.
    """
    counts = weekday_counts(er)
    visits = er.groupby(["day_of_week", "time_of_day"]).size()
    return [{"day": d, "band": b,
             "visitsPerHour": round(float(visits.get((d, b), 0)) / (counts[d] * len(BAND_HOURS[b])), 4)}
            for d in DAYS for b in BANDS]


def admission_rate_by_urgency(er: pd.DataFrame) -> list[dict]:
    admitted = er.outcome.eq("Admitted").groupby(er.urgency_level).mean()
    return [{"urgency": u, "rate": round(float(admitted[u]), 3)} for u in URGENCIES if u in admitted.index]


def los_by_department(patients: pd.DataFrame) -> list[dict]:
    """Average length of stay in days for discharged inpatients, by department (live data)."""
    done = patients[patients.status.eq("Discharged") & patients.admitted_at.notna() & patients.discharged_at.notna()]
    if done.empty:
        return []
    los_days = (pd.to_datetime(done.discharged_at, utc=True) - pd.to_datetime(done.admitted_at, utc=True)).dt.total_seconds() / 86400
    g = los_days.groupby(done.department_id).mean().sort_index()
    return [{"departmentId": k, "avgLosDays": round(float(v), 1)} for k, v in g.items()]

"""Wait-time analytics on the ER baseline (Kaggle "ER Wait Time", simulated). Plain pandas groupbys."""
import pandas as pd

from .bands import BANDS, DAYS

URGENCIES = ["Critical", "High", "Medium", "Low"]
BUCKETS = [(0, 15, "0-15m"), (15, 30, "15-30m"), (30, 45, "30-45m"), (45, 60, "45-60m"), (60, float("inf"), "60m+")]


def _r(x, digits=1):
    return None if pd.isna(x) else round(float(x), digits)


def distribution(er: pd.DataFrame) -> list[dict]:
    """How many visits fall into each wait bucket."""
    return [{"bucket": label, "count": int(((er.total_wait_min >= lo) & (er.total_wait_min < hi)).sum())}
            for lo, hi, label in BUCKETS]


def by_urgency_stage(er: pd.DataFrame) -> list[dict]:
    """Average minutes spent in each stage (registration, triage, doctor) by urgency: where is the bottleneck?"""
    g = er.groupby("urgency_level")[["registration_min", "triage_min", "doctor_min", "total_wait_min"]].mean()
    return [{"urgency": u, "registration": _r(g.loc[u, "registration_min"]), "triage": _r(g.loc[u, "triage_min"]),
             "doctor": _r(g.loc[u, "doctor_min"]), "total": _r(g.loc[u, "total_wait_min"])}
            for u in URGENCIES if u in g.index]


def heatmap(er: pd.DataFrame) -> list[dict]:
    """Average wait for every weekday x time-of-day cell (7 x 5)."""
    g = er.groupby(["day_of_week", "time_of_day"])["total_wait_min"].agg(["mean", "size"])
    cells = []
    for day in DAYS:
        for band in BANDS:
            if (day, band) in g.index:
                cells.append({"day": day, "band": band, "avgWait": _r(g.loc[(day, band), "mean"]),
                              "visits": int(g.loc[(day, band), "size"])})
            else:
                cells.append({"day": day, "band": band, "avgWait": None, "visits": 0})
    return cells


def nurse_ratio_effect(er: pd.DataFrame) -> list[dict]:
    """Average wait by patients-per-nurse (1 = one patient per nurse)."""
    g = er.groupby("nurse_patient_ratio")["total_wait_min"].mean().sort_index()
    return [{"ratio": int(k), "avgWait": _r(v)} for k, v in g.items()]


def lwbs_by_urgency(er: pd.DataFrame) -> list[dict]:
    """Share of visits that left without being seen, by urgency."""
    left = er.outcome.eq("Left Without Being Seen")
    g = left.groupby(er.urgency_level).mean()
    return [{"urgency": u, "rate": _r(g.get(u, 0.0), 3)} for u in URGENCIES if u in g.index]

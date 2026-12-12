"""Load and clean the Kaggle "ER Wait Time" dataset (simulated, 5,000 visits in 2024).

Cleaning decisions (each one checked against the data):
- The file is UTF-8 (read it as UTF-8 or "St. Mary’s" turns into mojibake).
- The hour inside "Visit Date" is random noise: visits are spread flat over all 24 hours and wait
  time does not change with it. The "Time of Day" label does carry the pattern (Evening ~100 min,
  Early Morning ~52 min), so we keep the label and use only the date part of the timestamp.
- Total wait must equal registration + triage + doctor. It does for every row; fail loudly if not.
"""
from pathlib import Path

import pandas as pd

COLUMNS = {
    "Visit ID": "visit_id",
    "Patient ID": "patient_id",
    "Hospital ID": "hospital_id",
    "Hospital Name": "hospital_name",
    "Region": "region",
    "Visit Date": "visit_date",
    "Day of Week": "day_of_week",
    "Season": "season",
    "Time of Day": "time_of_day",
    "Urgency Level": "urgency_level",
    "Nurse-to-Patient Ratio": "nurse_patient_ratio",
    "Specialist Availability": "specialist_available",
    "Facility Size (Beds)": "facility_beds",
    "Time to Registration (min)": "registration_min",
    "Time to Triage (min)": "triage_min",
    "Time to Medical Professional (min)": "doctor_min",
    "Total Wait Time (min)": "total_wait_min",
    "Patient Outcome": "outcome",
    "Patient Satisfaction": "satisfaction",
}


def load_er_csv(path) -> pd.DataFrame:
    raw = pd.read_csv(Path(path), encoding="utf-8")
    stages = raw["Time to Registration (min)"] + raw["Time to Triage (min)"] + raw["Time to Medical Professional (min)"]
    mismatched = int((stages != raw["Total Wait Time (min)"]).sum())
    if mismatched:
        raise ValueError(f"Total Wait Time != sum of stages in {mismatched} rows")

    df = raw.rename(columns=COLUMNS)[list(COLUMNS.values())]
    df["visit_date"] = pd.to_datetime(df["visit_date"]).dt.date  # drop the random hour
    for col in ["visit_id", "patient_id", "hospital_id", "hospital_name", "region", "day_of_week",
                "season", "time_of_day", "urgency_level", "outcome"]:
        df[col] = df[col].astype(str)
    return df


def replace_er_visits(conn, df: pd.DataFrame) -> int:
    """Replace the er_visits table with the cleaned rows (one INSERT from a JSON array)."""
    rows = df.assign(visit_date=df["visit_date"].astype(str)).to_json(orient="records")
    conn.run("DELETE FROM er_visits")
    conn.run("INSERT INTO er_visits SELECT * FROM json_populate_recordset(null::er_visits, CAST(:rows AS json))", rows=rows)
    return len(df)

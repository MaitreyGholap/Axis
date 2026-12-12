from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[2]
CSV = REPO / "data" / "raw" / "ER Wait Time Dataset.csv"


@pytest.fixture(scope="session")
def er():
    from axis_analytics.etl import load_er_csv

    return load_er_csv(CSV)

from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[2]
CSV = REPO / "data" / "raw" / "ER Wait Time Dataset.csv"


@pytest.fixture(scope="session")
def er():
    from axis_analytics.etl import load_er_csv

    return load_er_csv(CSV)


import os
import shutil
import socket
import subprocess


def _free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="session")
def db_url():
    """A throwaway Postgres (PGlite via the server's local-db.js), migrated and seeded."""
    node = shutil.which("node")
    if not node:
        pytest.skip("node is needed for the database tests")
    port = _free_port()
    env = {**os.environ, "PGLITE_PORT": str(port), "PGLITE_DATA_DIR": "memory"}
    server = subprocess.Popen([node, "src/local-db.js"], cwd=REPO / "server", env=env,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    line = server.stdout.readline()
    assert "ready" in line, line
    url = f"postgres://postgres@127.0.0.1:{port}/postgres"
    reseed(url)
    yield url
    server.terminate()
    server.wait(timeout=10)


def reseed(url):
    env = {**os.environ, "DATABASE_URL": url, "PG_POOL_MAX": "1"}
    subprocess.run([shutil.which("node"), "src/seed/seed.js"], cwd=REPO / "server", env=env,
                   check=True, capture_output=True, timeout=120)


@pytest.fixture
def conn(db_url):
    from axis_analytics.db import connect

    c = connect(db_url)
    yield c
    c.close()

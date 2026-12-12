"""Postgres access with pg8000 (pure Python, nothing compiled to install)."""
import ssl
from urllib.parse import parse_qs, unquote, urlparse

import pandas as pd
import pg8000.native


def connect(url: str) -> pg8000.native.Connection:
    u = urlparse(url)
    query = parse_qs(u.query)
    local = u.hostname in ("127.0.0.1", "localhost")
    needs_ssl = not local or query.get("sslmode", [""])[0] == "require"
    return pg8000.native.Connection(
        user=unquote(u.username or "postgres"),
        password=unquote(u.password) if u.password else None,
        host=u.hostname,
        port=u.port or 5432,
        database=(u.path or "/postgres").lstrip("/") or "postgres",
        ssl_context=ssl.create_default_context() if needs_ssl else None,
    )


def read_df(conn: pg8000.native.Connection, sql: str, **params) -> pd.DataFrame:
    rows = conn.run(sql, **params)
    columns = [c["name"] for c in conn.columns] if conn.columns else []
    return pd.DataFrame(rows, columns=columns)

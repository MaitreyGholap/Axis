"""Alerts: work out which conditions hold right now, then sync them with the alerts table.

Lifecycle (one open alert per condition_key, enforced by a unique index):
- condition holds and no open alert   -> raise a new alert
- condition holds and alert is open   -> leave it (a dismissed alert stays dismissed)
- condition gone and alert is open    -> mark it resolved
- condition comes back later          -> a new alert is raised
"""
WARD_FULL_SHARE = 0.95
WARD_HIGH_SHARE = 0.90
ER_WAIT_FACTOR = 1.5


def conditions(state: dict) -> list[dict]:
    out = []
    for w in state["wards"]:
        share = w["occupied"] / w["total"] if w["total"] else 0
        if share >= WARD_FULL_SHARE:
            out.append({"condition_key": f"ward_full:{w['id']}", "severity": "Critical",
                        "message": f"{w['name']} is full ({w['occupied']}/{w['total']} beds)",
                        "department_id": w["department_id"]})
        elif share >= WARD_HIGH_SHARE:
            out.append({"condition_key": f"ward_high:{w['id']}", "severity": "Warning",
                        "message": f"{w['name']} is at {round(share * 100)}% ({w['occupied']}/{w['total']} beds)",
                        "department_id": w["department_id"]})

    wait, baseline = state["er_wait_24h"], state["baseline_wait"]
    if wait is not None and wait > ER_WAIT_FACTOR * baseline:
        out.append({"condition_key": "er_wait_high", "severity": "Warning",
                    "message": f"ER waits averaging {round(wait)} min over the last 24h "
                               f"(dataset baseline {round(baseline)} min)",
                    "department_id": "DEPT-001"})

    if state["expected_admissions"] > state["free_general_private"]:
        out.append({"condition_key": "bed_shortfall", "severity": "Critical",
                    "message": f"{state['expected_admissions']:.1f} ER admissions expected this "
                               f"{state['band'].lower()}, only {state['free_general_private']} ward beds free",
                    "department_id": None})
    return out


def sync(conn, current: list[dict]) -> dict:
    open_keys = {k for (k,) in conn.run("SELECT condition_key FROM alerts WHERE resolved_at IS NULL")}
    current_keys = {c["condition_key"] for c in current}
    raised = 0
    for c in current:
        if c["condition_key"] in open_keys:
            conn.run("UPDATE alerts SET message = :message WHERE condition_key = :key AND resolved_at IS NULL",
                     message=c["message"], key=c["condition_key"])
        else:
            conn.run("INSERT INTO alerts (condition_key, severity, message, department_id) "
                     "VALUES (:key, :severity, :message, :dept)",
                     key=c["condition_key"], severity=c["severity"], message=c["message"], dept=c["department_id"])
            raised += 1
    gone = sorted(open_keys - current_keys)
    for key in gone:
        conn.run("UPDATE alerts SET resolved_at = now() WHERE condition_key = :key AND resolved_at IS NULL", key=key)
    return {"raised": raised, "resolved": len(gone)}

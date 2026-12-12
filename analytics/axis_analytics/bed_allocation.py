"""Bed allocation: how many ER admissions to expect in a time band, and what to do about it.

expected admissions = ER arrivals per hour (from the dataset, for this weekday and band)
                      x hours in the band
                      x share of ER visits that end in admission (from the dataset)
Then three plain rules turn the live bed picture into recommendations.
"""
from .bands import BAND_HOURS

ICU_MIN_FREE = 3          # fewer free ICU beds than this -> recommend clearing ICU step-downs
WARD_DIVERT_SHARE = 0.9   # a ward at 90%+ -> send new admissions elsewhere


def expected_admissions(profile: list[dict], admit_rate: float, day: str, band: str) -> float:
    vph = next(p["visitsPerHour"] for p in profile if p["day"] == day and p["band"] == band)
    return vph * len(BAND_HOURS[band]) * admit_rate


def _slug(name: str) -> str:
    return name.lower().replace(" ", "-")


def recommend(expected: float, free_by_type: dict, wards: dict, band: str) -> list[dict]:
    """free_by_type: {"ICU": n, "General": n, "Private": n}; wards: {name: {"occupied": n, "total": n}}."""
    recs = []
    if free_by_type.get("ICU", 0) < ICU_MIN_FREE:
        recs.append({
            "id": "icu-low",
            "title": "Free up ICU capacity",
            "description": f"Only {free_by_type.get('ICU', 0)} ICU beds are free.",
            "action": "Review ICU patients who are stable enough to step down to a ward",
        })
    free_ward_beds = free_by_type.get("General", 0) + free_by_type.get("Private", 0)
    if expected > free_ward_beds:
        recs.append({
            "id": "prepare-discharges",
            "title": "Prepare discharges before the rush",
            "description": f"{expected:.1f} ER admissions expected this {band.lower()} "
                           f"but only {free_ward_beds} ward beds are free.",
            "action": "Prioritise discharge paperwork for patients ready to go home",
        })
    for name, w in sorted(wards.items()):
        if w["total"] and w["occupied"] / w["total"] >= WARD_DIVERT_SHARE:
            recs.append({
                "id": f"divert-{_slug(name)}",
                "title": f"Divert admissions away from {name}",
                "description": f"{name} is {round(w['occupied'] / w['total'] * 100)}% full "
                               f"({w['occupied']} of {w['total']} beds).",
                "action": f"Send new admissions for {name} to a ward with free beds",
            })
    return recs

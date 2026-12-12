"""Time-of-day bands used by the ER dataset, mapped to IST clock hours by Axis.

The dataset labels each visit with a band ("Evening", ...). Its timestamps' hours are random, so the
band label is what we analyse. To use the bands live (simulator, forecasts) we need clock hours:
"""
from datetime import timedelta, timezone

# India Standard Time: UTC+5:30 all year (no daylight saving), so a fixed offset is exact.
IST = timezone(timedelta(hours=5, minutes=30))

BANDS = ["Early Morning", "Late Morning", "Afternoon", "Evening", "Night"]

BAND_HOURS = {
    "Early Morning": range(5, 8),     # 05:00-08:00
    "Late Morning": range(8, 12),     # 08:00-12:00
    "Afternoon": range(12, 17),       # 12:00-17:00
    "Evening": range(17, 21),         # 17:00-21:00
    "Night": [21, 22, 23, 0, 1, 2, 3, 4],  # 21:00-05:00
}

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def band_for_hour(hour: int) -> str:
    for band in BANDS:
        if hour in BAND_HOURS[band]:
            return band
    raise ValueError(f"hour out of range: {hour}")

from axis_analytics.bands import BANDS, BAND_HOURS, band_for_hour


def test_known_hours():
    assert band_for_hour(18) == "Evening"
    assert band_for_hour(2) == "Night"
    assert band_for_hour(6) == "Early Morning"
    assert band_for_hour(9) == "Late Morning"
    assert band_for_hour(13) == "Afternoon"


def test_every_hour_has_exactly_one_band():
    for hour in range(24):
        assert sum(hour in BAND_HOURS[b] for b in BANDS) == 1


def test_band_lengths_cover_the_day():
    assert sum(len(BAND_HOURS[b]) for b in BANDS) == 24

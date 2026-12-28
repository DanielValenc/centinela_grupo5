import json
from datetime import datetime, timedelta

import pytest

from app.infrastructure.sources import open_meteo_rainfall_source as open_meteo

NOW = datetime(2026, 12, 15, 22, 30, tzinfo=open_meteo.ECUADOR)


def forecast(times, values, unit="mm"):
    return {"hourly_units": {"precipitation": unit}, "utc_offset_seconds": -18000,
            "hourly": {"time": times, "precipitation": values}}


def hours(*offsets):
    end = NOW.replace(minute=0)
    return [(end + timedelta(hours=o)).strftime("%Y-%m-%dT%H:%M") for o in offsets]


def test_open_meteo_conserva_las_ultimas_24_horas_completas():
    data = forecast(hours(-24, -23, -1, 0, 1), [9, 1, None, 2.5, 9])

    rows = open_meteo.parse(data, NOW, -0.1, -78.4)

    assert [r.value for r in rows] == [1.0, 2.5]
    assert all(r.is_estimate and not r.is_stale for r in rows)


@pytest.mark.parametrize("data", [
    forecast(hours(0), [None]),
    forecast(hours(0), [-1]),
    forecast(hours(0), [1], unit="inch"),
])
def test_open_meteo_rechaza_datos_invalidos(data):
    with pytest.raises(ValueError):
        open_meteo.parse(data, NOW, 0, 0)


def test_open_meteo_fetch_consulta_la_api():
    urls = []
    now = datetime.now(open_meteo.ECUADOR).replace(minute=0)

    def get(url):
        urls.append(url)
        return json.dumps(forecast([now.strftime("%Y-%m-%dT%H:%M")], [3])).encode()

    rows = open_meteo.OpenMeteoRainfallSource(get=get).fetch()

    assert rows[0].value == 3
    assert urls[0].startswith(open_meteo.API)

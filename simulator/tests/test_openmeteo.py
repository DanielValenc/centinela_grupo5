import json
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path

from simulator.external_data.scraper_openmeteo import EC, consultar, extraer

AHORA = datetime(2026, 12, 15, 22, 30, tzinfo=EC)


def ejemplo(url):
    return {"utc_offset_seconds": -18000, "hourly_units": {"precipitation": "mm"},
            "hourly": {"time": [f"2026-12-15T{h}:00" for h in range(19, 24)],
                       "precipitation": [1.2, None, 0, 2.5, 10]}}


def fallo(url):
    raise TimeoutError("Sin conexión")


class PruebasOpenMeteo(unittest.TestCase):
    def test_horas_completas(self):
        serie = extraer(ejemplo(""), AHORA)
        self.assertEqual(len(serie), 24)
        self.assertEqual([x["precipitacion_mm"] for x in serie[-4:]], [1.2, None, 0, 2.5])
        self.assertEqual(serie[-1]["fin_hora"], "2026-12-15T22:00:00-05:00")

    def test_hora_faltante(self):
        datos = ejemplo("")
        datos["hourly"]["precipitation"][-2] = None
        with self.assertRaises(ValueError):
            extraer(datos, AHORA)

    def test_valores_invalidos(self):
        for valor in (-1, float("nan"), "3"):
            datos = ejemplo("")
            datos["hourly"]["precipitation"][-2] = valor
            with self.assertRaises(ValueError):
                extraer(datos, AHORA)

    def test_respaldo_por_punto(self):
        with tempfile.TemporaryDirectory() as tmp:
            carpeta = Path(tmp)
            ruta = consultar(-0.2, -78.5, carpeta, ejemplo, AHORA)
            previa = json.loads(ruta.read_text(encoding="utf8"))
            self.assertFalse(previa["metadatos"]["desactualizado"])
            respaldo = consultar(-0.2, -78.5, carpeta, fallo, AHORA + timedelta(hours=1))
            dato = json.loads(respaldo.read_text(encoding="utf8"))
            self.assertTrue(dato["metadatos"]["desactualizado"])
            self.assertEqual(dato["metadatos"]["ultima_consulta_exitosa"], AHORA.isoformat())
            self.assertEqual(dato["lluvias"], previa["lluvias"])
            with self.assertRaises(ValueError):
                consultar(-0.3, -78.5, carpeta, fallo, AHORA)

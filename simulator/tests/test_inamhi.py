import json
import tempfile
import unittest
from pathlib import Path
from simulator.external_data.scraper_inamhi import extraer, guardar, MESES

CSV = ("Estacion;NombreEstacion;longitud2;latitud2;altitud;anio;" + ";".join(MESES)
       + "\nM0024;IÑAQUITO;-78,48;-0,17;2789;2019;0;12,5" + ";" * 10).encode("cp850")


class PruebasInamhi(unittest.TestCase):
    def test_valores(self):
        fila = extraer(CSV, "M0024", 2019)[0]
        self.assertEqual(fila["estacion"], "IÑAQUITO")
        mm = fila["precipitacion_mensual_mm"]
        self.assertEqual([mm["ene"], mm["feb"], mm["mar"]], [0, 12.5, None])

    def test_filtros(self):
        for params in [("M9999", None), (None, 2026)]:
            with self.assertRaises(ValueError):
                extraer(CSV, *params)

    def test_html(self):
        with self.assertRaises(ValueError):
            extraer(b"<html>Error</html>")

    def test_json(self):
        with tempfile.TemporaryDirectory() as tmp:
            ruta = guardar(extraer(CSV), Path(tmp) / "inamhi")
            datos = json.loads(ruta.read_text(encoding="utf8"))
            self.assertEqual(datos["metadatos"]["total_mediciones"], 2)
            self.assertTrue(datos["metadatos"]["historico"])

import unittest

from scrapy.http import HtmlResponse

from simulator.external_data.scraper_sismos import URL, extraer


class PruebasSismos(unittest.TestCase):
    def test_tabla_anidada_y_revision(self):
        fila = """<tr><td>1</td><td><a>igepn2026abc</a></td>
        <td>3,3</td><td>MLv</td><td>2026-12-15 06:58:51</td>
        <td>2.399° S</td><td>79.845° W</td><td>73.9</td><td>Guayas</td>
        <td>Guayas</td><td>{}</td><td>2026-12-15 11:58:51</td><td></td></tr>"""
        html = ("<table><tr><td><table>" + fila.format("Preliminar")
                + fila.format("Revisado") + "</table></td></tr></table>")
        eventos = extraer(HtmlResponse(URL, body=html, encoding="utf8"))
        self.assertEqual(len(eventos), 1)
        self.assertEqual(eventos[0]["estado"], "Revisado")
        self.assertEqual(eventos[0]["ubicacion"], {"latitud": -2.399, "longitud": -79.845})
        self.assertEqual(eventos[0]["magnitud"], 3.3)

    def test_pagina_vacia(self):
        with self.assertRaises(ValueError):
            extraer(HtmlResponse(URL, body=b"<html></html>"))

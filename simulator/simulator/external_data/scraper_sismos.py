"""Descarga la tabla de eventos del IG-EPN con Scrapy."""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import scrapy
from scrapy.crawler import CrawlerProcess

URL = "https://apps2.igepn.edu.ec/sismos/index2.html"
EC = timezone(timedelta(hours=-5))
CARPETA = Path(__file__).resolve().parent / "datos" / "sismos"


def coordenada(texto, limite):
    valor = float(re.sub(r"[°ºNSEWO\s]", "", texto.upper()).replace(",", "."))
    if not -limite <= valor <= limite:
        raise ValueError(texto)
    return -abs(valor) if texto.upper().endswith(("S", "W", "O")) else valor


def extraer(response):
    eventos = {}
    for fila in response.css("tr"):
        # La tabla de eventos está dentro de otra fila de la página.
        celdas = fila.xpath("./th | ./td")
        if celdas.xpath(".//table"):
            continue
        campos = [" ".join(c.xpath("string(.)").get().split()) for c in celdas]
        inicio = next((i for i, c in enumerate(campos) if re.fullmatch(r"igepn\w+", c, re.I)), None)
        if inicio is None:
            continue
        campos = campos[inicio:]
        if len(campos) != 12:
            raise ValueError(f"{campos[0]}: se esperaban 12 campos desde el ID y llegaron {len(campos)}")
        identificador, mag, tipo, local, lat, lon, prof, region, ciudad, estado, utc, actual = campos
        eventos[identificador] = {
            "id": identificador,
            "magnitud": float(mag.replace(",", ".")),
            "tipo_magnitud": tipo,
            "fecha_local": datetime.fromisoformat(local).isoformat(),
            "fecha_utc": datetime.fromisoformat(utc).replace(tzinfo=timezone.utc).isoformat(),
            "ubicacion": {"latitud": coordenada(lat, 90), "longitud": coordenada(lon, 180)},
            "profundidad_km": float(prof.replace(",", ".")),
            "region": region,
            "ciudad_mas_cercana": ciudad,
            "estado": estado,
            "actualizacion_local": datetime.fromisoformat(actual).isoformat() if actual else None,
        }
    if not eventos:
        raise ValueError("No se encontraron eventos en la tabla del IG-EPN.")
    return list(eventos.values())


def guardar(eventos, metodo="Scrapy"):
    fecha = datetime.now(EC)
    ruta = CARPETA / f"sismos_{fecha:%Y-%m-%d_%H-%M-%S_%f}.json"
    datos = {
        "metadatos": {
            "fuente": "Instituto Geofísico - Escuela Politécnica Nacional",
            "url": URL, "fecha_extraccion": fecha.isoformat(),
            "metodo": metodo, "total_sismos": len(eventos),
        },
        "sismos": eventos,
    }
    contenido = json.dumps(datos, ensure_ascii=False, allow_nan=False, indent=2)
    CARPETA.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(".tmp")
    temporal.write_text(contenido, encoding="utf-8")
    temporal.replace(ruta)
    print(f"Guardados {len(eventos)} sismos en {ruta}")
    return ruta


class SismosSpider(scrapy.Spider):
    name = "sismos_igepn"
    start_urls = [URL]
    custom_settings = {"ROBOTSTXT_OBEY": True, "DOWNLOAD_TIMEOUT": 30,
                       "USER_AGENT": "ProyectoAcademicoCentinela/1.0"}
    archivo = None

    def parse(self, response):
        eventos = extraer(response)
        self.archivo = guardar(eventos)
        yield from eventos


if __name__ == "__main__":
    proceso = CrawlerProcess({"LOG_LEVEL": "WARNING"})
    crawler = proceso.create_crawler(SismosSpider)
    proceso.crawl(crawler)
    proceso.start()
    if not crawler.spider or not crawler.spider.archivo:
        raise SystemExit("No se guardó ningún archivo nuevo. Revisa el error anterior.")

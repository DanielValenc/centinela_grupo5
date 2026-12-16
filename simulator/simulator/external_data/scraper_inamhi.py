"""Descarga de precipitación histórica mensual publicada por el INAMHI."""
import argparse
import csv
import io
import json
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen

URL = "https://www.datosabiertos.gob.ec/dataset/eaa8894f-68d1-4a15-80f8-1a6f528f946c/resource/98c77d18-e863-4e00-8a22-eb47f2981d9c/download/inamhi-precipitacion-2019diciembre.csv"
CARPETA = Path(__file__).resolve().parent / "datos" / "inamhi"
MESES = "ene feb mar abr may jun jul ago sep oct nov dic".split()


def numero(valor):
    n = float(valor.replace(",", "."))
    if not math.isfinite(n):
        raise ValueError("Valor no finito en el CSV")
    return n


def extraer(contenido, estacion=None, anio=None):
    filas = csv.DictReader(io.StringIO(contenido.decode("cp850")), delimiter=";")
    if filas.fieldnames != ["Estacion", "NombreEstacion", "longitud2", "latitud2",
                            "altitud", "anio", *MESES]:
        raise ValueError("El encabezado del CSV del INAMHI cambió")
    registros = []
    for fila in filas:
        codigo = fila["Estacion"].strip()
        year = int(fila["anio"])
        if (estacion and estacion != codigo) or (anio is not None and year != anio):
            continue
        if None in fila or None in fila.values():
            raise ValueError(f"Fila incompleta o con columnas adicionales: {codigo}")
        valores = {}
        for mes in MESES:
            dato = fila[mes].strip()
            valores[mes] = numero(dato) if dato else None
            if valores[mes] is not None and valores[mes] < 0:
                raise ValueError(f"Lluvia negativa en {codigo}, {year}, {mes}")
        if all(v is None for v in valores.values()):
            continue
        registros.append({"codigo": codigo, "estacion": fila["NombreEstacion"].strip(),
                          "anio": year, "latitud": numero(fila["latitud2"]) if fila["latitud2"] else None,
                          "longitud": numero(fila["longitud2"]) if fila["longitud2"] else None,
                          "precipitacion_mensual_mm": valores})
    if not registros:
        raise ValueError("Sin mediciones para esa selección. La serie llega hasta 2019.")
    return registros


def guardar(registros, carpeta=CARPETA):
    fecha = datetime.now(timezone(timedelta(hours=-5)))
    years = [r["anio"] for r in registros]
    meta = {"fuente": "INAMHI - Datos Abiertos Ecuador", "url": URL,
            "fecha_extraccion": fecha.isoformat(), "frecuencia": "mensual",
            "historico": True, "unidad": "mm", "anio_inicio": min(years),
            "anio_fin": max(years), "total_estaciones": len({r["codigo"] for r in registros}),
            "total_mediciones": sum(v is not None for r in registros
                                    for v in r["precipitacion_mensual_mm"].values())}
    carpeta.mkdir(parents=True, exist_ok=True)
    ruta = carpeta / f"lluvia_mensual_{fecha:%Y-%m-%d_%H-%M-%S_%f}.json"
    temporal = ruta.with_suffix(".tmp")
    temporal.write_text(json.dumps({"metadatos": meta, "lluvias": registros},
                                   indent=2, ensure_ascii=False, allow_nan=False), encoding="utf8")
    temporal.replace(ruta)
    return ruta


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--estacion", type=str.upper, help="Ejemplo: M0024 (Iñaquito)")
    parser.add_argument("--anio", type=int, help="Año histórico hasta 2019")
    args = parser.parse_args()
    try:
        with urlopen(URL, timeout=60) as respuesta:
            registros = extraer(respuesta.read(), args.estacion, args.anio)
        print("Archivo guardado:", guardar(registros))
    except (OSError, ValueError, csv.Error) as error:
        raise SystemExit(f"No se generó un JSON nuevo: {error}")

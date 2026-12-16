"""Precipitación horaria estimada por Open-Meteo para el simulador."""
import argparse
import json
import math
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

EC = timezone(timedelta(hours=-5))
API = "https://api.open-meteo.com/v1/forecast"
DATOS = Path(__file__).resolve().parent / "datos" / "openmeteo"


def extraer(datos, ahora):
    if datos["hourly_units"]["precipitation"] != "mm" or datos["utc_offset_seconds"] != -18000:
        raise ValueError("Unidad o zona horaria inesperada")
    fin = ahora.astimezone(EC).replace(minute=0, second=0, microsecond=0)
    horas = datos["hourly"]
    valores = {}
    for texto, mm in zip(horas["time"], horas["precipitation"], strict=True):
        fecha = datetime.fromisoformat(texto).replace(tzinfo=EC)
        if not fin - timedelta(hours=24) < fecha <= fin:
            continue
        if mm is not None and (type(mm) not in (float, int) or not math.isfinite(mm) or mm < 0):
            raise ValueError("Precipitación inválida")
        valores[fecha] = mm
    if valores.get(fin) is None:
        raise ValueError("Falta la última hora completa")
    return [{"fin_hora": hora.isoformat(), "precipitacion_mm": valores.get(hora)}
            for hora in (fin - timedelta(hours=i) for i in range(23, -1, -1))]


def descargar(url):
    with urlopen(url, timeout=30) as respuesta:
        return json.load(respuesta)


def consultar(lat, lon, carpeta=DATOS, obtener=descargar, ahora=None):
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("Coordenadas fuera de rango")
    url = API + "?" + urlencode(dict(latitude=lat, longitude=lon, hourly="precipitation",
                                   past_hours=24, forecast_hours=1, timezone="America/Guayaquil"))
    destino = carpeta / f"{lat}_{lon}"
    destino.mkdir(parents=True, exist_ok=True)
    try:
        datos = obtener(url)
        fecha = ahora or datetime.now(EC)
        serie = extraer(datos, fecha)
    except (OSError, ValueError, KeyError, TypeError) as error:
        fecha = ahora or datetime.now(EC)
        for previa in sorted(destino.glob("lluvia_*.json"), reverse=True):
            try:
                resultado = json.loads(previa.read_text(encoding="utf8"))
                meta = resultado["metadatos"]
                if meta["url"] == url and resultado["lluvias"][-1]["precipitacion_mm"] is not None:
                    meta.update(desactualizado=True, ultimo_intento=fecha.isoformat(), error=str(error))
                    break
            except (OSError, ValueError, KeyError, IndexError, TypeError):
                continue
        else:
            raise ValueError(f"Sin descarga ni respaldo para este punto: {error}") from error
    else:
        meta = dict(fuente="Open-Meteo", url=url, tipo="estimacion_modelada",
                    latitud=lat, longitud=lon, ultima_consulta_exitosa=fecha.isoformat(),
                    ultimo_intento=fecha.isoformat(), desactualizado=False)
        resultado = {"metadatos": meta, "lluvias": serie}
    prefijo = "respaldo" if meta["desactualizado"] else "lluvia"
    archivo = destino / f"{prefijo}_{fecha:%Y-%m-%d_%H-%M-%S_%f}.json"
    temporal = archivo.with_suffix(".tmp")
    temporal.write_text(json.dumps(resultado, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf8")
    temporal.replace(archivo)
    return archivo


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--punto", nargs=2, type=float, metavar=("LAT", "LON"),
                        default=(-0.1783, -78.4877), help="Por defecto Iñaquito")
    parser.add_argument("--cada-hora", action="store_true", help="Repetir hasta Ctrl+C")
    args = parser.parse_args()
    try:
        while True:
            inicio = time.monotonic()
            try:
                ruta = consultar(*args.punto)
                print("Respaldo desactualizado:" if ruta.name.startswith("respaldo") else "Estimaciones guardadas:", ruta, flush=True)
            except (OSError, ValueError) as error:
                if not args.cada_hora:
                    raise SystemExit(str(error))
                print(error, flush=True)
            if not args.cada_hora:
                break
            time.sleep(max(0, 3600 - (time.monotonic() - inicio)))
    except KeyboardInterrupt:
        print("Consulta horaria detenida.")

import type { RainfallSourcePort } from '../../application/ports/rainfall-source.port';
import type { Rainfall } from '../../domain/entities/rainfall';

const position = { latitude: -0.1783, longitude: -78.4877 };
const archive = 'https://www.datosabiertos.gob.ec/dataset/eaa8894f-68d1-4a15-80f8-1a6f528f946c/resource/98c77d18-e863-4e00-8a22-eb47f2981d9c/download/inamhi-precipitacion-2019diciembre.csv';
const hour = 3600000;

interface Forecast {
  hourly_units: { precipitation: string };
  utc_offset_seconds: number;
  hourly: { time: string[]; precipitation: (number | null)[] };
}

export function hourly(data: Forecast, now = Date.now()): Rainfall[] {
  const { time, precipitation } = data.hourly;
  if (data.hourly_units.precipitation !== 'mm' || data.utc_offset_seconds !== -18000 ||
      time.length !== precipitation.length) throw new Error('Formato inesperado de Open-Meteo');
  const end = Math.floor(now / hour) * hour;
  const rows = new Map<number, Rainfall>();
  time.forEach((local, i) => {
    const at = Date.parse(local + '-05:00');
    if (!(at > end - 24 * hour && at <= end)) return;
    const value = precipitation[i];
    if (value === null) return;
    if (!Number.isFinite(value) || value < 0) throw new Error('Lluvia inválida');
    rows.set(at, { ...position, kind: 'rainfall', source: 'open_meteo', value,
      isEstimate: true, isStale: false, timestamp: new Date(at).toISOString() });
  });
  if (!rows.has(end)) throw new Error('Falta la última hora completa');
  return [...rows.values()];
}

// El archivo histórico usa CP850. Solo se leen columnas ASCII de la estación.
export function monthly(csv: string, station = 'M0024'): Rainfall[] {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (header !== 'Estacion;NombreEstacion;longitud2;latitud2;altitud;anio;ene;feb;mar;abr;may;jun;jul;ago;sep;oct;nov;dic')
    throw new Error('Encabezado INAMHI inesperado');
  const rows: Rainfall[] = [];
  for (const line of lines) {
    const [code, , lon, lat, , year, ...months] = line.split(';').map(x => x.trim());
    if (code !== station) continue;
    const latitude = Number(lat.replace(',', '.')), longitude = Number(lon.replace(',', '.'));
    if (months.length !== 12 || !/^\d{4}$/.test(year) || !lat || !lon ||
        !(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) throw new Error('Estación inválida');
    months.forEach((raw, m) => {
      if (!raw || raw === 'NA' || raw === '-9999') return;
      const value = Number(raw.replace(',', '.'));
      if (!Number.isFinite(value) || value < 0) throw new Error('Valor mensual inválido');
      rows.push({ kind: 'rainfall', source: 'inamhi', latitude, longitude, value,
        timestamp: new Date(Date.UTC(Number(year), m, 1, 5)).toISOString(),
        isEstimate: false, isStale: true });
    });
  }
  if (!rows.length) throw new Error('Sin historial INAMHI');
  return rows;
}

export class InamhiRainfallSource implements RainfallSourcePort {
  async fetch() {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({ latitude: String(position.latitude),
      longitude: String(position.longitude), timezone: 'America/Guayaquil',
      hourly: 'precipitation', past_days: '1', forecast_days: '1' }).toString();
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('Open-Meteo ' + response.status);
    return hourly(await response.json() as Forecast);
  }

  async history() {
    const response = await fetch(archive, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error('INAMHI ' + response.status);
    return monthly(Buffer.from(await response.arrayBuffer()).toString('latin1'));
  }
}

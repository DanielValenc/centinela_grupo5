import type { EarthquakeSourcePort } from '../../application/ports/earthquake-source.port';
import type { Earthquake } from '../../domain/entities/earthquake';

function numeric(raw: string) {
  const value = Number(raw.replace(',', '.'));
  if (!raw.trim() || !Number.isFinite(value)) throw new Error('Número IG-EPN inválido');
  return value;
}

function coordinate(raw: string, limit: number) {
  const value = numeric(raw.replace(/[°ºNSEWO\s]/gi, ''));
  if (Math.abs(value) > limit) throw new Error('Coordenada inválida');
  return /[SWO]$/i.test(raw) ? -Math.abs(value) : value;
}

export function parseQuakes(html: string): Earthquake[] {
  const events = new Map<string, Earthquake>();
  for (const row of html.split(/<tr\b[^>]*>/i)) {
    const cells = [...row.split(/<\/tr>/i)[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
      .map(c => c[1].replace(/<[^>]*>/g, '').replace(/&(?:deg|#176);/gi, '°')
        .replace(/&nbsp;/gi, ' ').trim());
    const start = cells.findIndex(x => /^igepn\w+$/i.test(x));
    if (start < 0) continue;
    if (cells.length - start !== 12) throw new Error('Columnas IG-EPN inesperadas');
    const [id, mag, , , lat, lon, depth, , , , utc] = cells.slice(start);
    events.set(id, { id, kind: 'earthquake', source: 'igepn', value: numeric(mag),
      latitude: coordinate(lat, 90), longitude: coordinate(lon, 180), depthKm: numeric(depth),
      timestamp: new Date(utc.replace(/\s+/, 'T') + 'Z').toISOString(),
      isStale: false, isEstimate: false });
  }
  return [...events.values()];
}

export class IgEpnEarthquakeSource implements EarthquakeSourcePort {
  async fetch() {
    const response = await fetch('https://apps2.igepn.edu.ec/sismos/index2.html',
      { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('IG-EPN ' + response.status);
    return parseQuakes(await response.text());
  }
}

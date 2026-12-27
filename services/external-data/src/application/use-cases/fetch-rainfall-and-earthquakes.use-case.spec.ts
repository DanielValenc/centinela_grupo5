import { FetchRainfallAndEarthquakesUseCase } from './fetch-rainfall-and-earthquakes.use-case';
import { monthly, hourly } from '../../infrastructure/sources/inamhi-rainfall.source';
import { parseQuakes } from '../../infrastructure/sources/ig-epn-earthquake.source';
import type { ClimaYSismos } from '../../domain/events/clima-y-sismos.event';

const now = Date.parse('2026-12-16T03:30:00Z');
const data = { hourly_units: { precipitation: 'mm' }, utc_offset_seconds: -18000,
  hourly: { time: ['2026-12-15T22:00', '2026-12-15T23:00'], precipitation: [0, 12] } };
const row = '<tr><td><a>igepn1</a></td><td>3,3</td><td>MLv</td><td></td>' +
  '<td>2.399° S</td><td>79.845° W</td><td>73.9</td><td></td><td></td><td></td>' +
  '<td>2026-12-15 11:58:51</td><td></td></tr>';

test('omite pronósticos futuros y conserva el cero', () => {
  expect(hourly(data, now).map(x => x.value)).toEqual([0]);
});
test('rechaza lecturas sin hora reciente', () => {
  expect(() => hourly(data, now + 7200000)).toThrow();
});
test('INAMHI distingue los meses vacíos de los meses secos', () => {
  const csv = 'Estacion;NombreEstacion;longitud2;latitud2;altitud;anio;ene;feb;mar;abr;may;jun;jul;ago;sep;oct;nov;dic\n' +
    'M0024;IÑAQUITO;-78,48;-0,17;2789;2019;0;12,5' + ';'.repeat(10);
  expect(monthly(csv).map(x => x.value)).toEqual([0, 12.5]);
});
test('IG-EPN deduplica revisiones y aplica hemisferios', () => {
  const result = parseQuakes('<tr><td><table>' + row + row.replace('3,3', '4,1') + '</table></td></tr>');
  expect(result.map(x => [x.latitude, x.longitude, x.value])).toEqual([[-2.399, -79.845, 4.1]]);
});
test('una caída conserva la fecha original sin afectar al IG-EPN', async () => {
  const previous = hourly(data, now)[0];
  const events: ClimaYSismos[] = [];
  const task = new FetchRainfallAndEarthquakesUseCase(
    { fetch: async () => { throw new Error('offline'); } }, { fetch: async () => parseQuakes(row) },
    { latest: async () => previous, save: async () => { throw new Error('No sobrescribir'); } },
    { latest: async () => undefined, save: async () => {} },
    { publish: async event => { events.push(event); } });
  await task.execute();
  expect(events.find(x => x.kind === 'rainfall')).toEqual({ ...previous, isStale: true, eventId: expect.any(String) });
  expect(events.find(x => x.kind === 'earthquake')?.isStale).toEqual(false);
  expect(previous.isStale).toEqual(false);
});
test('publica todos los sismos posteriores a la consulta anterior', async () => {
  const [base] = parseQuakes(row);
  const at = (id: string, hourOfDay: string) => ({ ...base, id, timestamp: `2026-12-15T${hourOfDay}:00:00.000Z` });
  const events: ClimaYSismos[] = [];
  const task = new FetchRainfallAndEarthquakesUseCase(
    { fetch: async () => hourly(data, now) },
    { fetch: async () => [at('a', '09'), at('b', '11'), at('c', '12')] },
    { latest: async () => undefined, save: async () => {} },
    { latest: async () => at('a', '09'), save: async () => {} },
    { publish: async event => { events.push(event); } });
  await task.execute();
  expect(events.filter(x => x.kind === 'earthquake').map(x => x.timestamp.slice(11, 13))).toEqual(['11', '12']);
});

test('sin fuente ni dato anterior informa la consulta incompleta', async () => {
  const down = { fetch: async () => { throw new Error('offline'); } };
  const empty = { latest: async () => undefined, save: async () => {} };
  const task = new FetchRainfallAndEarthquakesUseCase(down, down, empty, empty, { publish: async () => {} });
  await expect(task.execute()).rejects.toThrow('Consulta incompleta');
});

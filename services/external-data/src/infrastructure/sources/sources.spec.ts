import { InamhiRainfallSource, monthly } from './inamhi-rainfall.source';
import { IgEpnEarthquakeSource } from './ig-epn-earthquake.source';

const header = 'Estacion;NombreEstacion;longitud2;latitud2;altitud;anio;ene;feb;mar;abr;may;jun;jul;ago;sep;oct;nov;dic';
const row = '<tr><td>igepn1</td><td>3,3</td><td>MLv</td><td></td><td>2.399° S</td><td>79.845° W</td>' +
  '<td>73.9</td><td></td><td></td><td></td><td>2026-12-15 11:58:51</td><td></td></tr>';

afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

function answer(body: string, status = 200) {
  return jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(body, { status }));
}

test('Open-Meteo devuelve la lluvia estimada de la última hora', async () => {
  jest.useFakeTimers().setSystemTime(Date.parse('2026-12-16T03:30:00Z'));
  answer(JSON.stringify({ hourly_units: { precipitation: 'mm' }, utc_offset_seconds: -18000,
    hourly: { time: ['2026-12-15T22:00'], precipitation: [2] } }));
  const [rain] = await new InamhiRainfallSource().fetch();
  expect(rain).toMatchObject({ source: 'open_meteo', value: 2, isEstimate: true });
});

test('INAMHI descarga el histórico de Iñaquito', async () => {
  answer(header + '\nM0024;INAQUITO;-78,48;-0,17;2789;2019;5' + ';'.repeat(11));
  await expect(new InamhiRainfallSource().history()).resolves.toHaveLength(1);
});

test('IG-EPN lee la tabla de sismos', async () => {
  answer(row);
  const [quake] = await new IgEpnEarthquakeSource().fetch();
  expect(quake).toMatchObject({ id: 'igepn1', value: 3.3, depthKm: 73.9 });
});

test('una respuesta con error de cualquier fuente se informa', async () => {
  answer('', 503);
  await expect(new InamhiRainfallSource().fetch()).rejects.toThrow('Open-Meteo 503');
  await expect(new InamhiRainfallSource().history()).rejects.toThrow('INAMHI 503');
  await expect(new IgEpnEarthquakeSource().fetch()).rejects.toThrow('IG-EPN 503');
});

test('rechaza un archivo que no es el del INAMHI', () => {
  expect(() => monthly('<html></html>')).toThrow();
});

import viviendaDePrueba from '../data/vivienda.json';
import { traducirNivelRiesgo } from '../utils/nivelRiesgo';

describe('traducirNivelRiesgo', () => {
  it.each([
    ['low', 'bajo'],
    ['medium', 'medio'],
    ['high', 'alto'],
  ])('convierte %s en %s', (recibido, esperado) => {
    expect(traducirNivelRiesgo(recibido)).toBe(esperado);
  });

  it.each(['critical', 'bajo', 'LOW', '', 'toString'])('da error con "%s" y no asume riesgo bajo', (recibido) => {
    expect(() => traducirNivelRiesgo(recibido)).toThrow(`Nivel de riesgo desconocido: "${recibido}"`);
  });

  it('entiende los datos de prueba de la vivienda', () => {
    expect(traducirNivelRiesgo(viviendaDePrueba.riskLevel)).toBe('bajo');
  });
});

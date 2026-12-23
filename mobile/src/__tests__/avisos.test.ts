import avisosDePrueba from '../data/avisos.json';
import { Aviso } from '../types/aviso';
import { etiquetaDia, horaCorta, subtituloAviso } from '../utils/fechaAviso';
import { problemasDeAvisos } from '../utils/validarAvisos';

const avisos = avisosDePrueba as Aviso[];

// Fechas en hora local para que las pruebas no dependan de la zona horaria de quien las corre.
const local = (mes: number, dia: number, hora = 0, minuto = 0) => new Date(2026, mes - 1, dia, hora, minuto);
const ahora = local(12, 14, 10, 0);

function aviso(parcial: Partial<Aviso>): Aviso {
  return { id: 'x', titulo: 'Título', fecha: local(12, 14, 8, 0).toISOString(), tono: 'neutro', icono: 'inicio', ...parcial };
}

describe('datos de prueba', () => {
  it('tienen al menos 5 avisos', () => {
    expect(avisos.length).toBeGreaterThanOrEqual(5);
  });

  it('no tienen problemas de formato', () => {
    expect(problemasDeAvisos(avisos)).toEqual([]);
  });

  it('van del más nuevo al más antiguo', () => {
    const tiempos = avisos.map((a) => new Date(a.fecha).getTime());
    expect(tiempos).toEqual([...tiempos].sort((a, b) => b - a));
  });
});

describe('problemasDeAvisos', () => {
  it('detecta id repetido, fecha inválida, tono e ícono desconocidos', () => {
    const malos = [
      aviso({ id: 'a' }),
      aviso({ id: 'a', fecha: 'ayer' }),
      aviso({ id: 'b', tono: 'rojo' as never, icono: 'gato' as never }),
    ];
    const problemas = problemasDeAvisos(malos);
    expect(problemas).toHaveLength(4);
  });
});

describe('fechas de los avisos', () => {
  it('escribe Hoy, Ayer o día y mes', () => {
    expect(etiquetaDia(local(12, 14, 8), ahora)).toBe('Hoy');
    expect(etiquetaDia(local(12, 13, 23, 59), ahora)).toBe('Ayer');
    expect(etiquetaDia(local(12, 1), ahora)).toBe('01/12');
    expect(etiquetaDia(local(11, 25), ahora)).toBe('25/11');
  });

  it('Ayer funciona al cambiar de mes', () => {
    expect(etiquetaDia(local(11, 30), local(12, 1, 9))).toBe('Ayer');
  });

  it('la hora no lleva cero a la izquierda', () => {
    expect(horaCorta(local(12, 14, 8, 0))).toBe('8:00');
    expect(horaCorta(local(12, 14, 18, 5))).toBe('18:05');
  });

  it('sin frase muestra la hora; con frase muestra la frase', () => {
    expect(subtituloAviso(aviso({ fecha: local(12, 14, 8, 0).toISOString() }), ahora)).toBe('Hoy · 8:00');
    expect(subtituloAviso(aviso({ fecha: local(12, 13, 18, 30).toISOString(), detalle: 'revisamos tu casa: todo bien' }), ahora)).toBe(
      'Ayer · revisamos tu casa: todo bien',
    );
    expect(subtituloAviso(aviso({ fecha: local(12, 1, 10, 20).toISOString(), detalle: 'se guardó como prueba' }), ahora)).toBe(
      '01/12 · se guardó como prueba',
    );
  });

  it('con una fecha inválida no rompe', () => {
    expect(subtituloAviso(aviso({ fecha: 'nada', detalle: 'frase' }), ahora)).toBe('frase');
    expect(subtituloAviso(aviso({ fecha: 'nada' }), ahora)).toBe('');
  });
});

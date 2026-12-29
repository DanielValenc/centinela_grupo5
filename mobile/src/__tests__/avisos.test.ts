import { avisosDePrueba, fechaRelativa } from '../data/avisosDePrueba';
import { Aviso } from '../types/aviso';
import { etiquetaDia, horaCorta, subtituloAviso } from '../utils/fechaAviso';
import { problemasDeAvisos } from '../utils/validarAvisos';

// Fechas en hora local para que las pruebas no dependan de la zona horaria de quien las corre.
const local = (mes: number, dia: number, hora = 0, minuto = 0) => new Date(2026, mes - 1, dia, hora, minuto);
const ahora = local(12, 14, 10, 0);

function aviso(parcial: Partial<Aviso>): Aviso {
  return { id: 'x', titulo: 'Título', fecha: local(12, 14, 8, 0).toISOString(), tono: 'neutro', icono: 'inicio', ...parcial };
}

describe('datos de prueba', () => {
  const avisos = avisosDePrueba(ahora);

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

  it('usan los términos actuales: residente, técnico y casa activada', () => {
    const texto = JSON.stringify(avisos);
    expect(texto).not.toMatch(/vecino|inspector|vivienda/i);
  });
});

describe('fechas relativas a hoy', () => {
  it('el primer aviso sale como Hoy y el segundo como Ayer, sea cual sea el día', () => {
    const dias = [local(12, 14, 10), local(3, 1, 9), local(1, 1, 0, 30), local(2, 28, 23, 59), local(7, 15, 15)];
    for (const dia of dias) {
      const lista = avisosDePrueba(dia);
      expect(subtituloAviso(lista[0], dia)).toBe('Hoy · 8:00');
      expect(subtituloAviso(lista[1], dia)).toBe('Ayer · revisamos tu casa: todo bien');
    }
  });

  it('los demás avisos salen con día y mes', () => {
    const lista = avisosDePrueba(ahora);
    expect(subtituloAviso(lista[2], ahora)).toBe('10/12 · lo seguimos de cerca');
    expect(subtituloAviso(lista[3], ahora)).toBe('01/12 · se guardó como prueba');
    expect(subtituloAviso(lista[4], ahora)).toBe('25/11 · ya la estamos vigilando');
  });

  it('fechaRelativa cruza el cambio de mes y de año', () => {
    const fecha = new Date(fechaRelativa(new Date(2027, 0, 2, 10, 0), 3, '9:05'));
    expect([fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate(), fecha.getHours(), fecha.getMinutes()]).toEqual([2026, 12, 30, 9, 5]);
  });
});

describe('problemasDeAvisos', () => {
  it('detecta id repetido, fecha inválida, tono e ícono desconocidos', () => {
    const malos = [
      aviso({ id: 'a' }),
      aviso({ id: 'a', fecha: 'ayer' }),
      aviso({ id: 'b', tono: 'rojo' as never, icono: 'gato' as never }),
    ];
    expect(problemasDeAvisos(malos)).toHaveLength(4);
  });
});

describe('formato de fechas', () => {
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
    expect(subtituloAviso(aviso({ fecha: local(12, 1, 10, 20).toISOString(), detalle: 'se guardó como prueba' }), ahora)).toBe(
      '01/12 · se guardó como prueba',
    );
  });

  it('con una fecha inválida no rompe', () => {
    expect(subtituloAviso(aviso({ fecha: 'nada', detalle: 'frase' }), ahora)).toBe('frase');
    expect(subtituloAviso(aviso({ fecha: 'nada' }), ahora)).toBe('');
  });
});

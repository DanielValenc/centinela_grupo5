import puntoDePrueba from '../data/puntoF01.json';
import { PuntoMonitoreado } from '../types/punto';
import { calcularCurva, formatearMedida, problemasDePunto, textoHace, textoSismos } from '../utils/lecturas';

const punto = puntoDePrueba as PuntoMonitoreado;

describe('datos de prueba del punto F-01', () => {
  it('no tienen problemas de formato', () => {
    expect(problemasDePunto(punto)).toEqual([]);
  });

  it('la última lectura es la que muestra la pantalla del Figma: 0,9 mm con base 0,3 mm', () => {
    const { lecturas, base, unidad } = punto.sensor;
    expect(formatearMedida(lecturas[lecturas.length - 1], unidad)).toBe('0,9 mm');
    expect(formatearMedida(base, unidad)).toBe('0,3 mm');
  });

  it('el historial va del cambio más nuevo al más antiguo y usa estados conocidos', () => {
    expect(punto.historial.map((c) => c.estado)).toEqual(['observacion', 'estable']);
  });

  it('usan los términos actuales del proyecto', () => {
    expect(JSON.stringify(punto)).not.toMatch(/vecino|inspector/i);
  });
});

describe('problemasDePunto', () => {
  it('detecta lecturas insuficientes, valores inválidos y falta de historial', () => {
    const malo: PuntoMonitoreado = {
      ...punto,
      minutosDesdeLectura: -1,
      sensor: { ...punto.sensor, lecturas: [Number.NaN] },
      historial: [],
    };
    expect(problemasDePunto(malo)).toHaveLength(4);
  });
});

describe('formato de textos', () => {
  it('usa coma decimal y no agrega decimales a los enteros', () => {
    expect(formatearMedida(0.9, 'mm')).toBe('0,9 mm');
    expect(formatearMedida(12, 'mm')).toBe('12 mm');
  });

  it('escribe cuánto pasó desde la lectura', () => {
    expect(textoHace(0)).toBe('Hace un momento');
    expect(textoHace(2)).toBe('Hace 2 min');
    expect(textoHace(59)).toBe('Hace 59 min');
    expect(textoHace(120)).toBe('Hace 2 h');
  });

  it('escribe Ninguno cuando no hubo sismos', () => {
    expect(textoSismos(0)).toBe('Ninguno');
    expect(textoSismos(3)).toBe('3');
  });
});

describe('calcularCurva', () => {
  const { lecturas, base } = punto.sensor;
  const curva = calcularCurva(lecturas, base, 302, 70);

  it('empieza en el borde izquierdo y termina en el derecho', () => {
    expect(curva.trazo.startsWith('M 0 ')).toBe(true);
    expect(curva.trazo.trim().endsWith(`302 ${curva.trazo.trim().split(' ').pop()}`)).toBe(true);
  });

  it('dibuja un tramo por cada par de lecturas', () => {
    expect(curva.trazo.match(/C /g)).toHaveLength(lecturas.length - 1);
  });

  it('una lectura mayor queda más arriba (menor y) que la base', () => {
    const ultimaY = Number(curva.trazo.trim().split(' ').pop());
    expect(ultimaY).toBeLessThan(curva.yBase);
  });

  it('la línea base queda dentro del dibujo', () => {
    expect(curva.yBase).toBeGreaterThan(0);
    expect(curva.yBase).toBeLessThan(70);
  });

  it('con lecturas todas iguales no produce NaN', () => {
    expect(calcularCurva([1, 1, 1], 1, 100, 50).trazo).not.toMatch(/NaN/);
  });

  it('sin lecturas devuelve un trazo vacío', () => {
    expect(calcularCurva([], 1, 100, 50).trazo).toBe('');
  });
});

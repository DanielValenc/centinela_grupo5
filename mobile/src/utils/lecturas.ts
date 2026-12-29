import { PuntoMonitoreado } from '../types/punto';

/** Número con coma decimal y unidad: 0.9 → "0,9 mm". Enteros sin decimales: 12 → "12 mm". */
export function formatearMedida(valor: number, unidad: string): string {
  return `${String(valor).replace('.', ',')} ${unidad}`;
}

/** "Hace 2 min", "Hace 1 h" o "Hace 3 h", según los minutos que pasaron. */
export function textoHace(minutos: number): string {
  if (minutos < 1) return 'Hace un momento';
  if (minutos < 60) return `Hace ${Math.round(minutos)} min`;
  return `Hace ${Math.round(minutos / 60)} h`;
}

export function textoSismos(cantidad: number): string {
  return cantidad === 0 ? 'Ninguno' : String(cantidad);
}

export interface Curva {
  /** Trazo suave de las lecturas, en coordenadas del dibujo. */
  trazo: string;
  /** Altura de la línea base, en coordenadas del dibujo. */
  yBase: number;
}

const redondear = (n: number): number => Math.round(n * 100) / 100;

/**
 * Convierte las lecturas en el trazo de una curva suave (Catmull-Rom a Bézier) dentro de ancho × alto.
 * La línea base entra en la misma escala, así se ve cuándo la lectura la pasa.
 */
export function calcularCurva(lecturas: readonly number[], base: number, ancho: number, alto: number, margen = 6): Curva {
  if (lecturas.length === 0) return { trazo: '', yBase: alto / 2 };
  const minimo = Math.min(...lecturas, base);
  const maximo = Math.max(...lecturas, base);
  const rango = maximo - minimo || 1;
  const aY = (valor: number) => margen + (1 - (valor - minimo) / rango) * (alto - 2 * margen);
  const aX = (i: number) => (lecturas.length === 1 ? ancho / 2 : (i / (lecturas.length - 1)) * ancho);
  const puntos = lecturas.map((valor, i) => ({ x: aX(i), y: aY(valor) }));

  let trazo = `M ${redondear(puntos[0].x)} ${redondear(puntos[0].y)}`;
  for (let i = 0; i < puntos.length - 1; i++) {
    const anterior = puntos[Math.max(i - 1, 0)];
    const actual = puntos[i];
    const siguiente = puntos[i + 1];
    const despues = puntos[Math.min(i + 2, puntos.length - 1)];
    const c1x = actual.x + (siguiente.x - anterior.x) / 6;
    const c1y = actual.y + (siguiente.y - anterior.y) / 6;
    const c2x = siguiente.x - (despues.x - actual.x) / 6;
    const c2y = siguiente.y - (despues.y - actual.y) / 6;
    trazo += ` C ${redondear(c1x)} ${redondear(c1y)} ${redondear(c2x)} ${redondear(c2y)} ${redondear(siguiente.x)} ${redondear(siguiente.y)}`;
  }
  return { trazo, yBase: redondear(aY(base)) };
}

/** Problemas de formato de un punto de prueba. Lista vacía = datos correctos. */
export function problemasDePunto(punto: PuntoMonitoreado): string[] {
  const problemas: string[] = [];
  if (punto.sensor.lecturas.length < 2) problemas.push('el gráfico necesita al menos 2 lecturas');
  if (punto.sensor.lecturas.some((l) => !Number.isFinite(l))) problemas.push('hay lecturas que no son números');
  if (!Number.isFinite(punto.sensor.base)) problemas.push('la línea base no es un número');
  if (punto.minutosDesdeLectura < 0) problemas.push('los minutos desde la lectura no pueden ser negativos');
  if (punto.historial.length === 0) problemas.push('falta el historial del semáforo');
  return problemas;
}

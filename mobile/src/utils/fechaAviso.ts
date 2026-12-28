import { Aviso } from '../types/aviso';

const dosDigitos = (n: number): string => String(n).padStart(2, '0');

function mismoDia(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Hoy", "Ayer" o "dd/MM", según el día local. */
export function etiquetaDia(fecha: Date, ahora: Date): string {
  if (mismoDia(fecha, ahora)) return 'Hoy';
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  if (mismoDia(fecha, ayer)) return 'Ayer';
  return `${dosDigitos(fecha.getDate())}/${dosDigitos(fecha.getMonth() + 1)}`;
}

/** Hora sin cero a la izquierda: "8:00", "18:30". */
export function horaCorta(fecha: Date): string {
  return `${fecha.getHours()}:${dosDigitos(fecha.getMinutes())}`;
}

/** Segunda línea de la fila: el día, y la frase del aviso o, si no la tiene, la hora. */
export function subtituloAviso(aviso: Aviso, ahora: Date): string {
  const fecha = new Date(aviso.fecha);
  if (Number.isNaN(fecha.getTime())) return aviso.detalle ?? '';
  return `${etiquetaDia(fecha, ahora)} · ${aviso.detalle ?? horaCorta(fecha)}`;
}

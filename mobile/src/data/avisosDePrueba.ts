import { Aviso } from '../types/aviso';
import datos from './avisos.json';

/** Un aviso como está en avisos.json: la fecha se da como "días atrás" y hora. */
type AvisoEnJson = Omit<Aviso, 'fecha'> & { diasAtras: number; hora: string };

/** Fecha ISO de "hace `diasAtras` días a las `hora`" (hora local, "H:mm" o "HH:mm"). */
export function fechaRelativa(ahora: Date, diasAtras: number, hora: string): string {
  const [horas, minutos] = hora.split(':').map(Number);
  return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - diasAtras, horas, minutos).toISOString();
}

/**
 * Avisos de ejemplo con fechas relativas a hoy, para que siempre salgan "Hoy" y "Ayer".
 * Cuando lleguen los avisos reales del servicio de Alertas (con `fecha` en ISO), se deja de usar esta función.
 */
export function avisosDePrueba(ahora: Date = new Date()): Aviso[] {
  return (datos as AvisoEnJson[]).map(({ diasAtras, hora, ...aviso }) => ({
    ...aviso,
    fecha: fechaRelativa(ahora, diasAtras, hora),
  }));
}

/** Color con el que se muestra el aviso (ícono sobre un cuadro suave). */
export type TonoAviso = 'estable' | 'observacion' | 'critico' | 'info' | 'neutro';

export type IconoAviso = 'inicio' | 'lluvia' | 'camara' | 'evidencia' | 'alerta';

/** Pantalla a la que lleva el aviso al tocarlo (en el prototipo de Figma). */
export type DestinoAviso = 'mi-casa' | 'pruebas' | 'casa-activada';

export interface Aviso {
  id: string;
  /** Mensaje principal, en lenguaje cotidiano. */
  titulo: string;
  /** Frase corta que acompaña a la fecha. Sin ella se muestra la hora. */
  detalle?: string;
  /** Fecha y hora en ISO 8601 (así las entrega el servicio de Alertas). */
  fecha: string;
  tono: TonoAviso;
  icono: IconoAviso;
  destino?: DestinoAviso;
}

export const TONOS: readonly TonoAviso[] = ['estable', 'observacion', 'critico', 'info', 'neutro'];
export const ICONOS_AVISO: readonly IconoAviso[] = ['inicio', 'lluvia', 'camara', 'evidencia', 'alerta'];
export const DESTINOS_AVISO: readonly DestinoAviso[] = ['mi-casa', 'pruebas', 'casa-activada'];

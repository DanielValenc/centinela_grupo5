import { TonoAviso } from '../types/aviso';

/** Colores de la pantalla 23v del Figma. */
export const colores = {
  fondo: '#F5F7FA',
  superficie: '#FFFFFF',
  textoPrincipal: '#1F2933',
  textoSecundario: '#52606D',
  divisor: '#E2E7EC',
  sombra: '#1F2933',
} as const;

/** Cuadro suave y color del ícono de cada tono de aviso. */
export const tonos: Record<TonoAviso, { fondo: string; icono: string }> = {
  estable: { fondo: '#E8F5E9', icono: '#2E7D32' },
  observacion: { fondo: '#FFF3DF', icono: '#FAAD00' },
  critico: { fondo: '#FDECEC', icono: '#C62828' },
  info: { fondo: '#E4ECF4', icono: '#2F5F8F' },
  neutro: { fondo: '#EEF2F6', icono: '#52606D' },
};

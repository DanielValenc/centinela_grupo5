import { TonoAviso } from '../types/aviso';
import { EstadoPunto } from '../types/punto';
import { NivelRiesgo } from '../types/vivienda';

/** Colores de la pantalla 23v del Figma. */
export const colores = {
  fondo: '#F5F7FA',
  superficie: '#FFFFFF',
  textoPrincipal: '#1F2933',
  textoSecundario: '#52606D',
  divisor: '#E2E7EC',
  sombra: '#1F2933',
  borde: '#DFE4EA',
  acento: '#2F5F8F',
  navInactivo: '#66707A',
  pista: '#E6EAEE',
  mapaFondo: '#EEF1F4',
  textoMapa: '#2F6B4A',
  base: '#9A5B00',
} as const;

/** Barra de riesgo del Figma: color, fondo de la etiqueta y cuánto avanza. */
export const riesgos: Record<NivelRiesgo, { etiqueta: string; color: string; fondo: string; avance: number }> = {
  bajo: { etiqueta: 'Riesgo bajo', color: '#2E7D32', fondo: '#E8F5E9', avance: 0.14 },
  medio: { etiqueta: 'Riesgo medio', color: '#FAAD00', fondo: '#FFF3DF', avance: 0.55 },
  alto: { etiqueta: 'Riesgo alto', color: '#C62828', fondo: '#FDECEC', avance: 0.94 },
};

/** Cuadro suave y color del ícono de cada tono de aviso. */
export const tonos: Record<TonoAviso, { fondo: string; icono: string }> = {
  estable: { fondo: '#E8F5E9', icono: '#2E7D32' },
  observacion: { fondo: '#FFF3DF', icono: '#FAAD00' },
  critico: { fondo: '#FDECEC', icono: '#C62828' },
  info: { fondo: '#E4ECF4', icono: '#2F5F8F' },
  neutro: { fondo: '#EEF2F6', icono: '#52606D' },
};

/** Etiqueta de estado del punto (pantalla 22 del Figma): fondo, texto y nombre. */
export const estadosPunto: Record<EstadoPunto, { etiqueta: string; color: string; fondo: string }> = {
  estable: { etiqueta: 'Estable', color: '#2E7D32', fondo: '#E3F1E4' },
  observacion: { etiqueta: 'En observación', color: '#9A5B00', fondo: '#FBF0DC' },
  critico: { etiqueta: 'Crítico', color: '#C62828', fondo: '#FDECEC' },
};

export type NivelRiesgo = 'bajo' | 'medio' | 'alto';

export interface Vivienda {
  id: string;
  nombre: string;
  metrosALaQuebrada: number;
  riesgo: NivelRiesgo;
}

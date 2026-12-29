export type NivelRiesgo = 'bajo' | 'medio' | 'alto';

export interface Vivienda {
  id: string;
  nombre: string;
  metrosALaQuebrada: number;
  riesgo: NivelRiesgo;
}

/** La vivienda como llega: el nivel viene en inglés, igual que en Alertas. */
export type ViviendaRecibida = Omit<Vivienda, 'riesgo'> & { riskLevel: string };

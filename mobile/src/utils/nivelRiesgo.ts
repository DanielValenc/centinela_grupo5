import { NivelRiesgo } from '../types/vivienda';

/**
 * Traduce el nivel que envía Alertas (`riskLevel`) al que usa la app.
 * Un valor desconocido es un error: mostrar "bajo" sería decir que la casa está bien sin saberlo.
 */
export function traducirNivelRiesgo(riskLevel: string): NivelRiesgo {
  switch (riskLevel) {
    case 'low':
      return 'bajo';
    case 'medium':
      return 'medio';
    case 'high':
      return 'alto';
    default:
      throw new Error(`Nivel de riesgo desconocido: "${riskLevel}"`);
  }
}

export class OverflowHeight {
  private readonly meters: number;

  constructor(meters: number) {
    if (!Number.isFinite(meters) || meters <= 0) {
      throw new Error("OverflowHeight must be greater than zero");
    }
    this.meters = meters;
  }

  get value(): number {
    return this.meters;
  }

  /**
   * Convierte una lectura en metros a porcentaje de la altura de desborde, con 2 decimales.
   */
  toPercentage(measuredMeters: number): number {
    const percentage = (measuredMeters / this.meters) * 100;
    return Math.round(percentage * 100) / 100;
  }
}

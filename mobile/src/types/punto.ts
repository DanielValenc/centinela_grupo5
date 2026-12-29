export type EstadoPunto = 'estable' | 'observacion' | 'critico';

/** Un cambio del semáforo del punto. `cuando` ya viene escrito como se muestra. */
export interface CambioDeEstado {
  estado: EstadoPunto;
  cuando: string;
}

export interface SensorPunto {
  nombre: string;
  unidad: string;
  /** Valor de la línea base (lo normal para este punto). */
  base: number;
  /** Lecturas de la más antigua a la más reciente; la última es el valor actual. */
  lecturas: number[];
}

export interface PuntoMonitoreado {
  id: string;
  nombre: string;
  estado: EstadoPunto;
  minutosDesdeLectura: number;
  sensor: SensorPunto;
  contexto: { lluviaMm: number; sismos: number };
  /** Del cambio más nuevo al más antiguo. */
  historial: CambioDeEstado[];
}

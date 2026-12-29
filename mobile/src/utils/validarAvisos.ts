import { Aviso, DESTINOS_AVISO, ICONOS_AVISO, TONOS } from '../types/aviso';

/** Devuelve los problemas de una lista de avisos (vacía si todo está bien). */
export function problemasDeAvisos(avisos: readonly Aviso[]): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();
  avisos.forEach((aviso, i) => {
    const donde = `avisos[${i}] (${aviso.id})`;
    if (ids.has(aviso.id)) problemas.push(`${donde}: id repetido`);
    ids.add(aviso.id);
    if (!aviso.titulo.trim()) problemas.push(`${donde}: falta el título`);
    if (Number.isNaN(new Date(aviso.fecha).getTime())) problemas.push(`${donde}: fecha inválida`);
    if (!TONOS.includes(aviso.tono)) problemas.push(`${donde}: tono desconocido "${aviso.tono}"`);
    if (!ICONOS_AVISO.includes(aviso.icono)) problemas.push(`${donde}: ícono desconocido "${aviso.icono}"`);
    if (aviso.destino !== undefined && !DESTINOS_AVISO.includes(aviso.destino)) {
      problemas.push(`${donde}: destino desconocido "${aviso.destino}"`);
    }
  });
  return problemas;
}

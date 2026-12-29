import { StyleSheet, Text, View } from 'react-native';
import { colores, radios, textos } from '../../theme';
import { sombraTarjeta } from '../../theme/sombra';
import { PuntoMonitoreado } from '../../types/punto';
import { formatearMedida, textoSismos } from '../../utils/lecturas';
import { Icono, NombreIcono } from '../atoms/Icono';

function Fila({ icono, titulo, valor }: { icono: NombreIcono; titulo: string; valor: string }) {
  return (
    <View style={styles.fila}>
      <Icono nombre={icono} color={colores.acento} size={20} />
      <Text style={styles.titulo}>{titulo}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

/** Contexto del punto: lluvia y sismos cercanos (datos del servicio de Datos externos). */
export function TarjetaContexto({ contexto }: { contexto: PuntoMonitoreado['contexto'] }) {
  return (
    <View style={styles.tarjeta}>
      <Fila icono="lluvia" titulo="Lluvia" valor={formatearMedida(contexto.lluviaMm, 'mm')} />
      <Fila icono="sismo" titulo="Sismos" valor={textoSismos(contexto.sismos)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    height: 96,
    padding: 20,
    gap: 16,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    ...sombraTarjeta,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titulo: { ...textos.filaContexto, color: colores.textoPrincipal, flex: 1 },
  valor: { ...textos.valorContexto, color: colores.textoPrincipal, textAlign: 'right' },
});

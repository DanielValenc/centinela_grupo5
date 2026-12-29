import { StyleSheet, Text, View } from 'react-native';
import { colores, radios, textos } from '../../theme';
import { sombraTarjeta } from '../../theme/sombra';
import { CambioDeEstado } from '../../types/punto';
import { EstadoPunto } from '../molecules/EstadoPunto';

/** Historial del semáforo: cada cambio de estado con su fecha. */
export function TarjetaHistorial({ cambios }: { cambios: readonly CambioDeEstado[] }) {
  return (
    <View style={styles.tarjeta}>
      <Text accessibilityRole="header" style={styles.titulo}>
        HISTORIAL
      </Text>
      {cambios.map((cambio) => (
        <View key={cambio.cuando} style={styles.fila}>
          <EstadoPunto estado={cambio.estado} />
          <Text style={styles.cuando}>{cambio.cuando}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    height: 176,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    gap: 21,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    ...sombraTarjeta,
  },
  titulo: { ...textos.seccion, color: colores.textoSecundario, marginBottom: -3 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cuando: { ...textos.textoSuave, color: colores.textoSecundario, flexShrink: 1, textAlign: 'right' },
});

import { StyleSheet, View } from 'react-native';
import { MapaVivienda } from '../components/organisms/MapaVivienda';
import { DestinoNav, NavResidente } from '../components/organisms/NavResidente';
import { TarjetaVivienda } from '../components/organisms/TarjetaVivienda';
import { Vivienda } from '../types/vivienda';

interface Props {
  /** El residente solo ve su casa. */
  vivienda: Vivienda;
  onSeleccionarVivienda?: (vivienda: Vivienda) => void;
  onIrA?: (destino: DestinoNav) => void;
}

/** Pantalla R8: mapa del residente. Tres bloques: mapa, tarjeta y navegación. */
export function MapaScreen({ vivienda, onSeleccionarVivienda, onIrA }: Props) {
  return (
    <View style={styles.pantalla}>
      <View style={styles.contenido}>
        <MapaVivienda nivel={vivienda.riesgo} />
        <TarjetaVivienda vivienda={vivienda} onPress={onSeleccionarVivienda} />
      </View>
      <NavResidente activo="mapa" onIr={onIrA} />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { flex: 1 },
});

import { StyleSheet, View } from 'react-native';
import { radios, tonos } from '../../theme';
import { TonoAviso } from '../../types/aviso';
import { Icono, NombreIcono } from './Icono';

interface Props {
  icono: NombreIcono;
  tono: TonoAviso;
}

/** Cuadro de 40 px con el ícono del aviso. El color nunca va solo: el título dice lo mismo. */
export function TileIcono({ icono, tono }: Props) {
  const color = tonos[tono];
  return (
    <View
      style={[styles.tile, { backgroundColor: color.fondo }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icono nombre={icono} color={color.icono} size={20} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 40,
    height: 40,
    borderRadius: radios.iconoFila,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

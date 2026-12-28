import { StyleSheet, View } from 'react-native';
import { colores, riesgos } from '../../theme';
import { NivelRiesgo } from '../../types/vivienda';

/** Riesgo/Bajo, Medio y Alto del Figma. El texto de la etiqueta dice lo mismo que el color. */
export function BarraRiesgo({ nivel }: { nivel: NivelRiesgo }) {
  const { color, avance } = riesgos[nivel];
  return (
    <View style={styles.pista}>
      <View style={[styles.avance, { width: `${avance * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pista: { height: 12, borderRadius: 7, backgroundColor: colores.pista, overflow: 'hidden' },
  avance: { height: '100%', borderRadius: 7 },
});

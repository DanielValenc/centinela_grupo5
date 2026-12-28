import { StyleSheet, Text, View } from 'react-native';
import { colores, riesgos, textos } from '../../theme';
import { NivelRiesgo } from '../../types/vivienda';
import { Icono } from '../atoms/Icono';

export function EtiquetaRiesgo({ nivel }: { nivel: NivelRiesgo }) {
  const { etiqueta, color, fondo } = riesgos[nivel];
  return (
    <View style={[styles.etiqueta, { backgroundColor: fondo }]}>
      <Icono nombre={nivel === 'bajo' ? 'correcto' : 'alerta'} color={color} size={15} />
      <Text style={styles.texto}>{etiqueta}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6.5,
    paddingHorizontal: 11.5,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  texto: { ...textos.etiquetaRiesgo, color: colores.textoPrincipal },
});

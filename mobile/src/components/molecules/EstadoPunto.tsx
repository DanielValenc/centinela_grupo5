import { StyleSheet, Text, View } from 'react-native';
import { estadosPunto, textos } from '../../theme';
import { EstadoPunto as Estado } from '../../types/punto';
import { Icono } from '../atoms/Icono';

/** Etiqueta del semáforo del punto: Estable, En observación o Crítico. */
export function EstadoPunto({ estado }: { estado: Estado }) {
  const { etiqueta, color, fondo } = estadosPunto[estado];
  return (
    <View accessible accessibilityLabel={`Estado: ${etiqueta}`} style={[styles.etiqueta, { backgroundColor: fondo }]}>
      <Icono nombre={estado === 'estable' ? 'correcto' : estado === 'observacion' ? 'ver' : 'alerta'} color={color} size={14} />
      <Text style={[styles.texto, { color }]}>{etiqueta}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  texto: { ...textos.etiquetaEstado },
});

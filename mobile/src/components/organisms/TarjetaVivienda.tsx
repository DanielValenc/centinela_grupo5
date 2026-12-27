import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colores, radios, riesgos, textos } from '../../theme';
import { Vivienda } from '../../types/vivienda';
import { BarraRiesgo } from '../atoms/BarraRiesgo';
import { EtiquetaRiesgo } from '../molecules/EtiquetaRiesgo';

interface Props {
  vivienda: Vivienda;
  onPress?: (vivienda: Vivienda) => void;
}

export function TarjetaVivienda({ vivienda, onPress }: Props) {
  const distancia = `A ${vivienda.metrosALaQuebrada} m de la quebrada`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${vivienda.nombre}. ${riesgos[vivienda.riesgo].etiqueta}. ${distancia}`}
      onPress={() => onPress?.(vivienda)}
      style={({ pressed }) => [styles.tarjeta, pressed && styles.presionada]}
    >
      <View style={styles.encabezado}>
        <Text style={styles.nombre}>{vivienda.nombre}</Text>
        <EtiquetaRiesgo nivel={vivienda.riesgo} />
      </View>
      <Text style={styles.distancia}>{distancia}</Text>
      <View style={styles.barra}>
        <BarraRiesgo nivel={vivienda.riesgo} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 22,
    padding: 19,
    paddingTop: 16,
    backgroundColor: colores.superficie,
    borderColor: colores.borde,
    borderWidth: 1,
    borderRadius: radios.tarjeta,
  },
  presionada: { opacity: 0.6 },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nombre: { ...textos.tituloTarjeta, color: colores.textoPrincipal, flexShrink: 1 },
  distancia: { ...textos.textoTarjeta, color: colores.textoSecundario },
  barra: { marginTop: 14 },
});

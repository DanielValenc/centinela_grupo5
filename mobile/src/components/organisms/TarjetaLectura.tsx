import { StyleSheet, Text, View } from 'react-native';
import { colores, radios, textos } from '../../theme';
import { sombraTarjeta } from '../../theme/sombra';
import { SensorPunto } from '../../types/punto';
import { formatearMedida } from '../../utils/lecturas';
import { GraficoLectura } from '../atoms/GraficoLectura';

/** Lectura en vivo: valor actual del sensor, su base y la curva de su evolución. */
export function TarjetaLectura({ sensor }: { sensor: SensorPunto }) {
  const actual = sensor.lecturas[sensor.lecturas.length - 1];
  const valor = formatearMedida(actual, sensor.unidad);
  const base = formatearMedida(sensor.base, sensor.unidad);
  return (
    <View
      accessible
      accessibilityLabel={`${sensor.nombre}: ${valor}. Línea base ${base}.`}
      style={styles.tarjeta}
    >
      <Text style={styles.nombre}>{sensor.nombre}</Text>
      <Text style={styles.valor}>{valor}</Text>
      <Text style={styles.base}>Base {base}</Text>
      <View style={styles.grafico}>
        <GraficoLectura
          lecturas={sensor.lecturas}
          base={sensor.base}
          descripcion={`Evolución de la lectura de ${sensor.nombre.toLowerCase()}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    height: 196,
    padding: 20,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    ...sombraTarjeta,
  },
  nombre: { ...textos.textoSuave, color: colores.textoSecundario },
  valor: { ...textos.valorGrande, color: colores.textoPrincipal, marginTop: 5 },
  base: { ...textos.notaBase, color: colores.base, marginTop: 5 },
  grafico: { marginTop: 14 },
});

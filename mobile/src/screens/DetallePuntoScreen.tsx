import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EstadoPunto } from '../components/molecules/EstadoPunto';
import { BarraAtras } from '../components/organisms/BarraAtras';
import { TarjetaContexto } from '../components/organisms/TarjetaContexto';
import { TarjetaHistorial } from '../components/organisms/TarjetaHistorial';
import { TarjetaLectura } from '../components/organisms/TarjetaLectura';
import { colores, textos } from '../theme';
import { PuntoMonitoreado } from '../types/punto';
import { textoHace } from '../utils/lecturas';

interface Props {
  punto: PuntoMonitoreado;
  onBack?: () => void;
  onVerEvidencia?: (punto: PuntoMonitoreado) => void;
}

/** Pantalla 22: detalle del punto (vista técnica). Bloques: barra, estado, lectura, contexto e historial. */
export function DetallePuntoScreen({ punto, onBack, onVerEvidencia }: Props) {
  return (
    <View style={styles.pantalla}>
      <BarraAtras titulo={punto.nombre} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.estado}>
          <EstadoPunto estado={punto.estado} />
          <Text style={styles.hace}>{textoHace(punto.minutosDesdeLectura)}</Text>
        </View>
        <TarjetaLectura sensor={punto.sensor} />
        <TarjetaContexto contexto={punto.contexto} />
        <TarjetaHistorial cambios={punto.historial} />
      </ScrollView>
      <View style={styles.pie}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onVerEvidencia?.(punto)}
          style={({ pressed }) => [styles.boton, pressed && styles.presionado]}
        >
          <Text style={styles.textoBoton}>Ver evidencia</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { paddingHorizontal: 24, paddingTop: 9, paddingBottom: 16, gap: 16 },
  estado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hace: { ...textos.textoSuave, color: colores.textoSecundario },
  pie: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 40 },
  boton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colores.acento,
  },
  presionado: { opacity: 0.6 },
  textoBoton: { ...textos.boton, color: colores.acento },
});

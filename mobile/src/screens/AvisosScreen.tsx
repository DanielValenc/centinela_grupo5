import { ScrollView, StyleSheet, View } from 'react-native';
import { BarraAtras } from '../components/organisms/BarraAtras';
import { ListaAvisos } from '../components/organisms/ListaAvisos';
import { DestinoNav, NavVecino } from '../components/organisms/NavVecino';
import { colores } from '../theme';
import { Aviso } from '../types/aviso';

interface Props {
  avisos: readonly Aviso[];
  /** Momento que se toma como "hoy" para escribir Hoy y Ayer. Por defecto, el actual. */
  ahora?: Date;
  onBack?: () => void;
  onSeleccionarAviso?: (aviso: Aviso) => void;
  onIrA?: (destino: DestinoNav) => void;
}

/** 23v · Vecino · Avisos. Tres bloques: barra, lista y navegación. */
export function AvisosScreen({ avisos, ahora, onBack, onSeleccionarAviso, onIrA }: Props) {
  return (
    <View style={styles.pantalla}>
      <BarraAtras titulo="Avisos" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.contenido}>
        <ListaAvisos avisos={avisos} ahora={ahora ?? new Date()} onSeleccionar={onSeleccionarAviso} />
      </ScrollView>
      <NavVecino activo="avisos" onIr={onIrA} />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24 },
});

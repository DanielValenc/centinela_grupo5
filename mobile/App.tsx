import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { avisosDePrueba } from './src/data/avisosDePrueba';
import puntoDePrueba from './src/data/puntoF01.json';
import viviendaDePrueba from './src/data/vivienda.json';
import { DestinoNav } from './src/components/organisms/NavResidente';
import { AvisosScreen } from './src/screens/AvisosScreen';
import { DetallePuntoScreen } from './src/screens/DetallePuntoScreen';
import { MapaScreen } from './src/screens/MapaScreen';
import { colores } from './src/theme';
import { PuntoMonitoreado } from './src/types/punto';
import { Vivienda, ViviendaRecibida } from './src/types/vivienda';
import { traducirNivelRiesgo } from './src/utils/nivelRiesgo';

// Avisos de ejemplo con fechas relativas a hoy. Con el servicio de Alertas se reemplaza esta línea.
const AVISOS = avisosDePrueba();

// Vivienda de ejemplo. El nivel llega en inglés, como lo enviará Alertas.
const { riskLevel, ...datos }: ViviendaRecibida = viviendaDePrueba;
const VIVIENDA: Vivienda = { ...datos, riesgo: traducirNivelRiesgo(riskLevel) };

export default function App() {
  const [fuentesListas, errorDeFuentes] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // Cambio de pantalla provisional, hasta que el equipo agregue la navegación.
  const [pantalla, setPantalla] = useState<'avisos' | 'mapa' | 'detalle'>('mapa');
  if (!fuentesListas && !errorDeFuentes) return null;

  const irA = (destino: DestinoNav) => {
    if (destino === 'avisos' || destino === 'mapa') setPantalla(destino);
    else console.log('Ir a:', destino);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* En la web, el marco mide lo mismo que el del Figma (390 px) y va centrado. */}
      <View style={styles.fondo}>
        <View style={styles.marco}>
          {pantalla === 'mapa' ? (
            <MapaScreen
              vivienda={VIVIENDA}
              // Provisional: la vista técnica (pantalla 22) se abre desde aquí hasta que haya navegación por roles.
              onSeleccionarVivienda={() => setPantalla('detalle')}
              onIrA={irA}
            />
          ) : pantalla === 'detalle' ? (
            <DetallePuntoScreen
              punto={puntoDePrueba as PuntoMonitoreado}
              onBack={() => setPantalla('mapa')}
              onVerEvidencia={(punto) => console.log('Ver evidencia de', punto.id)}
            />
          ) : (
            <AvisosScreen
              avisos={AVISOS}
              onBack={() => console.log('Atrás')}
              onSeleccionarAviso={(aviso) => console.log('Aviso:', aviso.id, '→', aviso.destino)}
              onIrA={irA}
            />
          )}
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, alignItems: 'center' },
  marco: { flex: 1, width: '100%', maxWidth: 390 },
});

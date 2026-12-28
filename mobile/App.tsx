import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import avisosDePrueba from './src/data/avisos.json';
import viviendaDePrueba from './src/data/vivienda.json';
import { DestinoNav } from './src/components/organisms/NavVecino';
import { AvisosScreen } from './src/screens/AvisosScreen';
import { MapaScreen } from './src/screens/MapaScreen';
import { colores } from './src/theme';
import { Aviso } from './src/types/aviso';
import { Vivienda } from './src/types/vivienda';

// Día del prototipo de Figma: con él la pantalla escribe "Hoy" y "Ayer" igual que el diseño.
// Con los avisos reales del servicio de Alertas se quita y se usa la fecha actual.
const AHORA_DEL_PROTOTIPO = new Date('2026-12-14T10:00:00-05:00');

export default function App() {
  const [fuentesListas, errorDeFuentes] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // Cambio de pantalla provisional, hasta que el equipo agregue la navegación.
  const [pantalla, setPantalla] = useState<'avisos' | 'mapa'>('mapa');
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
              vivienda={viviendaDePrueba as Vivienda}
              onSeleccionarVivienda={(vivienda) => console.log('Vivienda:', vivienda.id)}
              onIrA={irA}
            />
          ) : (
            <AvisosScreen
              avisos={avisosDePrueba as Aviso[]}
              ahora={AHORA_DEL_PROTOTIPO}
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

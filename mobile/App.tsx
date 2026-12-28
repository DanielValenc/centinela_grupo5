import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import avisosDePrueba from './src/data/avisos.json';
import { AvisosScreen } from './src/screens/AvisosScreen';
import { colores } from './src/theme';
import { Aviso } from './src/types/aviso';

// Día del prototipo de Figma: con él la pantalla escribe "Hoy" y "Ayer" igual que el diseño.
// Con los avisos reales del servicio de Alertas se quita y se usa la fecha actual.
const AHORA_DEL_PROTOTIPO = new Date('2026-12-14T10:00:00-05:00');

export default function App() {
  const [fuentesListas, errorDeFuentes] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  if (!fuentesListas && !errorDeFuentes) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* En la web, el marco mide lo mismo que el del Figma (390 px) y va centrado. */}
      <View style={styles.fondo}>
        <View style={styles.marco}>
          <AvisosScreen
            avisos={avisosDePrueba as Aviso[]}
            ahora={AHORA_DEL_PROTOTIPO}
            onBack={() => console.log('Atrás')}
            onSeleccionarAviso={(aviso) => console.log('Aviso:', aviso.id, '→', aviso.destino)}
            onIrA={(destino) => console.log('Ir a:', destino)}
          />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, alignItems: 'center' },
  marco: { flex: 1, width: '100%', maxWidth: 390 },
});

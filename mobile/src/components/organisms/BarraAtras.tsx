import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, radios, textos } from '../../theme';
import { Icono } from '../atoms/Icono';

interface Props {
  titulo: string;
  onBack?: () => void;
}

/** Org/Barra atrás del Figma: botón redondo y título de la pantalla. */
export function BarraAtras({ titulo, onBack }: Props) {
  // 44 px es la barra de estado del marco de Figma; en dispositivos con notch se usa el margen real.
  const arriba = Math.max(useSafeAreaInsets().top, 44);
  return (
    <View style={{ paddingTop: arriba }}>
      <View style={styles.barra}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={4}
          onPress={onBack}
          style={styles.botonAtras}
        >
          <Icono nombre="atras" color={colores.textoPrincipal} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.titulo}>
          {titulo}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 24,
  },
  botonAtras: {
    width: 40,
    height: 40,
    borderRadius: radios.botonAtras,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { ...textos.tituloBarra, color: colores.textoPrincipal },
});

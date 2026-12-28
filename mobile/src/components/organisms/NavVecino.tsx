import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, radios, textos } from '../../theme';
import { Icono, NombreIcono } from '../atoms/Icono';

export type DestinoNav = 'inicio' | 'mapa' | 'pruebas' | 'perfil';

const ITEMS: { destino: DestinoNav; etiqueta: string; icono: NombreIcono }[] = [
  { destino: 'inicio', etiqueta: 'Inicio', icono: 'inicio' },
  { destino: 'mapa', etiqueta: 'Mapa', icono: 'mapa' },
  { destino: 'pruebas', etiqueta: 'Pruebas', icono: 'evidencia' },
  { destino: 'perfil', etiqueta: 'Perfil', icono: 'perfil' },
];

interface Props {
  onIr?: (destino: DestinoNav) => void;
}

/** Org/Nav vecino del Figma: cuatro destinos con ícono y texto. */
export function NavVecino({ onIr }: Props) {
  // El Figma deja 22 px bajo los íconos; en dispositivos con barra inferior se usa el margen real.
  const abajo = Math.max(useSafeAreaInsets().bottom, 22);
  return (
    <View style={[styles.nav, { height: 58 + abajo, paddingBottom: abajo }]}>
      {ITEMS.map((item) => (
        <Pressable
          key={item.destino}
          accessibilityRole="button"
          accessibilityLabel={item.etiqueta}
          onPress={() => onIr?.(item.destino)}
          style={styles.item}
        >
          <Icono nombre={item.icono} color={colores.textoSecundario} />
          <Text style={styles.etiqueta}>{item.etiqueta}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingHorizontal: 20,
    backgroundColor: colores.superficie,
    borderTopWidth: 1,
    borderTopColor: colores.divisor,
  },
  item: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radios.itemNav,
  },
  etiqueta: { ...textos.etiquetaNav, color: colores.textoSecundario },
});

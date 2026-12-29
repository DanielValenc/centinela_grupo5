import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, radios, textos } from '../../theme';
import { Icono, NombreIcono } from '../atoms/Icono';

export type DestinoNav = 'casa' | 'mapa' | 'avisos' | 'perfil';

const ITEMS: { destino: DestinoNav; etiqueta: string; icono: NombreIcono }[] = [
  { destino: 'casa', etiqueta: 'Casa', icono: 'inicio' },
  { destino: 'mapa', etiqueta: 'Mapa', icono: 'mapa' },
  { destino: 'avisos', etiqueta: 'Avisos', icono: 'avisos' },
  { destino: 'perfil', etiqueta: 'Perfil', icono: 'perfil' },
];

interface Props {
  /** Pantalla en la que se está. */
  activo?: DestinoNav;
  onIr?: (destino: DestinoNav) => void;
}

/** Navegación inferior del residente: cuatro destinos con ícono y texto. */
export function NavResidente({ activo, onIr }: Props) {
  // El Figma deja 22 px bajo los íconos; en dispositivos con barra inferior se usa el margen real.
  const abajo = Math.max(useSafeAreaInsets().bottom, 22);
  return (
    <View style={[styles.nav, { height: 62 + abajo, paddingBottom: abajo }]}>
      {ITEMS.map((item) => {
        const esActivo = item.destino === activo;
        const color = esActivo ? colores.acento : colores.navInactivo;
        return (
          <Pressable
            key={item.destino}
            accessibilityRole="button"
            accessibilityLabel={item.etiqueta}
            accessibilityState={{ selected: esActivo }}
            onPress={() => onIr?.(item.destino)}
            style={styles.item}
          >
            <Icono nombre={item.icono} color={color} />
            <Text style={[esActivo ? textos.etiquetaNavActiva : textos.etiquetaNav, { color }]}>
              {item.etiqueta}
            </Text>
          </Pressable>
        );
      })}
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
    borderTopColor: colores.borde,
  },
  item: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radios.itemNav,
  },
});

import { Platform, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colores, radios, textos } from '../../theme';
import { Aviso } from '../../types/aviso';
import { FilaAviso } from '../molecules/FilaAviso';

interface Props {
  avisos: readonly Aviso[];
  ahora: Date;
  onSeleccionar?: (aviso: Aviso) => void;
}

/** Tarjeta blanca con la lista de avisos, del más nuevo al más antiguo. */
export function ListaAvisos({ avisos, ahora, onSeleccionar }: Props) {
  if (avisos.length === 0) {
    return (
      <View style={styles.tarjeta}>
        <Text style={styles.vacio}>Todavía no hay avisos. Te avisaremos si algo cambia.</Text>
      </View>
    );
  }
  return (
    <View style={styles.tarjeta}>
      {avisos.map((aviso, i) => (
        <FilaAviso
          key={aviso.id}
          aviso={aviso}
          ahora={ahora}
          esUltima={i === avisos.length - 1}
          onPress={onSeleccionar}
        />
      ))}
    </View>
  );
}

// Sombra del Figma: 0 4 16 con #1F2933 al 6 %.
const sombra = Platform.select<ViewStyle>({
  web: { boxShadow: '0px 4px 16px rgba(31, 41, 51, 0.06)' } as unknown as ViewStyle,
  default: {
    shadowColor: colores.sombra,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
});

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    overflow: 'hidden',
    ...sombra,
  },
  vacio: { ...textos.textoFila, color: colores.textoSecundario, padding: 20 },
});

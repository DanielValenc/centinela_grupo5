import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colores, textos } from '../../theme';
import { Aviso } from '../../types/aviso';
import { subtituloAviso } from '../../utils/fechaAviso';
import { TileIcono } from '../atoms/TileIcono';

interface Props {
  aviso: Aviso;
  ahora: Date;
  /** La última fila no lleva línea divisoria. */
  esUltima?: boolean;
  onPress?: (aviso: Aviso) => void;
}

export function FilaAviso({ aviso, ahora, esUltima = false, onPress }: Props) {
  const subtitulo = subtituloAviso(aviso, ahora);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${aviso.titulo}. ${subtitulo}`}
      onPress={() => onPress?.(aviso)}
      style={({ pressed }) => [styles.fila, pressed && styles.presionada]}
    >
      <TileIcono icono={aviso.icono} tono={aviso.tono} />
      <View style={styles.textos}>
        <Text style={styles.titulo}>{aviso.titulo}</Text>
        <Text style={styles.subtitulo}>{subtitulo}</Text>
      </View>
      {!esUltima && <View style={styles.divisor} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  presionada: { opacity: 0.6 },
  textos: { flex: 1, gap: 4 },
  titulo: { ...textos.tituloFila, color: colores.textoPrincipal },
  subtitulo: { ...textos.textoFila, color: colores.textoSecundario },
  divisor: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 0,
    height: 1,
    backgroundColor: colores.divisor,
  },
});

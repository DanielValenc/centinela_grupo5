import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colores } from '../../theme';
import { calcularCurva } from '../../utils/lecturas';

interface Props {
  lecturas: readonly number[];
  base: number;
  /** Medidas del Figma: 302 × 70. */
  ancho?: number;
  alto?: number;
  descripcion: string;
}

/** Curva de la evolución de un sensor, con su línea base punteada. */
export function GraficoLectura({ lecturas, base, ancho = 302, alto = 70, descripcion }: Props) {
  const { trazo, yBase } = calcularCurva(lecturas, base, ancho, alto);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={descripcion} style={{ width: ancho, height: alto }}>
      <Svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`}>
        <Path d={`M 0 ${yBase} L ${ancho} ${yBase}`} stroke={colores.base} strokeWidth={1.5} strokeDasharray="4 3" />
        <Path d={trazo} stroke={colores.acento} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

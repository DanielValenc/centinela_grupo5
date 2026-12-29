import { Platform, ViewStyle } from 'react-native';
import { colores } from './colors';

/** Sombra de las tarjetas del Figma: 0 4 16 con #1F2933 al 6 %. */
export const sombraTarjeta = Platform.select<ViewStyle>({
  web: { boxShadow: '0px 4px 16px rgba(31, 41, 51, 0.06)' } as unknown as ViewStyle,
  default: {
    shadowColor: colores.sombra,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
});

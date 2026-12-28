/** Nombres de las fuentes que carga @expo-google-fonts/inter. */
export const fuentes = {
  regular: 'Inter_400Regular',
  media: 'Inter_500Medium',
  seminegrita: 'Inter_600SemiBold',
} as const;

/** Estilos de texto de la pantalla 23v del Figma. */
export const textos = {
  tituloBarra: { fontFamily: fuentes.seminegrita, fontSize: 18 },
  tituloFila: { fontFamily: fuentes.seminegrita, fontSize: 15, lineHeight: 18 },
  textoFila: { fontFamily: fuentes.regular, fontSize: 13, lineHeight: 16 },
  etiquetaNav: { fontFamily: fuentes.media, fontSize: 12 },
} as const;

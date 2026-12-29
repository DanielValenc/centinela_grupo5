/** Nombres de las fuentes que carga @expo-google-fonts/inter. */
export const fuentes = {
  regular: 'Inter_400Regular',
  media: 'Inter_500Medium',
  seminegrita: 'Inter_600SemiBold',
  negrita: 'Inter_700Bold',
} as const;

/** Estilos de texto de la pantalla 23v del Figma. */
export const textos = {
  tituloBarra: { fontFamily: fuentes.seminegrita, fontSize: 18 },
  tituloFila: { fontFamily: fuentes.seminegrita, fontSize: 15, lineHeight: 18 },
  textoFila: { fontFamily: fuentes.regular, fontSize: 13, lineHeight: 16 },
  etiquetaNav: { fontFamily: fuentes.media, fontSize: 13, lineHeight: 17 },
  etiquetaNavActiva: { fontFamily: fuentes.negrita, fontSize: 13, lineHeight: 17 },
  tituloTarjeta: { fontFamily: fuentes.negrita, fontSize: 19, lineHeight: 25 },
  textoTarjeta: { fontFamily: fuentes.regular, fontSize: 15, lineHeight: 20 },
  etiquetaRiesgo: { fontFamily: fuentes.seminegrita, fontSize: 12.3 },
  etiquetaEstado: { fontFamily: fuentes.seminegrita, fontSize: 13, lineHeight: 19 },
  textoSuave: { fontFamily: fuentes.regular, fontSize: 13 },
  valorGrande: { fontFamily: fuentes.negrita, fontSize: 32 },
  notaBase: { fontFamily: fuentes.media, fontSize: 13 },
  filaContexto: { fontFamily: fuentes.media, fontSize: 15 },
  valorContexto: { fontFamily: fuentes.seminegrita, fontSize: 15 },
  seccion: { fontFamily: fuentes.seminegrita, fontSize: 12 },
  boton: { fontFamily: fuentes.seminegrita, fontSize: 16, lineHeight: 23 },
  etiquetaMapa: { fontFamily: fuentes.seminegrita, fontSize: 13, lineHeight: 17 },
} as const;

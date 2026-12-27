import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { colores, riesgos, textos } from '../../theme';
import { MAPA_SVG } from '../../theme/mapaSvg';
import { NivelRiesgo } from '../../types/vivienda';

// Tamaño del mapa en el Figma y lugar de la etiqueta "Quebrada".
const ANCHO = 390;
const ALTO = 760;
const QUEBRADA = { x: 40, y: 500 };
// Color del marcador en el archivo exportado.
const COLOR_MARCADOR = '#2E7D32';

/** Mapa ilustrativo con la casa del vecino, pintada según su riesgo. */
export function MapaVivienda({ nivel }: { nivel: NivelRiesgo }) {
  const [area, setArea] = useState({ ancho: ANCHO, alto: ALTO });
  // El dibujo cubre todo el espacio; la etiqueta se mueve con la misma escala.
  const escala = Math.max(area.ancho / ANCHO, area.alto / ALTO);
  return (
    <View
      style={styles.mapa}
      accessibilityRole="image"
      accessibilityLabel="Mapa de tu casa junto a la quebrada"
      onLayout={({ nativeEvent: { layout } }) => setArea({ ancho: layout.width, alto: layout.height })}
    >
      <SvgXml
        xml={MAPA_SVG.replace(COLOR_MARCADOR, riesgos[nivel].color)}
        width={area.ancho}
        height={area.alto}
        preserveAspectRatio="xMidYMid slice"
      />
      <Text
        style={[
          styles.quebrada,
          {
            left: (area.ancho - ANCHO * escala) / 2 + QUEBRADA.x * escala,
            top: (area.alto - ALTO * escala) / 2 + QUEBRADA.y * escala,
          },
        ]}
      >
        Quebrada
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapa: { ...StyleSheet.absoluteFill, backgroundColor: colores.mapaFondo, overflow: 'hidden' },
  quebrada: { ...textos.etiquetaMapa, position: 'absolute', color: colores.textoMapa },
});

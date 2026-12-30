// El alud: una capa de lodo con agua que baja de la ladera y cubre el pie de las casas.
import * as THREE from 'three';

const ANCHO = 48; // todo el largo de la ladera // a lo largo de la ladera

export function crearAlud({ escena, tierra, alturaEn }) {
  const mapa = tierra.clone();
  mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(6, 8);
  mapa.needsUpdate = true;
  const geometria = new THREE.PlaneGeometry(1, 1, 70, 100);
  const lodo = new THREE.Mesh(
    geometria,
    new THREE.MeshStandardMaterial({ color: 0xe0ac78, map: mapa, roughness: 0.38, metalness: 0.08, emissive: 0x2e1a0a, side: THREE.DoubleSide }),
  );
  lodo.receiveShadow = true;
  lodo.frustumCulled = false;
  lodo.visible = false;
  escena.add(lodo);
  const puntos = geometria.attributes.position;
  const base = Float32Array.from(puntos.array);

  return function actualizar(dt, avance, tiempo) {
    lodo.visible = avance > 0.01;
    if (!lodo.visible) return;
    mapa.offset.x -= dt * 0.25; // el lodo sigue corriendo hacia abajo
    for (let i = 0; i < puntos.count; i++) {
      const u = base[i * 3] + 0.5; // 0 arriba de la ladera, 1 en el frente
      const v = base[i * 3 + 1];
      const z = v * ANCHO;
      // El frente es irregular y baja más por el centro.
      const lengua = 1 + Math.sin(z * 0.9) * 0.12 + Math.sin(z * 2.3) * 0.06;
      const frente = -4.5 + 18 * avance * Math.max(lengua, 0.3);
      const x = -7.9 + (frente + 7.9) * u;
      const borde = Math.min((1 - u) * 6, (0.5 - Math.abs(v)) * 30, 1);
      const ola = Math.sin(x * 2.4 - tiempo * 3 + z) * 0.08 + Math.sin(z * 1.7 + x) * 0.07;
      puntos.setXYZ(i, x, alturaEn(x) + 0.05 + Math.max(borde, 0) * avance * (0.55 + ola), z);
    }
    puntos.needsUpdate = true;
    geometria.computeVertexNormals();
  };
}

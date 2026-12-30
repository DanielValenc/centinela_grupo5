// Paisaje y efectos que rodean la casa: solo decoración, no dependen de las lecturas.
import * as THREE from 'three';
import { LOTES } from './barrio.js';

function degradado(colores) {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 256;
  const g = c.getContext('2d');
  const relleno = g.createLinearGradient(0, 0, 0, 256);
  colores.forEach(([p, color]) => relleno.addColorStop(p, color));
  g.fillStyle = relleno;
  g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mancha(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const relleno = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  relleno.addColorStop(0, `rgba(${color},0.95)`);
  relleno.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = relleno;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function crearAmbiente({ escena, agua, fondo, relleno3, ladera, suelo, desborde, sirena, arbol }) {
  // Cielo con degradado, que se oscurece junto con la tormenta.
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(90, 32, 16),
    new THREE.MeshBasicMaterial({
      map: degradado([[0, '#4f8fd0'], [0.38, '#a9cfee'], [0.52, '#e8f2f7'], [1, '#e8f2f7']]),
      side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false,
    }),
  );
  escena.add(cielo);

  // El terreno sigue hasta el horizonte, para que la casa no flote.
  const material = new THREE.MeshStandardMaterial({ map: suelo.material.map.clone(), roughness: 0.95 });
  material.map.repeat.set(24, 24);
  material.map.needsUpdate = true;
  const tramo = (x1, x2, z1, z2) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 2, z2 - z1), material);
    m.position.set((x1 + x2) / 2, -1.001, (z1 + z2) / 2);
    m.receiveShadow = true;
    escena.add(m);
  };
  tramo(-60, -8, -60, 60);
  tramo(9, 60, -60, 60);
  for (const [z1, z2] of [[6, 60], [-60, -6]]) {
    tramo(-8, 3, z1, z2);
    tramo(6, 9, z1, z2);
  }
  agua.scale.z = fondo.scale.z = relleno3.scale.z = 10; // la quebrada continúa
  ladera.scale.z = 4;
  ladera.position.z = -24;

  // Montañas y bosque lejanos.
  for (let i = 0; i < 34; i++) {
    const angulo = (i / 34) * Math.PI * 2;
    const radio = 46 + (i % 3) * 5;
    const alto = 7 + ((i * 7) % 11);
    const monte = new THREE.Mesh(
      new THREE.ConeGeometry(alto * 1.15, alto, 7),
      new THREE.MeshStandardMaterial({ color: [0x4d6b52, 0x5d7560, 0x6f8576][i % 3], flatShading: true, roughness: 1 }),
    );
    monte.position.set(Math.cos(angulo) * radio, alto / 2 - 0.5, Math.sin(angulo) * radio);
    escena.add(monte);
  }
  let semilla = 11;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const angulo = azar() * Math.PI * 2;
    const radio = 13 + azar() * 22;
    const x = Math.cos(angulo) * radio;
    const z = Math.sin(angulo) * radio;
    if ((x > 2 && x < 7) || (x < -3 && x > -9)) continue; // ni en la quebrada ni en la ladera
    if (LOTES.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 3)) continue; // ni sobre las casas
    if (Math.hypot(x - 19.5, z - 2.6) < 3.8) continue; // ahí va el refugio de la ladera
    arbol(x, z, 0.8 + azar() * 0.8);
  }

  // Nubes.
  const formaNube = mancha('255,255,255');
  const nubes = Array.from({ length: 46 }, (_, i) => {
    const nube = new THREE.Sprite(new THREE.SpriteMaterial({ map: formaNube, transparent: true, opacity: 0.8, depthWrite: false }));
    const grupo = Math.floor(i / 5);
    nube.position.set(-45 + grupo * 10 + azar() * 6, 13 + (grupo % 3) * 2.5 + azar(), -34 + (grupo % 4) * 9 + azar() * 4);
    const tam = 4 + azar() * 4;
    nube.scale.set(tam * 1.7, tam, 1);
    escena.add(nube);
    return nube;
  });

  // Olas de la quebrada.
  const olas = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 40, 12, 220).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x5aa7dd, transparent: true, opacity: 0.55, roughness: 0.12, metalness: 0.35, flatShading: true }),
  );
  olas.position.x = 4.5;
  escena.add(olas);
  const puntos = olas.geometry.attributes.position;

  // Resplandor de la sirena.
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha('255,60,40'), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  halo.scale.set(1.8, 1.8, 1);
  sirena.add(halo);

  const blanco = new THREE.Color(0xffffff);
  const gris = new THREE.Color(0x4a5260);
  let tiempo = 0;
  return function actualizar(dt, { tormenta, rayo, destello }) {
    tiempo += dt;
    cielo.material.color.lerpColors(blanco, gris, tormenta).addScalar(rayo * 0.5);
    material.color.copy(suelo.material.color);
    for (const nube of nubes) {
      nube.position.x += dt * (0.3 + tormenta * 1.2);
      if (nube.position.x > 48) nube.position.x = -48;
      nube.material.color.lerpColors(blanco, gris, tormenta);
    }
    olas.visible = agua.visible;
    if (olas.visible) {
      olas.position.y = agua.position.y + agua.scale.y / 2 + 0.03;
      olas.material.color.copy(agua.material.color);
      const fuerza = 0.025 + tormenta * 0.06;
      for (let i = 0; i < puntos.count; i++) {
        const x = puntos.getX(i);
        const z = puntos.getZ(i);
        puntos.setY(i, fuerza * (Math.sin(z * 3 - tiempo * (2 + tormenta * 5)) + Math.sin(x * 4 + z * 1.7 + tiempo * 2) * 0.5));
      }
      puntos.needsUpdate = true;
    }
    halo.visible = destello;
  };
}

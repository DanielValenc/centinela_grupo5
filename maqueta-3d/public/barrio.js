// El barrio: casas vecinas, lluvia sobre todo el paisaje y salpicaduras. Solo decoración.
import * as THREE from 'three';

// [x, z, giro, ancho, fondo, alto, color de pared, color de techo]
export const LOTES = [
  [-1.4, -6.4, 0, 2.6, 2.8, 1.8, 0xf4c9a0, 0xb4533c],
  [0.2, -10.4, 0.15, 2.4, 2.4, 3.0, 0xbcd8e8, 0x8a5a48],
  [-1.2, 7.4, -0.1, 2.7, 2.6, 1.9, 0xd9e8c4, 0x9c4a38],
  [0.0, 11.4, 0, 2.5, 2.8, 1.7, 0xf2e3a8, 0xa85a3e],
  [9.6, -8.5, Math.PI, 2.6, 3.0, 3.1, 0xe8d0e0, 0x8f4535],
  [10.4, -1.2, Math.PI, 2.4, 2.6, 1.8, 0xfdf3e3, 0xb4533c],
  [9.4, 7.8, Math.PI, 2.8, 2.6, 2.0, 0xcfe3d8, 0x7d4a3a],
  [-11.4, -7.5, 0, 2.6, 2.8, 1.8, 0xf0d5b8, 0xa04c3a],
  [-11.8, 4.5, 0, 2.8, 3.0, 2.9, 0xd8dcef, 0x8a5a48],
];

export function crearBarrio({ escena, yeso, tejas }) {
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x8db6cc, metalness: 0.5, roughness: 0.1, emissive: 0xffc46b, emissiveIntensity: 0.05 });
  const bloque = (w, h, d, material, x, y, z, padre) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  const liso = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const puerta = liso(0x6b4a32);
  const casas = [];

  for (const [x, z, giro, ancho, fondo, alto, pared, teja] of LOTES) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = giro;
    escena.add(g);
    casas.push(g);
    const muro = new THREE.MeshStandardMaterial({ color: pared, map: yeso, roughness: 0.95 });
    bloque(ancho, alto, fondo, muro, 0, alto / 2, 0, g);
    bloque(ancho + 0.1, 0.25, fondo + 0.1, liso(0x9c8f7a), 0, 0.12, 0, g);
    // Techo a dos aguas con sus dos triángulos.
    const subida = ancho * 0.3;
    const largo = Math.hypot(ancho / 2 + 0.2, subida);
    const cubierta = new THREE.MeshStandardMaterial({ color: teja, map: tejas, roughness: 0.85 });
    cubierta.color.multiplyScalar(1.5);
    for (const lado of [-1, 1]) {
      const agua = bloque(largo, 0.1, fondo + 0.4, cubierta, (lado * (ancho / 2 + 0.2)) / 2, alto + subida / 2, 0, g);
      agua.rotation.z = -lado * Math.atan2(subida, ancho / 2 + 0.2);
    }
    const triangulo = new THREE.Shape([new THREE.Vector2(-ancho / 2, 0), new THREE.Vector2(ancho / 2, 0), new THREE.Vector2(0, subida * 0.93)]);
    for (const lado of [-1, 1]) {
      const hastial = new THREE.Mesh(new THREE.ShapeGeometry(triangulo), muro);
      hastial.position.set(0, alto, (lado * fondo) / 2);
      if (lado < 0) hastial.rotation.y = Math.PI;
      g.add(hastial);
    }
    // Puerta y ventanas hacia la quebrada.
    bloque(0.06, 1.15, 0.6, puerta, ancho / 2 + 0.02, 0.58, -fondo / 4, g);
    for (let piso = 0; piso < (alto > 2.5 ? 2 : 1); piso++) {
      bloque(0.05, 0.6, 0.7, vidrio, ancho / 2 + 0.02, 1.05 + piso * 1.35, fondo / 4, g);
      for (const lado of [-1, 1]) bloque(0.7, 0.6, 0.05, vidrio, 0, 1.05 + piso * 1.35, (lado * fondo) / 2 + lado * 0.02, g);
    }
  }

  // Lluvia lejana: la de cerca ya cae sobre la casa principal.
  const GOTAS = 9000;
  const posiciones = new Float32Array(GOTAS * 6);
  for (let i = 0; i < GOTAS; i++) {
    const x = Math.random() * 64 - 32, y = Math.random() * 15, z = Math.random() * 64 - 32;
    posiciones.set([x, y, z, x + 0.06, y + 0.5, z], i * 6);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
  const lluvia = new THREE.LineSegments(geometria, new THREE.LineBasicMaterial({ color: 0xbfd7e8, transparent: true, opacity: 0.5 }));
  lluvia.frustumCulled = false;
  escena.add(lluvia);

  // Salpicaduras: anillos que se abren donde cae la gota.
  const anillo = new THREE.RingGeometry(0.7, 1, 12).rotateX(-Math.PI / 2);
  const salpicaduras = new THREE.InstancedMesh(anillo, new THREE.MeshBasicMaterial({ color: 0xe6f3fb, transparent: true, opacity: 0.55, depthWrite: false }), 450);
  salpicaduras.frustumCulled = false;
  escena.add(salpicaduras);
  const nuevo = () => ({ x: Math.random() * 26 - 9, z: Math.random() * 30 - 15, edad: Math.random() });
  const puntos = Array.from({ length: salpicaduras.count }, nuevo);
  const molde = new THREE.Object3D();

  actualizar.casas = casas;
  return actualizar;

  function actualizar(dt, { lluviaMm, tormenta, inundacion }) {
    const fuerza = Math.min(lluviaMm, 40) / 40;
    const cantidad = Math.round(GOTAS * fuerza);
    geometria.setDrawRange(0, cantidad * 2);
    for (let i = 0; i < cantidad; i++) {
      const k = i * 6;
      let y = posiciones[k + 1] - 15 * dt;
      if (y < 0) y += 15;
      posiciones[k + 1] = y;
      posiciones[k + 4] = y + 0.5;
    }
    geometria.attributes.position.needsUpdate = true;

    salpicaduras.count = Math.round(puntos.length * fuerza);
    for (let i = 0; i < salpicaduras.count; i++) {
      const p = puntos[i];
      p.edad += dt * 3;
      if (p.edad > 1) Object.assign(p, nuevo(), { edad: 0 });
      const enRio = p.x > 3 && p.x < 6;
      molde.position.set(p.x, enRio ? 0.03 : Math.max(0.03, inundacion + 0.02), p.z);
      molde.scale.setScalar(0.03 + p.edad * 0.14);
      molde.updateMatrix();
      salpicaduras.setMatrixAt(i, molde.matrix);
    }
    salpicaduras.instanceMatrix.needsUpdate = true;
    vidrio.emissiveIntensity = tormenta > 0.3 ? 0.6 : 0.05;
  }
}

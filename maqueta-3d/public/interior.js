// Muebles de la casa principal. Se ven con "Ver interior"; algunos flotan si entra el agua.
import * as THREE from 'three';

export function crearInterior({ casa, piso2 }) {
  const materiales = new Map();
  const material = (color) => materiales.get(color) ?? materiales.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 })).get(color);
  const poner = (padre, geometria, color, x, y, z) => {
    const m = new THREE.Mesh(geometria, material(color));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  const caja = (padre, w, h, d, color, x, y, z) => poner(padre, new THREE.BoxGeometry(w, h, d), color, x, y, z);

  // Cocina en la pared de atrás.
  caja(casa, 0.9, 0.55, 0.42, 0xdfe5e8, 0.55, 0.36, -1.36);
  caja(casa, 0.94, 0.06, 0.46, 0x4a4f55, 0.55, 0.66, -1.36);
  caja(casa, 0.9, 0.35, 0.22, 0x8fa9b8, 0.55, 1.45, -1.47);
  for (const x of [0.4, 0.62]) poner(casa, new THREE.CylinderGeometry(0.07, 0.07, 0.1, 14), 0xb23b3b, x, 0.74, -1.36);
  caja(casa, 0.34, 1.15, 0.42, 0xf5f7f8, 1.2, 0.65, -1.35); // refrigeradora
  caja(casa, 0.02, 0.4, 0.03, 0x6b7075, 1.02, 0.85, -1.2);

  // Sala, junto a la pared del fondo.
  const sala = new THREE.Group();
  casa.add(sala);
  caja(sala, 0.42, 0.24, 1.0, 0x2f7d6d, -1.14, 0.22, 0.95);
  caja(sala, 0.14, 0.45, 1.0, 0x276a5c, -1.32, 0.42, 0.95);
  for (const z of [0.45, 1.45]) caja(sala, 0.42, 0.38, 0.12, 0x276a5c, -1.14, 0.29, z);
  for (const z of [0.72, 1.18]) caja(sala, 0.1, 0.2, 0.26, 0xf2c31b, -1.2, 0.46, z).rotation.z = 0.25;
  poner(casa, new THREE.CylinderGeometry(0.62, 0.62, 0.02, 28), 0xc05a6a, -0.25, 0.1, 0.75); // alfombra
  caja(casa, 0.04, 0.5, 0.75, 0x14181d, 1.34, 1.1, 0.75); // televisor
  caja(casa, 0.28, 0.3, 0.85, 0x6b4a32, 1.24, 0.23, 0.75);
  // Cuadros y repisa.
  caja(casa, 0.5, 0.36, 0.03, 0xf2a71b, -0.2, 1.55, -1.56);
  caja(casa, 0.38, 0.24, 0.035, 0x2f6fdb, -0.2, 1.55, -1.55);
  caja(casa, 0.14, 0.05, 0.8, 0x8a5a3b, -1.32, 1.2, -0.5);
  for (let i = 0; i < 6; i++) caja(casa, 0.12, 0.2 + (i % 3) * 0.04, 0.07, [0xb23b3b, 0x2f6fdb, 0x2a9d8f, 0xf2a71b][i % 4], -1.32, 1.33, -0.8 + i * 0.1);
  // Lámpara de techo.
  caja(casa, 0.02, 0.35, 0.02, 0x3a3f44, 0.1, 2.02, 0.1);
  const pantalla = poner(casa, new THREE.ConeGeometry(0.2, 0.18, 18, 1, true), 0xf3d9a4, 0.1, 1.82, 0.1);
  pantalla.material.side = THREE.DoubleSide;
  const luz = new THREE.PointLight(0xffd59a, 2.5, 4);
  luz.position.set(0.1, 1.7, 0.1);
  casa.add(luz);

  // Planta alta: armario, escritorio y velador.
  caja(piso2, 0.45, 1.3, 0.8, 0x9a6b45, 1.15, 2.95, -1.1);
  caja(piso2, 0.75, 0.06, 0.45, 0x8a5a3b, -0.9, 2.85, 1.3);
  for (const x of [-1.22, -0.58]) caja(piso2, 0.05, 0.55, 0.4, 0x8a5a3b, x, 2.55, 1.3);
  caja(piso2, 0.32, 0.22, 0.03, 0x14181d, -0.9, 3.0, 1.42);
  caja(piso2, 0.3, 0.4, 0.3, 0x8a5a3b, 0.3, 2.48, -1.3);
  poner(piso2, new THREE.SphereGeometry(0.11, 14, 10), 0xf3d9a4, 0.3, 2.8, -1.3);

  // Cosas que flotan cuando el agua entra.
  const suelta = (x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    casa.add(g);
    return g;
  };
  const silla = suelta(0.95, 0.08, 0.1);
  caja(silla, 0.3, 0.05, 0.3, 0xa4703f, 0, 0.32, 0);
  caja(silla, 0.3, 0.34, 0.05, 0xa4703f, 0, 0.5, -0.13);
  for (const x of [-0.12, 0.12]) for (const z of [-0.12, 0.12]) caja(silla, 0.04, 0.3, 0.04, 0x8a5a3b, x, 0.16, z);
  const canasta = suelta(-0.45, 0.08, -0.35);
  poner(canasta, new THREE.CylinderGeometry(0.17, 0.13, 0.22, 16), 0xc79a5b, 0, 0.12, 0);
  const pelota = suelta(0.6, 0.08, 1.0);
  poner(pelota, new THREE.SphereGeometry(0.13, 18, 14), 0xd6456b, 0, 0.13, 0);
  const sueltas = [silla, canasta, pelota].map((g) => ({ g, base: g.position.y }));

  let tiempo = 0;
  return function actualizar(dt, { inundacion, dosPisos }) {
    tiempo += dt;
    sala.visible = !dosPisos; // con dos pisos, ahí va la escalera
    sueltas.forEach(({ g, base }, i) => {
      const flota = inundacion > 0.12;
      g.position.y = flota ? inundacion - 0.08 + Math.sin(tiempo * 2 + i * 2) * 0.03 : base;
      g.rotation.z = flota ? Math.sin(tiempo * 1.3 + i) * 0.35 : 0;
      if (flota) g.rotation.y += dt * 0.3;
    });
  };
}

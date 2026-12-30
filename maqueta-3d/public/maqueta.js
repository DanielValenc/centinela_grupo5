import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearAmbiente } from './ambiente.js';
import { crearBarrio } from './barrio.js';
import { crearInterior } from './interior.js';
import { crearVecinos } from './vecinos.js';
import { crearAlud } from './alud.js';

// medio y alto son límites de DEMOSTRACIÓN, no las reglas del sistema.
const SENSORES = {
  water_level: { nombre: 'Nivel de agua', unidad: '%', max: 130, medio: 50, alto: 75, paso: 1 },
  rain: { nombre: 'Lluvia', unidad: 'mm', max: 40, medio: 10, alto: 25, paso: 0.5 },
  soil_moisture: { nombre: 'Humedad del suelo', unidad: '%', max: 100, medio: 60, alto: 80, paso: 1 },
  inclination: { nombre: 'Inclinación', unidad: '°', max: 5, medio: 1, alto: 3, paso: 0.1 },
  crack: { nombre: 'Fisura', unidad: 'mm', max: 10, medio: 2, alto: 5, paso: 0.1 },
};
const DESBORDE_METROS = 2; // casa de prueba: el simulador envía metros
const COLORES = { bajo: 0x2e9e5b, medio: 0xf2b01e, alto: 0xd64532 };
const nivel = (tipo, v) => (v >= SENSORES[tipo].alto ? 'alto' : v >= SENSORES[tipo].medio ? 'medio' : 'bajo');

// ---------- Escena ----------
const lienzo = document.getElementById('escena');
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
const escena = new THREE.Scene();
escena.background = new THREE.Color(0xcfe6f2);
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.4;
const camara = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
camara.position.set(9, 10, 16);
const controles = new OrbitControls(camara, lienzo);
controles.target.set(0, 1, 0);
controles.maxPolarAngle = Math.PI / 2.1;
controles.minDistance = 8;
controles.maxDistance = 40;
escena.add(new THREE.HemisphereLight(0xffffff, 0x55705a, 1.6));
const sol = new THREE.DirectionalLight(0xffffff, 1.6);
sol.position.set(8, 14, 6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
sol.shadow.camera.left = sol.shadow.camera.bottom = -14;
sol.shadow.camera.right = sol.shadow.camera.top = 14;
escena.add(sol);

function caja(ancho, alto, largo, color, x, y, z, padre = escena) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, largo), new THREE.MeshStandardMaterial({ color }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  padre.add(m);
  return m;
}

// ---------- Texturas generadas por código ----------
function textura(dibujar, repetirX = 1, repetirY = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  dibujar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repetirX, repetirY);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
// Fotos reales de Poly Haven (CC0). Si alguna falta, se usa el dibujo.
async function foto(nombre, respaldo) {
  try {
    const t = await new THREE.TextureLoader().loadAsync(`texturas/${nombre}_diff_1k.jpg`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.copy(respaldo.repeat);
    t.anisotropy = respaldo.anisotropy;
    return t;
  } catch {
    return respaldo;
  }
}
const granos = (base, tonos, cantidad, tam) => (g) => {
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < cantidad; i++) {
    g.fillStyle = tonos[i % tonos.length];
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * tam, 1 + Math.random() * tam);
  }
};
function vestir(malla, mapa) {
  malla.material.map = mapa;
  malla.material.color.set(0xffffff);
  malla.material.roughness = 0.95;
  malla.material.needsUpdate = true;
}
const pasto = await foto('aerial_grass_rock', textura(granos('#6f9646', ['#5d8138', '#82a852', '#4f7030', '#93b560'], 5000, 3), 4, 4));
const tierra = await foto('brown_mud_leaves_01', textura(granos('#93744b', ['#7a5d3a', '#a98a5e', '#66492d', '#b8a084'], 4000, 4), 2, 2));
const yeso = await foto('painted_plaster_wall', textura(granos('#ece3d1', ['#e2d7c2', '#f4eee1', '#d8ccb4'], 2500, 3), 2, 1));
const madera = await foto('wood_floor_deck', textura((g) => {
  granos('#b98f5f', ['#a67c4d', '#c9a273'], 900, 3)(g);
  g.fillStyle = '#7d5a35';
  for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 2);
}, 2, 2));
const tejas = await foto('roof_09', textura((g) => {
  g.fillStyle = '#7d2f22';
  g.fillRect(0, 0, 256, 256);
  for (let fila = 0; fila < 8; fila++) {
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + (fila % 2) * 16;
      g.fillStyle = ['#b4533c', '#a8462f', '#bd6247', '#9e402c'][(fila * 3 + col + 8) % 4];
      g.beginPath();
      g.roundRect(x + 1, fila * 32, 30, 34, [0, 0, 14, 14]);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + 1, fila * 32, 30, 4);
    }
  }
}, 2, 1.5));
const ondas = textura((g) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(70,90,100,0.28)';
  g.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 14, y - 7, x + 30, y);
    g.stroke();
  }
}, 1, 4);

// Terreno: orilla de la casa, quebrada y orilla de enfrente.
const suelo = caja(11, 2, 12, 0x7da35a, -2.5, -1, 0);
const fondo = caja(3, 0.4, 12, 0x8a7a62, 4.5, -1.8, 0);
vestir(fondo, tierra);
const relleno3 = caja(3, 2, 12, 0x7da35a, 4.5, -1, 0); // tapa la quebrada en el escenario de ladera
relleno3.visible = false;
const orilla = caja(3, 2, 12, 0x7da35a, 7.5, -1, 0);
vestir(suelo, pasto);
vestir(orilla, pasto);
vestir(relleno3, pasto);

const agua = caja(2.98, 1, 11.98, 0x2f86c9, 4.5, -1.4, 0);
agua.material.transparent = true;
agua.material.opacity = 0.85;
agua.castShadow = false;
agua.material.map = ondas;
agua.material.roughness = 0.25;
const desborde = caja(8.5, 1, 11.98, 0x5d8f9e, -1.25, 0, 0);
desborde.material.transparent = true;
desborde.material.opacity = 0.6;
desborde.castShadow = false;
desborde.visible = false;
desborde.material.map = ondas;
desborde.material.roughness = 0.2;
// La inundación es una sola lámina que llega desde el pie de la ladera hasta el horizonte.
desborde.geometry.dispose();
desborde.geometry = new THREE.BoxGeometry(53, 1, 100);
desborde.position.x = 18.5;
const ondasLejos = ondas.clone();
ondasLejos.wrapS = ondasLejos.wrapT = THREE.RepeatWrapping;
ondasLejos.repeat.set(9, 14);
desborde.material.map = ondasLejos;
desborde.material.opacity = 0.72;
desborde.material.metalness = 0.3;
desborde.material.roughness = 0.12;
const AZUL_INUNDACION = new THREE.Color(0x5b9fc9);
const AGUA_CLARA = new THREE.Color(0x3b90cf);
const AGUA_TURBIA = new THREE.Color(0x8a6f4a);

// Ladera detrás de la casa.
const forma = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(4.5, 0), new THREE.Vector2(0, 3.6)]);
const ladera = new THREE.Mesh(
  new THREE.ExtrudeGeometry(forma, { depth: 12, bevelEnabled: false }),
  new THREE.MeshStandardMaterial({ color: 0x9a7b4f }),
);
ladera.position.set(-8, 0, -6);
ladera.castShadow = ladera.receiveShadow = true;
vestir(ladera, tierra);
escena.add(ladera);

// Árboles, piedras y hierba.
function arbol(x, z, tam) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(tam);
  caja(0.22, 1.1, 0.22, 0x5d4330, 0, 0.55, 0, g);
  [[0, 1.45, 0, 0.62], [0.36, 1.2, 0.1, 0.42], [-0.32, 1.25, -0.12, 0.46], [0.02, 1.95, 0.02, 0.4]].forEach(([px, py, pz, r], i) => {
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: [0x3f6b33, 0x4d7d3c, 0x365c2c, 0x5a8a45][i], flatShading: true }));
    copa.position.set(px, py, pz);
    copa.castShadow = true;
    g.add(copa);
  });
  escena.add(g);
}
arbol(-2.6, -4.2, 1.15); arbol(1.4, -4.8, 0.85); arbol(-3, 4.8, 0.9); arbol(7.6, -3.5, 1.1); arbol(7.4, 2.6, 0.8);
for (let i = 0; i < 40; i++) {
  const piedra = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + Math.random() * 0.17), new THREE.MeshStandardMaterial({ color: 0x8d8a84, flatShading: true }));
  const enOrilla = i < 28;
  piedra.position.set(enOrilla ? (i % 2 ? 3.15 : 5.85) + Math.random() * 0.1 : -3.4 + Math.random() * 0.6, enOrilla ? (i % 3 ? -1.55 : 0.03) : 0.05, Math.random() * 11.4 - 5.7);
  piedra.scale.y = 0.6;
  piedra.castShadow = true;
  escena.add(piedra);
}
const hierba = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.2, 4), new THREE.MeshStandardMaterial({ color: 0x5f8a3a }), 450);
const molde = new THREE.Object3D();
for (let i = 0; i < 450; i++) {
  let x = 0, z = 0;
  do { x = Math.random() * 6.4 - 3.5; z = Math.random() * 11.6 - 5.8; } while (Math.abs(x + 0.5) < 2 && Math.abs(z) < 2.2);
  molde.position.set(x, 0.08, z);
  molde.scale.setScalar(0.6 + Math.random());
  molde.updateMatrix();
  hierba.setMatrixAt(i, molde.matrix);
}
escena.add(hierba);

// Casa (el grupo se inclina junto con el terreno).
const casa = new THREE.Group();
casa.position.set(-0.5, 0, 0);
escena.add(casa);
const PARED = 0xf1e8d8;
vestir(caja(3, 0.08, 3.4, 0xc9a77c, 0, 0.04, 0, casa), madera); // piso
const paredFondo = caja(0.12, 2.2, 3.4, PARED, -1.44, 1.1, 0, casa);
const paredAtras = caja(3, 2.2, 0.12, PARED, 0, 1.1, -1.64, casa);
const paredFrente = caja(3, 2.2, 0.12, PARED, 0, 1.1, 1.64, casa);
const paredRio = caja(0.12, 2.2, 3.4, PARED, 1.44, 1.1, 0, casa);
for (const pared of [paredFondo, paredAtras, paredFrente, paredRio]) vestir(pared, yeso);
caja(3.08, 0.22, 3.48, 0x9c8f7a, 0, 0.02, 0, casa).scale.set(1, 0.9, 1); // zócalo

// Interior: cama, mesa y sirena.
caja(1.3, 0.35, 0.8, 0x5b7db1, -0.6, 0.26, -1.05, casa);
caja(0.3, 0.15, 0.7, 0xffffff, -1.05, 0.5, -1.05, casa);
caja(0.8, 0.08, 0.8, 0x8a5a3b, 0.45, 0.65, 0.35, casa);
caja(0.1, 0.6, 0.1, 0x8a5a3b, 0.45, 0.33, 0.35, casa);
caja(0.14, 0.35, 0.35, 0xeeeeee, -1.33, 1.6, 0.4, casa);
const sirena = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), new THREE.MeshStandardMaterial({ color: 0x7a2a22 }));
sirena.position.set(-1.2, 1.6, 0.4);
casa.add(sirena);
const luzSirena = new THREE.PointLight(0xff2a1a, 0, 9);
luzSirena.position.set(-0.8, 1.7, 0.4);
casa.add(luzSirena);
const techo = new THREE.Group();
casa.add(techo);
for (const lado of [-1, 1]) {
  const agua1 = caja(1.95, 0.12, 3.95, 0xb4533c, lado * 0.82, 2.71, 0, techo);
  agua1.rotation.z = -lado * 0.56;
  vestir(agua1, tejas);
}
caja(0.18, 0.14, 4.0, 0x7d2f22, 0, 3.23, 0, techo); // cumbrera
const hastial = new THREE.Shape([new THREE.Vector2(-1.5, 0), new THREE.Vector2(1.5, 0), new THREE.Vector2(0, 0.95)]);
for (const z of [-1.7, 1.58]) {
  const triangulo = new THREE.Mesh(new THREE.ExtrudeGeometry(hastial, { depth: 0.12, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xe6dcc8 }));
  triangulo.position.set(0, 2.2, z);
  triangulo.castShadow = true;
  techo.add(triangulo);
}
caja(0.3, 0.8, 0.3, 0x8d5a48, -0.8, 3.0, -0.9, techo); // chimenea
caja(0.05, 1.2, 0.7, 0x6b4a32, 1.51, 0.6, -0.8, casa);
caja(0.05, 0.7, 0.8, 0x8fbcd4, 1.51, 1.35, 0.7, casa);
caja(0.8, 0.7, 0.05, 0x8fbcd4, -0.6, 1.35, 1.71, casa);
// Marcos de las ventanas y la puerta.
caja(0.06, 0.05, 0.9, 0x6b4a32, 1.53, 1.35, 0.7, casa);
caja(0.06, 0.7, 0.05, 0x6b4a32, 1.53, 1.35, 0.7, casa);
caja(0.05, 0.7, 0.05, 0x6b4a32, -0.6, 1.35, 1.74, casa);
caja(0.8, 0.05, 0.05, 0x6b4a32, -0.6, 1.35, 1.74, casa);
for (const y of [0.98, 1.72]) caja(0.92, 0.07, 0.08, 0x6b4a32, -0.6, y, 1.73, casa);
for (const x of [-1.03, -0.17]) caja(0.07, 0.8, 0.08, 0x6b4a32, x, 1.35, 1.73, casa);
caja(0.08, 0.08, 0.08, 0xd9b25a, 1.55, 0.6, -0.55, casa); // manija

// Fisura en la pared del frente: grieta dibujada que nace en las esquinas de la ventana.
const lienzoFisura = document.createElement('canvas');
lienzoFisura.width = 600; // 200 px por metro de pared
lienzoFisura.height = 440;
const pincel = lienzoFisura.getContext('2d');
const texturaFisura = new THREE.CanvasTexture(lienzoFisura);
texturaFisura.colorSpace = THREE.SRGBColorSpace;
texturaFisura.anisotropy = renderer.capabilities.getMaxAnisotropy();
const fisura = new THREE.Mesh(
  new THREE.PlaneGeometry(3, 2.2),
  new THREE.MeshStandardMaterial({ map: texturaFisura, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
);
fisura.position.set(0, 1.1, 1.705);
casa.add(fisura);

// Trazo quebrado e irregular, siempre igual entre recargas.
let semilla = 7;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647 - 0.5;
function quebrar(a, b, pasos) {
  if (!pasos) return [a, b];
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const medio = [(a[0] + b[0]) / 2 + azar() * largo * 0.28, (a[1] + b[1]) / 2 + azar() * largo * 0.28];
  return [...quebrar(a, medio, pasos - 1).slice(0, -1), ...quebrar(medio, b, pasos - 1)];
}
// desde y hasta dicen en qué tramo del crecimiento aparece cada ramal.
const RAMALES = [
  { puntos: quebrar([260, 240], [505, 438], 6), grosor: 1, desde: 0, hasta: 0.85 },
  { puntos: quebrar([260, 100], [345, 2], 5), grosor: 0.7, desde: 0.25, hasta: 0.8 },
  { puntos: quebrar([350, 322], [455, 270], 4), grosor: 0.45, desde: 0.45, hasta: 0.9 },
  { puntos: quebrar([410, 362], [390, 438], 4), grosor: 0.4, desde: 0.6, hasta: 1 },
  { puntos: quebrar([100, 240], [45, 405], 5), grosor: 0.5, desde: 0.55, hasta: 1 },
];

const DESPRENDIDOS = [
  { x: 372, y: 342, radio: 52, desde: 0.45 },
  { x: 462, y: 418, radio: 38, desde: 0.7 },
  { x: 282, y: 258, radio: 26, desde: 0.6 },
];
for (const d of DESPRENDIDOS) {
  d.borde = Array.from({ length: 13 }, (_, i) => [Math.cos((i / 13) * 2 * Math.PI) * (1 + azar() * 0.9), Math.sin((i / 13) * 2 * Math.PI) * (0.75 + azar() * 0.6)]);
}
function dibujarDesprendido({ x, y, radio, borde }, parte) {
  if (!parte) return;
  const r = radio * parte;
  pincel.save();
  pincel.beginPath();
  borde.forEach(([dx, dy], i) => pincel[i ? 'lineTo' : 'moveTo'](x + dx * r, y + dy * r));
  pincel.closePath();
  pincel.clip();
  pincel.fillStyle = '#b7aa98'; // mortero
  pincel.fillRect(x - 2 * r, y - 2 * r, 4 * r, 4 * r);
  for (let fila = -6; fila < 6; fila++) {
    for (let col = -5; col < 5; col++) {
      pincel.fillStyle = ['#a4553c', '#93472f', '#b36448'][(fila + col + 12) % 3];
      pincel.fillRect(x + col * 26 + (fila & 1) * 13, y + fila * 13, 23, 10);
    }
  }
  pincel.lineWidth = 9; // sombra del borde, para dar profundidad
  pincel.strokeStyle = 'rgba(40,28,18,0.55)';
  pincel.stroke();
  pincel.restore();
}

let fisuraDibujada = -1;
function dibujarFisura(mm) {
  if (Math.abs(mm - fisuraDibujada) < 0.05) return;
  fisuraDibujada = mm;
  pincel.clearRect(0, 0, lienzoFisura.width, lienzoFisura.height);
  pincel.lineCap = 'round';
  const crecido = 0.16 + 0.84 * Math.min(Math.max((mm - 0.4) / 6.6, 0), 1);
  DESPRENDIDOS.forEach((d) => dibujarDesprendido(d, Math.min(Math.max((crecido - d.desde) / 0.3, 0), 1)));
  const ancho = 1.6 + Math.min(mm, 10) * 1.25;
  // Primero un borde claro (yeso levantado) y encima el hueco oscuro.
  for (const [color, extra, corrido] of [['rgba(255,255,255,0.85)', 1, 2.5], ['rgba(120,100,80,0.45)', 3, 0], ['#1d1712', 0, 0]]) {
    pincel.strokeStyle = color;
    for (const { puntos, grosor, desde, hasta } of RAMALES) {
      const parte = Math.min(Math.max((crecido - desde) / (hasta - desde), 0), 1);
      const tramos = Math.floor((puntos.length - 1) * parte);
      for (let i = 0; i < tramos; i++) {
        pincel.lineWidth = Math.max(ancho * grosor * (1 - (i / tramos) * 0.85), 0.8) + extra;
        pincel.beginPath();
        pincel.moveTo(puntos[i][0] + corrido, puntos[i][1] + corrido);
        pincel.lineTo(puntos[i + 1][0] + corrido, puntos[i + 1][1] + corrido);
        pincel.stroke();
      }
    }
  }
  texturaFisura.needsUpdate = true;
}

// Un punto de color por sensor.
function marca(x, y, z, padre = escena) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), new THREE.MeshStandardMaterial({ color: 0x999999 }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
}
const poste = caja(0.1, 2.2, 0.1, 0x555555, 3.1, 0.1, 4);
const marcas = {
  water_level: marca(3.1, 1.4, 4),
  rain: marca(0, 3.9, 0, casa),
  soil_moisture: marca(-3, 0.22, 3.5),
  inclination: marca(-6.2, 2.4, 0),
  crack: marca(1.3, 0.55, 1.82, casa),
};

// Lluvia.
const GOTAS = 2200;
const posiciones = new Float32Array(GOTAS * 6); // cada gota es una raya
for (let i = 0; i < GOTAS; i++) {
  const x = Math.random() * 17 - 8, y = Math.random() * 9, z = Math.random() * 12 - 6;
  posiciones.set([x, y, z, x + 0.05, y + 0.38, z], i * 6);
}
const geometriaLluvia = new THREE.BufferGeometry();
geometriaLluvia.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
const lluvia = new THREE.LineSegments(geometriaLluvia, new THREE.LineBasicMaterial({ color: 0xbfd7e8, transparent: true, opacity: 0.7 }));
escena.add(lluvia);

// Cielo: se oscurece con la lluvia.
const CIELO_CLARO = new THREE.Color(0xcfe6f2);
const CIELO_TORMENTA = new THREE.Color(0x4a5866);
escena.fog = new THREE.Fog(0xcfe6f2, 34, 85);
const relleno = escena.children.find((o) => o.isHemisphereLight);
let rayo = 0;

// ---------- Valores ----------
const valores = { water_level: 20, rain: 2, soil_moisture: 30, inclination: 0.1, crack: 0.4 };
const mostrados = { ...valores };

// ---------- Panel ----------
const panel = document.getElementById('sensores');
const filas = {};
for (const [tipo, s] of Object.entries(SENSORES)) {
  const div = document.createElement('div');
  div.className = 'sensor';
  div.innerHTML = `<div class="fila"><span>${s.nombre}</span><strong></strong><span class="nivel"></span></div>
    <input type="range" min="0" max="${s.max}" step="${s.paso}" aria-label="${s.nombre}" hidden>`;
  panel.append(div);
  filas[tipo] = { fila: div, valor: div.querySelector('strong'), nivel: div.querySelector('.nivel'), control: div.querySelector('input') };
  filas[tipo].control.addEventListener('input', (e) => { inicioTormenta = null; estado.textContent = '✋ Prueba a mano: no son lecturas reales'; valores[tipo] = Number(e.target.value); pintar(); });
}

function pintar() {
  for (const [tipo, s] of Object.entries(SENSORES)) {
    const n = nivel(tipo, valores[tipo]);
    filas[tipo].valor.textContent = `${valores[tipo].toFixed(1)} ${s.unidad}`;
    filas[tipo].nivel.textContent = n;
    filas[tipo].nivel.className = `nivel ${n}`;
    marcas[tipo].material.color.setHex(COLORES[n]);
  }
  revisarAlarma?.();
}

// ---------- Escenarios ----------
// Cada casa lleva los sensores que corresponden a su riesgo.
const ESCENARIOS = {
  quebrada: {
    dueno: 'María', punto: 'demo-point-1',
    sensores: ['water_level', 'rain', 'crack'],
    alarma: ['water_level', 'crack'],
    guion: [['rain', 0, 10, 35], ['soil_moisture', 4, 28, 80], ['water_level', 8, 34, 80], ['water_level', 34, 58, 130], ['crack', 36, 60, 6]],
    camara: [17, 17, 21],
    mira: [0, 1, 0],
  },
  ladera: {
    dueno: 'Carlos', punto: 'demo-point-2',
    sensores: ['rain', 'soil_moisture', 'inclination', 'crack'],
    alarma: ['soil_moisture', 'inclination', 'crack'],
    guion: [['rain', 0, 10, 35], ['soil_moisture', 4, 30, 83], ['soil_moisture', 36, 52, 97], ['inclination', 34, 56, 4], ['crack', 38, 60, 8]],
    camara: [27, 29, 42],
    mira: [8, 1, 2],
  },
};
let escenario = 'quebrada';

// Terrones que bajan de la ladera y se amontonan contra la casa.
const TERRONES = 420;
const terrones = new THREE.InstancedMesh(
  new THREE.DodecahedronGeometry(0.24),
  new THREE.MeshStandardMaterial({ color: 0xffffff, map: tierra, flatShading: true, roughness: 1 }),
  TERRONES,
);
terrones.castShadow = terrones.receiveShadow = true;
terrones.frustumCulled = false;
escena.add(terrones);
const ALTURA_LADERA = 1.6;
const alturaEn = (x) => Math.max(0, 3.6 * ALTURA_LADERA * (1 - (x + 8) / 4.5));
const datosTerrones = Array.from({ length: TERRONES }, () => {
  const x0 = -7.4 + Math.random() * 2.6;
  const x1 = -3.9 + Math.pow(Math.random(), 0.9) * 15;
  const z = (Math.random() - 0.5) * (4 + Math.random() * 16);
  return { x0, x1, z, y1: Math.random() * Math.max(0.15, 1.25 - Math.abs(x1 + 2.3) * 0.55 - Math.abs(z) * 0.22),
    retraso: Math.random() * 0.45, tam: 0.5 + Math.random() * 1.1, giro: Math.random() * 6 };
});
const cicatriz = new THREE.Mesh(
  new THREE.CircleGeometry(1, 40),
  new THREE.MeshStandardMaterial({ color: 0xa57a50, map: tierra, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }),
);
const bordes = cicatriz.geometry.attributes.position;
for (let i = 1; i < bordes.count; i++) {
  const f = 0.86 + Math.random() * 0.26;
  bordes.setXY(i, bordes.getX(i) * f, bordes.getY(i) * f);
}
const pendiente = Math.atan2(3.6 * ALTURA_LADERA, 4.5);
cicatriz.position.set(-6.3, alturaEn(-6.3) + 0.04, 0);
cicatriz.rotation.set(-Math.PI / 2, 0, 0);
cicatriz.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -pendiente);
escena.add(cicatriz);

let deslizado = 0;
function moverTierra(dt) {
  const enLadera = escenario === 'ladera';
  // La tierra cae unos segundos después de la alarma, para que se vea la salida.
  const peligro = mostrados.soil_moisture >= 80 || mostrados.inclination >= 3;
  const meta = enLadera && peligro && avisadas !== null && todosASalvo !== null ? 1 : 0;
  deslizado += Math.sign(meta - deslizado) * Math.min(Math.abs(meta - deslizado), dt * 0.22);
  terrones.visible = cicatriz.visible = deslizado > 0.005;
  cicatriz.scale.set(1.4 * deslizado + 0.01, 2.6 * deslizado + 0.01, 1);
  datosTerrones.forEach((t, i) => {
    const avance = Math.min(Math.max((deslizado - t.retraso) / (1 - t.retraso), 0), 1);
    const x = t.x0 + (t.x1 - t.x0) * avance * avance;
    molde.position.set(x, Math.max(alturaEn(x), t.y1 * avance) + 0.1, t.z * (0.5 + avance * 0.5));
    molde.rotation.set(t.giro + avance * 7, t.giro, avance * 5);
    molde.scale.setScalar(avance > 0.001 ? t.tam : 0);
    molde.updateMatrix();
    terrones.setMatrixAt(i, molde.matrix);
  });
  molde.rotation.set(0, 0, 0);
  terrones.instanceMatrix.needsUpdate = true;
  alud(dt, deslizado, reloj.elapsedTime);
}
const alud = crearAlud({ escena, tierra, alturaEn });

function elegirEscenario(nombre) {
  escenario = nombre;
  document.querySelector('h1').textContent = `Casa de ${ESCENARIOS[nombre].dueno}`;
  Object.assign(valores, CALMA); // los datos de una casa no se quedan en la otra
  const enLadera = nombre === 'ladera';
  inicioTormenta = null;
  deslizado = 0;
  agua.visible = fondo.visible = poste.visible = !enLadera;
  relleno3.visible = enLadera;
  ladera.scale.y = enLadera ? ALTURA_LADERA : 1;
  marcas.inclination.position.y = enLadera ? alturaEn(-6.2) + 0.25 : 2.4;
  for (const [tipo, f] of Object.entries(filas)) {
    const usa = ESCENARIOS[nombre].sensores.includes(tipo);
    f.fila.hidden = !usa;
    marcas[tipo].visible = usa;
  }
  for (const boton of ['quebrada', 'ladera']) {
    document.getElementById(boton).setAttribute('aria-pressed', boton === nombre);
  }
  if (document.getElementById('interior').getAttribute('aria-pressed') !== 'true') {
    camara.position.set(...ESCENARIOS[nombre].camara);
    controles.target.set(...ESCENARIOS[nombre].mira);
  }
  if (!enVivo) {
    Object.assign(valores, CALMA);
    for (const [tipo, f] of Object.entries(filas)) f.control.value = valores[tipo];
    estado.textContent = '✋ Prueba a mano: no son lecturas reales';
  }
  pintar();
  avisadas = null;
  colocarPunto();
  reiniciarPersonas();
}
document.getElementById('quebrada').addEventListener('click', () => elegirEscenario('quebrada'));
document.getElementById('ladera').addEventListener('click', () => elegirEscenario('ladera'));

// ---------- Segundo piso ----------
const piso2 = new THREE.Group();
piso2.visible = false;
casa.add(piso2);
vestir(caja(3, 0.12, 3.4, 0xc9a77c, 0, 2.22, 0, piso2), madera);
const paredesAltas = {
  fondo: caja(0.12, 2, 3.4, PARED, -1.44, 3.2, 0, piso2),
  atras: caja(3, 2, 0.12, PARED, 0, 3.2, -1.64, piso2),
  frente: caja(3, 2, 0.12, PARED, 0, 3.2, 1.64, piso2),
  rio: caja(0.12, 2, 3.4, PARED, 1.44, 3.2, 0, piso2),
};
Object.values(paredesAltas).forEach((pared) => vestir(pared, yeso));
for (const x of [-0.7, 0.7]) {
  caja(0.72, 0.8, 0.04, 0x8fbcd4, x, 3.25, 1.72, piso2);
  caja(0.82, 0.07, 0.08, 0x6b4a32, x, 2.82, 1.73, piso2);
  caja(0.82, 0.07, 0.08, 0x6b4a32, x, 3.68, 1.73, piso2);
  caja(0.05, 0.8, 0.07, 0x6b4a32, x, 3.25, 1.74, piso2);
}
caja(0.04, 0.8, 0.9, 0x8fbcd4, 1.52, 3.25, 0.2, piso2);
caja(1.3, 0.3, 0.8, 0x7a5ca8, -0.6, 2.45, -1.05, piso2); // cama de arriba
for (let i = 0; i < 9; i++) caja(0.28, 0.1, 0.65, 0x8a5a3b, -1.15 + i * 0.25, 0.2 + i * 0.25, 1.2, casa).name = 'escalon';
const escalones = casa.children.filter((o) => o.name === 'escalon');
escalones.forEach((e) => (e.visible = false));

// ---------- Personas ----------
function persona(color, tam, { piel = 0xe0ac86, pelo = 0x3b2b22, baston = false } = {}) {
  const g = new THREE.Group();
  const liso = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const pieza = (geometria, c, x, y, z, padre = g) => {
    const m = new THREE.Mesh(geometria, liso(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    padre.add(m);
    return m;
  };
  pieza(new THREE.CapsuleGeometry(0.14, 0.3, 4, 12), color, 0, 0.66, 0).scale.z = 0.75;
  pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), piel, 0, 0.95, 0);
  pieza(new THREE.SphereGeometry(0.135, 18, 14), piel, 0, 1.09, 0);
  pieza(new THREE.SphereGeometry(0.145, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), pelo, 0, 1.11, -0.012).rotation.x = -0.35;
  for (const x of [-0.045, 0.045]) pieza(new THREE.SphereGeometry(0.018, 8, 6), 0x1d1d1d, x, 1.1, 0.128);
  const miembro = (x, y, dibujar) => {
    const pivote = new THREE.Group();
    pivote.position.set(x, y, 0);
    g.add(pivote);
    dibujar(pivote);
    return pivote;
  };
  const pierna = (x) => miembro(x, 0.44, (p) => {
    pieza(new THREE.CapsuleGeometry(0.052, 0.28, 3, 8), 0x33415c, 0, -0.2, 0, p);
    pieza(new THREE.BoxGeometry(0.1, 0.07, 0.17), 0x26201c, 0, -0.39, 0.035, p);
  });
  const brazo = (x) => miembro(x, 0.83, (p) => {
    pieza(new THREE.CapsuleGeometry(0.04, 0.24, 3, 8), color, 0, -0.14, 0, p);
    pieza(new THREE.SphereGeometry(0.043, 8, 6), piel, 0, -0.31, 0, p);
  });
  const izquierda = pierna(-0.07), derecha = pierna(0.07), brazoDer = brazo(0.2), brazoIzq = brazo(-0.2);
  if (baston) pieza(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 8), 0x6b4a32, 0.29, 0.31, 0.06);
  g.scale.setScalar(tam);
  escena.add(g);
  // El orden alterna el balanceo: cada brazo va al contrario de la pierna de su lado.
  return { g, piernas: [izquierda, derecha, brazoDer, brazoIzq], brazoDer };
}
// [color, tamaño, posición dentro de la casa (x, y, z)]
const PERSONAS = [
  [0x2f6fdb, 1, [-0.6, 0.08, -0.3]],
  [0xd6456b, 0.95, [0.2, 0.08, 0.6], { pelo: 0x1f1612, piel: 0xc98f6b }],
  [0xf2a71b, 0.68, [-0.4, 0.08, 0.6], { pelo: 0x7a4a24 }],
  [0x2a9d8f, 0.95, [-0.6, 2.28, -0.3], { pelo: 0xd9d9d9, baston: true }],
  [0x8e5bd1, 0.75, [0.2, 2.28, 0.3], { piel: 0xb87c58 }],
].map(([color, tam, casaPos, rasgos], i) => ({ ...persona(color, tam, rasgos), inicio: casaPos, i, camino: null, tramo: 0 }));

const punto = new THREE.Group();
const disco = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({ color: 0x1f9d55, transparent: true, opacity: 0.75 }));
disco.rotation.x = -Math.PI / 2;
punto.add(disco);
caja(0.08, 1.5, 0.08, 0xffffff, 0, 0.75, -0.9, punto);
caja(0.8, 0.45, 0.06, 0x1f9d55, 0, 1.6, -0.9, punto);
escena.add(punto);

let pisos = 1;
const habitantes = () => [...(pisos === 2 ? PERSONAS : PERSONAS.slice(0, 3)), movil];
// Junto a la quebrada se sube a lo alto; en la ladera se aleja de la tierra.
function refugio() {
  return escenario === 'quebrada'
    ? { base: [-6.6, 3.6 * (1 - 1.4 / 4.5), -3.2], ruta: [[1.9, 0, -0.8], [1.9, 0, -3.2], [-3.4, 0, -3.2]] }
    : { base: [19.5, 0.02, 2.6], ruta: [[1.9, 0, -0.8], [3.6, 0, 2.6], [8, 0, 2.6]] };
}
function colocarPunto() {
  const [x, y, z] = refugio().base;
  punto.position.set(x, y + 0.04, z);
}
function reiniciarPersonas() {
  for (const p of [...PERSONAS, movil]) {
    const [x, y, z] = p.inicio;
    p.g.position.set(x - 0.5, y, z);
    p.g.visible = habitantes().includes(p);
    p.camino = null;
    p.tramo = 0;
    p.piernas.forEach((pierna) => (pierna.rotation.x = 0));
  }
  contar();
}
function contar() {
  const gente = habitantes();
  const aSalvo = gente.filter((p) => p.camino && p.tramo >= p.camino.length).length;
  const marcador = document.getElementById('personas');
  marcador.textContent = aSalvo === gente.length ? `✅ Las ${gente.length} personas están a salvo`
    : `👨‍👩‍👧 Personas a salvo: ${aSalvo} de ${gente.length}`;
  marcador.classList.toggle('salvos', aSalvo === gente.length);
}
let avisadas = null; // segundo en que sonó la alarma
let todosASalvo = null; // segundo en que llegaron todas las familias avisadas
function moverPersonas(dt) {
  if (!sonando) {
    if (avisadas !== null) reiniciarPersonas();
    avisadas = null;
    return;
  }
  avisadas ??= reloj.elapsedTime;
  const { base, ruta } = refugio();
  habitantes().forEach((p) => {
    if (reloj.elapsedTime - avisadas < 0.8 + p.i * 0.7) return; // cada una tarda en reaccionar
    const destino = [base[0] + 0.3, base[1], base[2] + 0.75];
    p.camino ??= p.fuera
      ? [...(escenario === 'quebrada' ? [[-3.4, 0, 2.6]] : [[3.6, 0.02, 2.6], [8, 0.02, 2.6]]), destino]
      : [
      ...(p.inicio[1] > 1 ? [[-1.3, 2.28, 1.2], [0.7, 0.08, 1.2]] : []),
      [0.6, 0.08, -0.8],
      ...ruta,
      [base[0] + ((p.i % 3) - 1) * 0.55, base[1], base[2] + (p.i > 2 ? 0.55 : -0.1)],
    ];
    const meta = p.camino[p.tramo];
    if (!meta) return;
    const paso = new THREE.Vector3(...meta).sub(p.g.position);
    const avance = (escenario === 'ladera' ? 3.6 : 2.6) * dt; // el refugio de la ladera queda lejos
    if (paso.length() <= avance) {
      p.g.position.set(...meta);
      p.tramo += 1;
      if (p.tramo === p.camino.length) {
        p.piernas.forEach((pierna) => (pierna.rotation.x = 0));
        contar();
      }
      return;
    }
    p.g.rotation.y = Math.atan2(paso.x, paso.z);
    p.g.position.add(paso.setLength(avance));
    p.piernas.forEach((pierna, n) => (pierna.rotation.x = Math.sin(reloj.elapsedTime * 11 + n * Math.PI) * 0.6));
  });
}

function elegirPisos(n) {
  pisos = n;
  piso2.visible = n === 2;
  escalones.forEach((e) => (e.visible = n === 2));
  techo.position.y = n === 2 ? 2 : 0;
  marcas.rain.position.y = n === 2 ? 5.9 : 3.9;
  document.getElementById('piso1').setAttribute('aria-pressed', n === 1);
  document.getElementById('piso2').setAttribute('aria-pressed', n === 2);
  avisadas = null;
  reiniciarPersonas();
}
document.getElementById('piso1').addEventListener('click', () => elegirPisos(1));
document.getElementById('piso2').addEventListener('click', () => elegirPisos(2));

// ---------- Detalles de la casa ----------
const vidrio = new THREE.MeshStandardMaterial({ color: 0x8db6cc, metalness: 0.6, roughness: 0.08, emissive: 0xffc46b, emissiveIntensity: 0.05 });
// Todos los vidrios de la casa reflejan y se encienden de noche o con tormenta.
casa.traverse((o) => {
  if (o.isMesh && o.material.color.getHex() === 0x8fbcd4) o.material = vidrio;
});
const ladrillo = await foto('red_brick', textura((g) => {
  g.fillStyle = '#b9ab98';
  g.fillRect(0, 0, 256, 256);
  for (let f = 0; f < 8; f++) {
    for (let c = -1; c < 5; c++) {
      g.fillStyle = ['#8f7b6a', '#9d8876', '#84705f'][(f + c + 9) % 3];
      g.fillRect(c * 64 + (f % 2) * 32 + 2, f * 32 + 2, 60, 28);
    }
  }
}, 3, 0.5));
const fachada = new THREE.Group(); // se oculta al ver el interior
casa.add(fachada);
const pieza = (w, h, d, color, x, y, z, padre = fachada) => caja(w, h, d, color, x, y, z, padre);
for (const [w, d, x, z] of [[3.14, 0.1, 0, 1.73], [3.14, 0.1, 0, -1.73], [0.1, 3.36, -1.53, 0]]) {
  vestir(pieza(w, 0.34, d, 0xffffff, x, 0.17, z), ladrillo); // zócalo de ladrillo
}
pieza(0.14, 1.32, 0.08, 0x5a3d28, 1.54, 0.66, -1.19); // marco de la puerta
pieza(0.14, 1.32, 0.08, 0x5a3d28, 1.54, 0.66, -0.41);
pieza(0.14, 0.08, 0.86, 0x5a3d28, 1.54, 1.3, -0.8);
pieza(0.55, 0.12, 1.1, 0xa9a49a, 1.8, 0.06, -0.8); // grada
pieza(0.75, 0.09, 1.3, 0xa8462f, 1.82, 1.56, -0.8).rotation.z = -0.22; // alero
pieza(0.14, 0.07, 1.05, 0xd8cfc0, 1.55, 0.95, 0.7); // alféizar
pieza(0.9, 0.07, 0.16, 0xd8cfc0, -0.6, 0.95, 1.76);
for (const z of [-1.99, 1.99]) pieza(0.1, 0.09, 0.1, 0xd9d9d9, 0, 2.17, z).scale.set(33, 1, 1); // canaletas
pieza(0.07, 2.1, 0.07, 0xd9d9d9, 1.5, 1.08, 1.74); // bajante
pieza(0.1, 0.16, 0.1, 0x2b2b2b, 1.55, 1.25, -0.2); // farol
const farol = new THREE.PointLight(0xffc46b, 0, 5);
farol.position.set(1.75, 1.2, -0.2);
fachada.add(farol);
for (const x of [-1.05, -0.15]) {
  pieza(0.3, 0.2, 0.18, 0xa4553c, x, 0.44, 1.85);
  for (let i = 0; i < 5; i++) {
    const flor = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: [0xd6456b, 0xf2c31b, 0x4d7d3c][i % 3] }));
    flor.position.set(x - 0.1 + i * 0.05, 0.57 + (i % 2) * 0.04, 1.85);
    fachada.add(flor);
  }
}
const fachadaAlta = new THREE.Group();
piso2.add(fachadaAlta);
for (const x of [-0.7, 0.7]) {
  for (const lado of [-0.5, 0.5]) pieza(0.2, 0.84, 0.05, 0x3f6b5a, x + lado, 3.25, 1.74, fachadaAlta); // contraventanas
}
pieza(3.1, 0.14, 0.12, 0xd8cfc0, 0, 2.23, 1.73, fachadaAlta); // moldura
// Camino y cerca.
for (let i = 0; i < 6; i++) caja(0.34, 0.03, 0.5, 0xb9b3a6, 1.95 + (i % 2) * 0.06, 0.02, -0.8 + i * 0.95);
for (let x = -3.2; x <= 1; x += 0.42) caja(0.09, 0.55, 0.06, 0xe8e2d5, x, 0.27, 3.6);
caja(4.3, 0.07, 0.04, 0xe8e2d5, -1.1, 0.4, 3.6);

// ---------- Persona fuera de casa, con celular ----------
const movil = { ...persona(0x5b4b8a, 1.1), inicio: [2.9, 0.02, 4.9], i: 0, camino: null, tramo: 0, fuera: true };
const celular = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.03), new THREE.MeshStandardMaterial({ color: 0x111418, emissive: 0x000000 }));
celular.position.set(0.19, 0.78, 0.17);
celular.rotation.x = -0.5;
movil.g.add(celular);
movil.brazoDer.visible = false; // ese brazo sostiene el celular
caja(0.06, 0.06, 0.24, 0xe0ac86, 0.19, 0.72, 0.08, movil.g); // brazo
const rotulo = document.createElement('canvas');
rotulo.width = 320;
rotulo.height = 72;
const tinta = rotulo.getContext('2d');
tinta.fillStyle = '#ffffff';
tinta.beginPath();
tinta.roundRect(0, 0, 320, 72, 20);
tinta.fill();
tinta.fillStyle = '#14261f';
tinta.font = 'bold 30px system-ui';
tinta.textAlign = 'center';
tinta.fillText('📱 Fuera de casa', 160, 47);
const mapaRotulo = new THREE.CanvasTexture(rotulo);
mapaRotulo.colorSpace = THREE.SRGBColorSpace;
const etiqueta = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapaRotulo, depthTest: false }));
etiqueta.scale.set(1.6, 0.36, 1);
etiqueta.position.y = 1.65;
movil.g.add(etiqueta);
const aviso_celular = document.getElementById('celular');

// ---------- Alarma ----------
// Regla de DEMOSTRACIÓN: alguno de los sensores clave del escenario en "alto".
const aviso = document.getElementById('alarma');
let audio = null;
let conSonido = true;
let sonando = false;
let timbre = null;

function prepararAudio() {
  audio ??= new AudioContext();
  audio.resume();
}
function pitido() {
  if (!conSonido || !audio) return;
  const osc = audio.createOscillator();
  const vol = audio.createGain();
  const t = audio.currentTime;
  osc.type = 'square';
  osc.frequency.setValueAtTime(650, t);
  osc.frequency.linearRampToValueAtTime(1100, t + 0.35);
  vol.gain.setValueAtTime(0.08, t);
  vol.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  osc.connect(vol).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.45);
}
function revisarAlarma() {
  const causas = ESCENARIOS[escenario].alarma.filter((t) => nivel(t, valores[t]) === 'alto');
  const activa = causas.length > 0;
  if (activa) {
    const causa = causas.map((t) => SENSORES[t].nombre.toLowerCase()).join(', ');
    const texto = escenario === 'quebrada' && valores.water_level >= 100 && todosASalvo !== null ? 'El agua está entrando a la casa'
      : escenario === 'ladera' && deslizado > 0.15 ? 'La tierra se está deslizando'
        : 'Sal de la casa y ve a un lugar seguro';
    aviso.textContent = `🚨 ALARMA · ${texto} (${causa})`;
  }
  aviso.hidden = !activa;
  aviso_celular.hidden = !activa;
  celular.material.emissive.setHex(activa ? 0xff3b2a : 0x000000);
  if (activa === sonando) return;
  sonando = activa;
  clearInterval(timbre);
  if (activa) {
    pitido();
    timbre = setInterval(pitido, 600);
  }
}

document.getElementById('sonido').addEventListener('click', (e) => {
  prepararAudio();
  conSonido = !conSonido;
  e.target.setAttribute('aria-pressed', conSonido);
  e.target.textContent = conSonido ? '🔊 Sonido activado' : '🔇 Sonido apagado';
});
addEventListener('pointerdown', prepararAudio); // el navegador solo deja sonar tras un clic

document.getElementById('interior').addEventListener('click', (e) => {
  const dentro = e.target.getAttribute('aria-pressed') !== 'true';
  e.target.setAttribute('aria-pressed', dentro);
  e.target.textContent = dentro ? 'Ver exterior' : 'Ver interior';
  techo.visible = !dentro;
  fachada.visible = fachadaAlta.visible = !dentro;
  for (const pared of [paredFrente, paredRio, paredesAltas.frente, paredesAltas.rio]) {
    pared.material.transparent = dentro;
    pared.material.opacity = dentro ? 0.18 : 1;
    pared.material.needsUpdate = true;
    pared.castShadow = !dentro;
  }
  camara.position.set(...(dentro ? [6, 7, 8.5] : ESCENARIOS[escenario].camara));
  controles.target.set(dentro ? -0.5 : 0, 1, 0);
});

// ---------- Tormenta ----------
const CALMA = { water_level: 20, rain: 2, soil_moisture: 30, inclination: 0.1, crack: 0.4 };
let inicioTormenta = null;

function etapa(s) {
  if (s < 10) return 'Empieza a llover fuerte';
  if (s >= 60) return 'Fin de la simulación';
  if (escenario === 'quebrada') {
    if (valores.water_level < 75) return 'La quebrada sube';
    return valores.water_level < 100 ? 'Alarma antes del desastre' : 'La casa se inunda';
  }
  if (valores.soil_moisture < 80) return 'El suelo se está mojando';
  return valores.soil_moisture < 86 ? 'Alarma antes del desastre' : 'La ladera se desliza';
}
function avanzarTormenta() {
  if (inicioTormenta === null) return;
  const s = (performance.now() - inicioTormenta) / 1000;
  const nuevos = { ...CALMA };
  for (const [tipo, desde, hasta, fin] of ESCENARIOS[escenario].guion) {
    if (s <= desde) continue;
    const avance = Math.min((s - desde) / (hasta - desde), 1);
    nuevos[tipo] += (fin - nuevos[tipo]) * avance;
  }
  Object.assign(valores, nuevos);
  for (const [tipo, f] of Object.entries(filas)) f.control.value = valores[tipo];
  pintar();
  estado.textContent = `⛈️ Simulación · ${etapa(s)}`;
  if (s >= 60) inicioTormenta = null;
}
setInterval(avanzarTormenta, 200);
document.getElementById('tormenta').addEventListener('click', () => {
  prepararAudio();
  modo(false);
  deslizado = 0;
  avisadas = null;
  reiniciarPersonas();
  inicioTormenta = performance.now();
});

// ---------- Lecturas en vivo ----------
let enVivo = true;
const estado = document.getElementById('estado');

async function leer() {
  if (!enVivo) return;
  try {
    const casaLeida = escenario;
    const respuesta = await fetch(`/api/lecturas?punto=${ESCENARIOS[casaLeida].punto}`, { cache: 'no-store' });
    if (!respuesta.ok) {
      if (enVivo) estado.textContent = '⚠️ No hay conexión con Monitoreo. Enciende Docker.';
      return;
    }
    const { readings } = await respuesta.json();
    if (!enVivo || casaLeida !== escenario) return;
    const vistos = new Set();
    for (const { type, value } of readings) { // vienen de la más nueva a la más antigua
      if (!SENSORES[type] || vistos.has(type)) continue;
      vistos.add(type);
      valores[type] = type === 'water_level' ? (value / DESBORDE_METROS) * 100 : Math.abs(value);
    }
    const ultima = readings[0] && new Date(readings[0].timestamp);
    const vieja = !ultima || Date.now() - ultima > 15000;
    estado.textContent = vieja
      ? '⚠️ No llegan lecturas nuevas. ¿Está encendido el simulador?'
      : `🟢 En vivo · última lectura ${ultima.toLocaleTimeString('es-EC')}`;
    pintar();
  } catch {
    if (enVivo) estado.textContent = '⚠️ La maqueta está apagada: ejecuta npm start.';
  }
}

function modo(vivo) {
  enVivo = vivo;
  inicioTormenta = null;
  document.getElementById('vivo').setAttribute('aria-pressed', vivo);
  document.getElementById('probar').setAttribute('aria-pressed', !vivo);
  for (const [tipo, f] of Object.entries(filas)) {
    f.control.hidden = vivo;
    f.control.value = valores[tipo];
  }
  estado.textContent = vivo ? 'Conectando…' : '✋ Prueba a mano: no son lecturas reales';
  leer();
}
document.getElementById('vivo').addEventListener('click', () => modo(true));
document.getElementById('probar').addEventListener('click', () => modo(false));

// ---------- Animación ----------
const colorSeco = new THREE.Color().setRGB(0.95, 1.55, 0.85); // aviva el verde de la foto
const colorMojado = new THREE.Color().setRGB(0.45, 0.7, 0.5);
const reloj = new THREE.Clock();

const barrio = crearBarrio({ escena, yeso, tejas });
const interior = crearInterior({ casa, piso2 });
const vecinos = crearVecinos({ escena, camara, lienzo, casa, casas: barrio.casas, punto, persona, principal: () => ESCENARIOS[escenario] });
const ambiente = crearAmbiente({ escena, agua, fondo, relleno3, ladera, suelo, desborde, sirena, arbol });

sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.06; // evita las rayas oscuras en el terreno

function cuadro() {
  const dt = Math.min(reloj.getDelta(), 0.05);
  const suave = 1 - Math.exp(-3 * dt);
  for (const tipo in valores) mostrados[tipo] += (valores[tipo] - mostrados[tipo]) * suave;

  const alto = Math.max(0.05, 1.6 * Math.min(mostrados.water_level, 100) / 100);
  // En la demostración el agua espera unos segundos tras la alarma, para que se vea la salida.
  const margen = todosASalvo === null ? 0 : Math.min(Math.max((reloj.elapsedTime - todosASalvo - 1) / 3, 0), 1);
  const inundacion = (Math.max(0, Math.min(mostrados.water_level, 130) - 100) / 30) * 0.9 * margen;
  desborde.scale.y = Math.max(inundacion, 0.001);
  desborde.position.y = inundacion / 2;
  agua.scale.y = alto;
  agua.position.y = -1.6 + alto / 2;
  desborde.visible = inundacion > 0.01;
  suelo.material.color.lerpColors(colorSeco, colorMojado, Math.min(mostrados.soil_moisture / 100, 1));
  // La casa se inclina por lo que mide el sensor y, además, cuando la tierra la empuja.
  casa.rotation.z = -THREE.MathUtils.degToRad(Math.max(Math.min(mostrados.inclination, 5) * 2.5, deslizado * 9, inundacion * 7));
  dibujarFisura(mostrados.crack);
  moverTierra(dt);
  moverPersonas(dt);
  if (sonando) revisarAlarma();

  const cantidad = Math.round((GOTAS * Math.min(mostrados.rain, 40)) / 40);
  geometriaLluvia.setDrawRange(0, cantidad * 2);
  for (let i = 0; i < cantidad; i++) {
    const k = i * 6;
    let y = posiciones[k + 1] - 14 * dt;
    if (y < 0) y += 9;
    posiciones[k + 1] = y;
    posiciones[k + 4] = y + 0.38;
  }
  geometriaLluvia.attributes.position.needsUpdate = true;

  const destello = sonando && Math.floor(reloj.elapsedTime * 4) % 2 === 0;
  luzSirena.intensity = destello ? 14 : 0;
  sirena.material.emissive.setHex(destello ? 0xff2a1a : 0x000000);

  const tormenta = Math.min(mostrados.rain / 30, 1);
  if (tormenta > 0.7 && Math.random() < dt * 0.25) rayo = 1;
  rayo = Math.max(rayo - dt * 5, 0);
  escena.background.lerpColors(CIELO_CLARO, CIELO_TORMENTA, tormenta);
  escena.fog.color.copy(escena.background);
  sol.intensity = 2.1 - tormenta * 1.4 + rayo * 3;
  relleno.intensity = 0.9 - tormenta * 0.3 + rayo * 1.5;
  escena.environmentIntensity = 0.3 - tormenta * 0.1;
  farol.intensity = tormenta > 0.3 ? 5 : 0;
  vidrio.emissiveIntensity = tormenta > 0.3 ? 0.55 : 0.05;
  const turbio = Math.min(Math.max((mostrados.water_level - 30) / 60, 0), 1);
  agua.material.color.lerpColors(AGUA_CLARA, AGUA_TURBIA, turbio);
  desborde.material.color.copy(agua.material.color).lerp(AZUL_INUNDACION, 0.65);
  ondas.offset.y -= dt * (0.08 + turbio * 0.35);
  ondas.offset.x = Math.sin(reloj.elapsedTime * 0.8) * 0.03;
  ondasLejos.offset.copy(ondas.offset);

  ambiente(dt, { tormenta, rayo, destello });
  barrio(dt, { lluviaMm: mostrados.rain, tormenta, inundacion });
  interior(dt, { inundacion, dosPisos: pisos === 2 });
  const vecinosListos = vecinos(dt, { sonando, inundacion, deslizado, escenario, pisos, fisura: mostrados.crack });
  // El agua y la tierra esperan a que las familias avisadas lleguen (con un máximo, por si acaso).
  if (!sonando || avisadas === null) todosASalvo = null;
  else if ((vecinosListos && habitantes().every((p) => p.camino && p.tramo === p.camino.length)) || reloj.elapsedTime - avisadas > 40) todosASalvo ??= reloj.elapsedTime;

  controles.update();
  renderer.render(escena, camara);
}

function ajustar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camara.aspect = innerWidth / innerHeight;
  // Deja libre el espacio del panel.
  if (innerWidth > 640) camara.setViewOffset(innerWidth, innerHeight, -150, 0, innerWidth, innerHeight);
  else camara.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.18, innerWidth, innerHeight);
  camara.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();
pintar();
leer();
setInterval(leer, 2000);

// ---------- Enviar al sistema ----------
let enviando = true; // lo que se mueve a mano llega solo al sistema
const envio = document.getElementById('envio');
async function enviar() {
  if (!enviando) return;
  // En vivo no se envía: se devolvería al sistema lo que acaba de llegar de él.
  if (enVivo) {
    envio.textContent = 'Lo que muevas en "Probar a mano" o la tormenta se envía solo.';
    return;
  }
  // El sistema recibe el agua en metros, como la envía el simulador.
  // Cada casa lleva solo los sensores que necesita según su riesgo.
  const datos = Object.fromEntries(ESCENARIOS[escenario].sensores.map((tipo) =>
    [tipo, tipo === 'water_level' ? (valores[tipo] / 100) * DESBORDE_METROS : valores[tipo]]));
  // Las vecinas con Centinela están en la misma zona: miden casi lo mismo y envían con su propio punto.
  const casasQueEnvian = [[ESCENARIOS[escenario].punto, 1], ['demo-point-3', 0.92], ['demo-point-4', 1.06]];
  try {
    const enviadas = await Promise.all(casasQueEnvian.map(async ([punto, factor]) => {
      const lecturas = Object.fromEntries(Object.entries(datos).map(([tipo, v]) => [tipo, Math.round(v * factor * 100) / 100]));
      const respuesta = await fetch('/api/enviar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ punto, ...lecturas }) });
      if (!respuesta.ok) throw new Error(respuesta.status);
      return (await respuesta.json()).sent;
    }));
    envio.textContent = `📡 ${enviadas.reduce((a, b) => a + b, 0)} lecturas de ${enviadas.length} casas · ${new Date().toLocaleTimeString('es-EC')}`;
  } catch {
    envio.textContent = '⚠️ No se pudo enviar. Revisa Docker y reinicia la maqueta (npm start).';
  }
}
setInterval(enviar, 2000);
// Al mover un sensor se envía enseguida, sin esperar los 2 segundos.
let pronto = null;
for (const { control } of Object.values(filas)) {
  control.addEventListener('input', () => {
    clearTimeout(pronto);
    pronto = setTimeout(enviar, 300);
  });
}
document.getElementById('enviar').addEventListener('click', (e) => {
  enviando = !enviando;
  e.target.setAttribute('aria-pressed', enviando);
  e.target.textContent = enviando ? '📡 Envío automático' : '📡 Envío apagado';
  envio.textContent = enviando ? 'Conectando…' : '';
  enviar();
});
elegirEscenario('quebrada');
renderer.setAnimationLoop(cuadro);

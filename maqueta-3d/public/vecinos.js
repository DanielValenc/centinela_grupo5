// El barrio con y sin Centinela: escudos, vecinos, zona segura y ficha de cada casa.
// Los dueños y sensores de las casas vecinas son de ejemplo; solo la casa principal envía datos.
import * as THREE from 'three';
import { LOTES } from './barrio.js';
import { crearDanos } from './danos.js';

// Índice de la casa en LOTES: dueño y si tiene el servicio.
const VECINOS = [
  { nombre: 'Lucía', centinela: true },
  { nombre: 'Pedro', centinela: false },
  { nombre: 'Rosa', centinela: true },
  { nombre: 'Jorge', centinela: false },
  { nombre: 'Elena', centinela: false },
  { nombre: 'Luis', centinela: false },
  { nombre: 'Marta', centinela: false },
  { nombre: 'Diego', centinela: false },
  { nombre: 'Sofía', centinela: false },
];
const PUNTOS = { Lucía: 'demo-point-3', Rosa: 'demo-point-4' };
const CON_GENTE = 7; // las de las dos orillas; las dos últimas están detrás de la loma y no se inundan
const SIN_SERVICIO = VECINOS.slice(0, CON_GENTE).flatMap((v, i) => (v.centinela ? [] : [i]));
// En la ladera la tierra llega primero a las casas de este lado y después a las del otro lado del camino.
const alcanza = (i, enQuebrada, deslizado) => enQuebrada || deslizado > (LOTES[i][0] > 3 ? 0.8 : 0.35);

function cartel(ancho, alto, dibujar) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  dibujar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const escudo = (color) => cartel(128, 140, (g) => {
  g.beginPath();
  g.moveTo(64, 6);
  g.lineTo(120, 28);
  g.quadraticCurveTo(116, 106, 64, 134);
  g.quadraticCurveTo(12, 106, 8, 28);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = '#ffffff';
  g.stroke();
  g.fillStyle = '#ffffff';
  g.font = 'bold 72px system-ui';
  g.textAlign = 'center';
  g.fillText('C', 64, 92);
});
const letrero = (texto, fondo, ancho = 360) => cartel(ancho, 80, (g) => {
  g.fillStyle = fondo;
  g.beginPath();
  g.roundRect(0, 0, ancho, 80, 20);
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = 'bold 36px system-ui';
  g.textAlign = 'center';
  g.fillText(texto, ancho / 2, 52);
});
function sprite(mapa, w, h) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, depthTest: false }));
  s.scale.set(w, h, 1);
  return s;
}

export function crearVecinos({ escena, camara, lienzo, casa, casas, punto, persona, principal }) {
  // ---------- Escudos ----------
  const VERDE = escudo('#1f7a4d');
  const ROJO = escudo('#c62828');
  const escudos = [];
  const poner = (padre, y) => {
    const s = sprite(VERDE, 0.9, 1);
    s.position.set(0, y, 0);
    padre.add(s);
    escudos.push(s);
    return s;
  };
  const escudoPrincipal = poner(casa, 4.6);
  VECINOS.forEach((v, i) => {
    if (v.centinela) poner(casas[i], LOTES[i][5] + LOTES[i][3] * 0.3 + 0.9);
  });

  // ---------- Familias vecinas ----------
  const danos = crearDanos({ casas, centinela: VECINOS.flatMap((v, i) => (v.centinela ? [i] : [])) });
  const gente = [];
  const salidas = [];
  for (let i = 0; i < CON_GENTE; i++) {
    const [x, z, , ancho, fondo, alto] = LOTES[i];
    if (VECINOS[i].centinela) {
      const s = sprite(letrero('📱 ¡Salgan ya!', '#1f7a4d', 340), 2, 0.47);
      s.position.set(0, alto + ancho * 0.3 + 1.9, 0);
      s.visible = false;
      casas[i].add(s);
      salidas.push({ s, casa: i });
    }
    for (let n = 0; n < (VECINOS[i].centinela ? 3 : 2); n++) {
      const p = persona([0x2f6fdb, 0xd6456b, 0xf2a71b, 0x2a9d8f][(i + n) % 4], n ? 0.7 : 0.95, n ? { pelo: 0x7a4a24 } : {});
      const vecino = { ...p, casa: i, n, con: VECINOS[i].centinela, inicio: [x + (x > 4 ? -1 : 1) * (ancho / 2 + 0.35), 0, z - fondo / 4 + n * 0.55], techo: [0, alto + ancho * 0.3, (n - 0.5) * 1.1], camino: null, tramo: 0 };
      p.g.visible = false;
      gente.push(vecino);
    }
  }
  const ayudas = SIN_SERVICIO.map((i) => {
    const s = sprite(letrero('🆘 ¡Ayuda!', '#c62828', 260), 1.7, 0.52);
    s.position.set(0, LOTES[i][5] + LOTES[i][3] * 0.3 + 1.7, 0);
    s.visible = false;
    casas[i].add(s);
    return { s, casa: i };
  });

  // ---------- Zona segura ----------
  punto.children.forEach((hijo) => (hijo.visible = false));
  const zona = new THREE.Group();
  punto.add(zona);
  const pieza = (geometria, color, x, y, z, padre = zona) => {
    const m = new THREE.Mesh(geometria, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  pieza(new THREE.BoxGeometry(2.7, 0.08, 3.4), 0x2e8b57, 0.05, -0.04, 0.2);
  // Albergue techado. El techo es un poco transparente para que se vea quién ya llegó.
  for (const z of [-1.4, 1.8]) for (const x of [-1.2, 1.3]) pieza(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8), 0xffffff, x, 0.95, z);
  for (const lado of [-1, 1]) {
    const faldon = pieza(new THREE.BoxGeometry(1.55, 0.1, 3.6), 0xb4533c, 0.05 + lado * 0.7, 2.13, 0.2);
    faldon.rotation.z = -lado * 0.33;
    faldon.material.transparent = true;
    faldon.material.opacity = 0.6;
  }
  const rotulo = sprite(letrero('✅ ZONA SEGURA', '#1f7a4d', 420), 2.9, 0.55);
  rotulo.position.set(0, 3, -0.4);
  zona.add(rotulo);
  // Terraza de piedra para que la zona no quede inclinada en la loma.
  const terraza = pieza(new THREE.BoxGeometry(2.7, 2.45, 3.4), 0x8a8175, -6.55, 1.19, -3.0, escena);

  // ---------- Ficha de cada casa ----------
  const ficha = document.createElement('div');
  ficha.style.cssText = 'position:fixed;right:16px;top:110px;width:250px;background:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 8px 24px rgba(0,0,0,.25);font:14px system-ui;color:#14261f;z-index:5';
  ficha.hidden = true;
  document.body.append(ficha);
  const nombres = { water_level: 'Nivel de agua', rain: 'Lluvia', soil_moisture: 'Humedad del suelo', inclination: 'Inclinación', crack: 'Fisura' };
  let abierta = null;
  function pintar() {
    if (abierta === null) return;
    const actual = principal();
    const propia = abierta === -1;
    const { nombre, centinela } = propia ? { nombre: actual.dueno, centinela: true } : VECINOS[abierta];
    const sensores = !centinela ? [] : propia ? actual.sensores : actual.sensores;
    ficha.innerHTML = `<button style="float:right;border:0;background:none;font-size:18px;cursor:pointer">✕</button>
      <strong style="font-size:16px">Casa de ${nombre}</strong>
      <p style="margin:6px 0;color:${centinela ? '#1f7a4d' : '#c62828'};font-weight:600">${centinela ? '🛡️ Con Centinela' : 'Sin Centinela'}</p>
      ${centinela ? `<ul style="margin:0;padding-left:18px">${sensores.map((t) => `<li>${nombres[t]}</li>`).join('')}</ul>` : '<p style="margin:0">No tiene sensores: nadie le avisa del peligro.</p>'}
      ${centinela ? `<p style="margin:8px 0 0;font-size:12px;color:#5b6b64">Envía como ${propia ? actual.punto : PUNTOS[nombre]}.${propia ? '' : ' Datos simulados.'}</p>` : ''}`;
    ficha.querySelector('button').onclick = () => { ficha.hidden = true; abierta = null; };
    ficha.hidden = false;
  }
  const rayo = new THREE.Raycaster();
  let desde = null;
  lienzo.addEventListener('pointerdown', (e) => (desde = [e.clientX, e.clientY]));
  lienzo.addEventListener('pointerup', (e) => {
    if (!desde || Math.hypot(e.clientX - desde[0], e.clientY - desde[1]) > 5) return; // estaba girando la vista
    const caja = lienzo.getBoundingClientRect();
    rayo.setFromCamera({ x: ((e.clientX - caja.left) / caja.width) * 2 - 1, y: -((e.clientY - caja.top) / caja.height) * 2 + 1 }, camara);
    const lista = [casa, ...casas];
    const golpe = rayo.intersectObjects(lista, true).find((g) => !g.object.isSprite);
    let objeto = golpe?.object;
    while (objeto && !lista.includes(objeto)) objeto = objeto.parent;
    if (!objeto) return;
    abierta = objeto === casa ? -1 : casas.indexOf(objeto);
    pintar();
  });
  const marcador = document.createElement('p');
  marcador.style.cssText = 'margin:8px 0;font:600 13px system-ui';
  document.getElementById('personas').after(marcador);

  let tiempo = 0;
  let desdeAlarma = null;
  let casaAntes = '';
  return function actualizar(dt, { sonando, inundacion, deslizado, escenario, pisos, fisura }) {
    tiempo += dt;
    const enQuebrada = escenario === 'quebrada';
    terraza.visible = enQuebrada;
    escudoPrincipal.position.y = pisos === 2 ? 6.6 : 4.6;
    for (const s of escudos) s.material.map = sonando && Math.floor(tiempo * 3) % 2 === 0 ? ROJO : VERDE;
    if (casaAntes !== escenario) { casaAntes = escenario; desdeAlarma = null; pintar(); }
    if (!sonando) desdeAlarma = null;
    else desdeAlarma ??= tiempo;
    // Sin Centinela nadie avisa: se enteran cuando el peligro ya está encima.
    const atrapados = enQuebrada ? inundacion > 0.25 : deslizado > 0.35;
    const base = enQuebrada ? [-6.6, 2.47, -3.2] : [19.5, 0.02, 2.6];
    let salvo = 0;
    gente.forEach((p, i) => {
      const brazos = [p.piernas[2], p.piernas[3]];
      if (!p.con) {
        p.g.visible = atrapados && alcanza(p.casa, enQuebrada, deslizado);
        if (!p.g.visible) return;
        casas[p.casa].add(p.g);
        p.g.position.set(...p.techo);
        brazos.forEach((b, n) => { b.rotation.set(0, 0, (n ? -1 : 1) * (2.5 + Math.sin(tiempo * 7 + i) * 0.4)); });
        return;
      }
      if (desdeAlarma === null) {
        p.g.visible = false;
        p.camino = null;
        p.largo = undefined;
        p.tramo = 0;
        return;
      }
      if (!p.camino) {
        p.g.position.set(...p.inicio);
        p.camino = [
          ...(enQuebrada ? [[1.9, 0, p.inicio[2]], [1.9, 0, -3.2], [-3.4, 0, -3.2]] : [[2.8, 0, p.inicio[2]], [3.6, 0, 2.6], [8, 0, 2.6]]),
          [base[0] + 0.35 + (i % 4) * 0.25 - 0.3, base[1], base[2] + 1.2 + p.n * 0.3],
        ];
      }
      p.g.visible = true;
      // Quien vive más lejos camina más rápido, para que todos lleguen a tiempo.
      p.largo ??= p.camino.reduce((t, q, n) => t + new THREE.Vector3(...q).distanceTo(new THREE.Vector3(...(n ? p.camino[n - 1] : p.inicio))), 0);
      const meta = p.camino[p.tramo];
      if (!meta) {
        salvo += 1;
        p.piernas.forEach((m) => (m.rotation.x = 0));
        return;
      }
      if (tiempo - desdeAlarma < 1 + p.n * 0.5) return;
      const paso = new THREE.Vector3(...meta).sub(p.g.position);
      const avance = Math.max(3, p.largo / 7) * dt;
      if (paso.length() <= avance) {
        p.g.position.set(...meta);
        p.tramo += 1;
        return;
      }
      p.g.rotation.y = Math.atan2(paso.x, paso.z);
      p.g.position.add(paso.setLength(avance));
      p.piernas.forEach((m, n) => (m.rotation.x = Math.sin(tiempo * 11 + n * Math.PI) * 0.6));
    });
    ayudas.forEach(({ s, casa: i }) => (s.visible = atrapados && alcanza(i, enQuebrada, deslizado)));
    // El aviso queda sobre la casa mientras su familia todavía está saliendo.
    salidas.forEach(({ s, casa: i }) => (s.visible = desdeAlarma !== null && gente.some((p) => p.casa === i && p.tramo === 0)));
    danos({ enQuebrada, deslizado, inundacion, fisura, sonando, tiempo });
    const con = gente.filter((p) => p.con).length;
    marcador.textContent = desdeAlarma === null && !atrapados ? '' : `🛡️ Vecinos con Centinela a salvo: ${salvo} de ${con}${atrapados ? ` · 🆘 Sin Centinela: ${gente.filter((p) => !p.con && alcanza(p.casa, enQuebrada, deslizado)).length} atrapados` : ''}`;
    return salvo === con; // ¿ya llegaron todas las familias avisadas?
  };
}

// Lo que les pasa a las casas vecinas: grietas, inclinación y, en las de Centinela, sensores y luces.
import * as THREE from 'three';
import { LOTES } from './barrio.js';

function texturaGrieta() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = '#1d1410';
  g.lineCap = 'round';
  const rama = (x, y, angulo, pasos, grosor) => {
    for (let i = 0; i < pasos; i++) {
      const nx = x + Math.cos(angulo) * 17 + (azar() - 0.5) * 16;
      const ny = y + Math.sin(angulo) * 17 + (azar() - 0.5) * 16;
      g.lineWidth = Math.max(grosor * (1 - i / pasos), 1.5);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
      [x, y] = [nx, ny];
      if (i === 3 && grosor > 5) rama(x, y, angulo + (azar() > 0.5 ? 0.9 : -0.9), 5, grosor * 0.6);
    }
  };
  rama(40, 8, 1.15, 14, 9);
  rama(220, 30, 2.2, 10, 7);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearDanos({ casas, centinela }) {
  const mapa = texturaGrieta();
  const solido = (geometria, color, x, y, z, padre) => {
    const m = new THREE.Mesh(geometria, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    m.position.set(x, y, z);
    m.castShadow = true;
    padre.add(m);
    return m;
  };

  // Una grieta en cada pared de cada casa.
  const grietas = casas.map((casa, i) => {
    const [, , , ancho, fondo, alto] = LOTES[i];
    const material = new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    return [
      [ancho / 2 + 0.012, 0, Math.PI / 2, fondo],
      [-ancho / 2 - 0.012, 0, -Math.PI / 2, fondo],
      [0, fondo / 2 + 0.012, 0, ancho],
      [0, -fondo / 2 - 0.012, Math.PI, ancho],
    ].map(([x, z, giro, largo]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(largo * 0.95, alto * 0.95), material);
      m.position.set(x, alto / 2, z);
      m.rotation.y = giro;
      m.visible = false;
      casa.add(m);
      return m;
    });
  });

  // Sensores y luces en las casas que tienen el servicio.
  const equipos = centinela.map((i) => {
    const casa = casas[i];
    const [, , , ancho, fondo, alto] = LOTES[i];
    const cumbre = alto + ancho * 0.3;
    const luces = [];
    const led = (x, y, z, padre) => {
      const m = solido(new THREE.SphereGeometry(0.07, 10, 8), 0x22dd66, x, y, z, padre);
      m.material.emissive.set(0x22dd66);
      luces.push(m);
    };
    // Sensor de fisura en la pared y pluviómetro en el techo.
    solido(new THREE.BoxGeometry(0.14, 0.42, 0.3), 0xffffff, ancho / 2 + 0.09, 1.55, 0, casa);
    led(ancho / 2 + 0.19, 1.66, 0, casa);
    solido(new THREE.CylinderGeometry(0.17, 0.11, 0.34, 12), 0xd7dee3, 0, cumbre + 0.22, fondo / 4, casa);
    led(0, cumbre + 0.45, fondo / 4, casa);
    // Sirena con luz roja.
    const sirena = solido(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 12), 0x7a1f1f, 0, cumbre + 0.2, -fondo / 4, casa);
    const halo = new THREE.PointLight(0xff2a1a, 0, 5);
    halo.position.set(ancho / 2 + 0.5, alto, 0);
    casa.add(halo);
    // Según el lugar: nivel de agua junto a la quebrada; humedad e inclinación en la ladera.
    const quebrada = new THREE.Group();
    solido(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), 0xeeeeee, ancho / 2 + 0.7, 0.65, fondo / 2, quebrada);
    solido(new THREE.BoxGeometry(0.22, 0.2, 0.22), 0x1f6fb2, ancho / 2 + 0.7, 1.38, fondo / 2, quebrada);
    led(ancho / 2 + 0.7, 1.55, fondo / 2, quebrada);
    const ladera = new THREE.Group();
    solido(new THREE.CylinderGeometry(0.06, 0.04, 0.9, 8), 0x8a5a2b, ancho / 2 + 0.7, 0.45, -fondo / 2, ladera);
    led(ancho / 2 + 0.7, 0.98, -fondo / 2, ladera);
    solido(new THREE.BoxGeometry(0.3, 0.3, 0.14), 0xf2c31b, ancho / 2 + 0.1, 0.9, -fondo / 2 + 0.2, ladera);
    casa.add(quebrada, ladera);
    return { luces, sirena, halo, quebrada, ladera };
  });

  return function actualizar({ enQuebrada, deslizado, inundacion, fisura, sonando, tiempo }) {
    const parpadeo = Math.floor(tiempo * 4) % 2 === 0;
    casas.forEach((casa, i) => {
      const [x, , giro] = LOTES[i];
      // Cuánto la ha alcanzado el desastre, de 0 a 1.
      const golpe = enQuebrada
        ? x < -8 ? 0 : Math.min(inundacion / 0.8, 1)
        : Math.min(Math.max((deslizado - (x > 3 ? 0.6 : x < -8 ? 0.45 : 0.2)) / 0.35, 0), 1);
      const grados = (enQuebrada ? 5 : 8) + (i % 3) * 3;
      casa.rotation.z = -Math.sign(Math.cos(giro)) * golpe * THREE.MathUtils.degToRad(grados);
      const dano = Math.max(golpe, Math.min(Math.max((fisura - 1) / 7, 0), 1));
      for (const m of grietas[i]) {
        m.visible = dano > 0.03;
        m.material.opacity = 0.35 + 0.65 * dano;
      }
    });
    for (const e of equipos) {
      e.quebrada.visible = enQuebrada;
      e.ladera.visible = !enQuebrada;
      const color = sonando ? (parpadeo ? 0xff2a1a : 0x551008) : 0x22dd66;
      for (const m of e.luces) {
        m.material.color.set(color);
        m.material.emissive.set(color);
      }
      e.sirena.material.emissive.set(sonando && parpadeo ? 0xff2a1a : 0x000000);
      e.halo.intensity = sonando && parpadeo ? 9 : 0;
    }
  };
}

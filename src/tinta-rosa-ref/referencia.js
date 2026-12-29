import * as THREE from 'three';
import {cylinder, pivot, rounded, standard} from '../ted-neon/geometria.js';
import {arquitectura, cabina} from './arquitectura.js';
import {display, editorial, sign} from './pantallas.js';
import {archivo, estacion, juntas, lampara, lounge, planta, puf} from './muebles.js';

export const TINTA_ROSA_HOME = {
  mateo: [-7.36, -.98],
  'tr-cm': [-2.7, -.77],
  'tr-editor': [-10.5, 6.0],
  tadeo: [5.78, 6.34],
};

function materiales() {
  const matte = color => standard(color, .88);
  const glow = color => new THREE.MeshBasicMaterial({color, toneMapped: false});
  return {
    wood: matte('#77666c'), wall: matte('#41333e'), rose: matte('#a35770'),
    panel: matte('#b66a7b'), wine: standard('#501e35', .57), ink: standard('#242029', .48, .13),
    wire: standard('#967079', .43, .25), table: matte('#70354c'), raspberry: matte('#a54b69'),
    sofa: matte('#bb7c90'), meetingPink: matte('#cb849a'), blush: matte('#e3a8b4'), pot: matte('#c88f9d'),
    cream: standard('#f6ded9', .66), drawers: matte('#d8bbb9'), paper: matte('#fff0e8'),
    lounge: matte('#ebcbd0'), soil: matte('#422e31'),
    leaf: ['#45552c', '#66753d', '#7e8949'].map(matte),
    led: glow('#ffacbf'), warm: glow('#fff0e7'),
  };
}

export function montarTintaRosa(floor, makeAgendaGroup, fabric) {
  const floorY = .30;
  const g = pivot(floor, 0, floorY, 0);
  g.name = '04 Tinta Rosa';
  const m = materiales();
  for (const material of [m.raspberry, m.lounge, m.sofa, m.blush, m.meetingPink]) {
    material.bumpMap = fabric.bumpMap;
    material.bumpScale = .014;
  }
  const rail = arquitectura(g, m);
  sign(g, m);

  rounded(g, m.ink, -5.2, .34, -8.23, 12.32, .68, .94, .065);
  rounded(g, m.wall, -5.2, .68, -8.23, 12.34, .08, .96, .039);
  for (let i = 0; i < 6; i++) {
    const x = -10.24 + i * 2.01;
    rounded(g, m.wall, x, .31, -7.747, 1.96, .51, .046, .025);
    const target = i === 2 ? makeAgendaGroup(g, 'tr-cm') : g;
    display(target, m.ink, editorial(i), x, 2.52, -8.49, 1.84, 1.36);
  }
  const speakerTrim = standard('#86616e', .52, .18);
  for (const x of [-9.29, -5.28, -1.3]) {
    rounded(g, m.ink, x, .958, -8.06, .58, .46, .44, .052);
    const rim = cylinder(g, speakerTrim, x, .962, -7.838, .142, .021);
    rim.rotation.x = Math.PI / 2;
    const cone = cylinder(g, m.wall, x, .962, -7.822, .112, .018);
    cone.rotation.x = Math.PI / 2;
  }

  const seats = juntas(g, m, floorY);
  lampara(g, m, -11.86, -1.12);
  cabina(g, m);
  const screens = [editorial(1, true), editorial(4, true)];
  estacion(g, m, screens, 6.65, -6.17, 'mateo', floorY, makeAgendaGroup, true);
  // Keep the drawer fronts below the cabin's top rail along the floor camera's sightline.
  archivo(g, m, 9.29, -5.67, 'mateo');

  seats.push(estacion(g, m, screens, -9.08, 2.55, 'tr-editor', floorY, makeAgendaGroup));
  archivo(g, m, -11.45, 2.51, 'tr-editor');
  archivo(g, m, -6.71, 2.51, 'tr-cm');
  puf(g, m, -8.67, 7.43);

  seats.push(estacion(g, m, screens, 7.30, 3.5, 'tadeo', floorY, makeAgendaGroup));
  archivo(g, m, 9.70, 3.5, 'tadeo');
  rounded(g, m.ink, 4.28, .065, 1.44, .95, .13, .52, .06);
  rounded(g, m.ink, 4.28, .56, 1.44, .12, 1.05, .14);
  display(g, m.ink, editorial(0, true), 4.28, 1.88, 1.44, 2.54, 1.69);

  lounge(g, m);
  lampara(g, m, 2.11, 6.03);
  for (const [x, z, size] of [[-11.83, -7.57, 1.06], [-11.9, 1.05, .96], [11.84, -7.39, 1.15], [11.66, 7.57, 1.24]]) {
    planta(g, m, x, z, size);
  }
  planta(g, m, 11.58, 3.12, 1.11, true);

  const fills = [[-6, -3.65, 56], [6.8, -5.45, 49], [-8.7, 3.1, 42], [-1.65, 5.8, 47], [7.6, 3.8, 47]]
    .map(([x, z, intensity]) => {
      const light = new THREE.SpotLight('#ffe3dc', intensity, 4.4, 1.05, .75, 2);
      light.position.set(x, 3.72, z);
      light.target.position.set(x, .05, z);
      g.add(light, light.target);
      return [light, intensity];
    });
  const pinkWash = new THREE.PointLight('#ff799f', 7, 2.7, 2);
  pinkWash.position.set(5.23, 3.53, -8.18);
  g.add(pinkWash);
  const surfaces = Object.values(m).flat().filter(material => material.isMeshStandardMaterial);
  function setLighting({sun, ambient, exposure}) {
    const boost = THREE.MathUtils.clamp(1.04 / exposure - .34 * sun - .30 * ambient, .24, 1);
    for (const material of surfaces) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = boost * .39 * (material === m.wood ? .48 : 1);
    }
    for (const [light, base] of fills) light.intensity = base * (.64 + boost * .46);
  }
  return {seats, setLighting, rail};
}

import * as THREE from 'three';
import {pivot, standard} from '../ted-neon/geometria.js';
import {planta} from '../tinta-rosa-ref/muebles.js';
import {architecture, cabin} from './arquitectura.js';
import {library, lounge, meeting, workstations} from './muebles.js';
import {finance, monitor, signage} from './pantallas.js';

export const JURIDICO_HOME = {julian: [3.95, .88], ines: [-1.78, 7.13]};

export function montarJuridico(floor, agendaGroup, fabric) {
  const g = pivot(floor, 0, .30, 0);
  g.name = '01 Jurídico y Finanzas';
  const matte = color => standard(color, .85);
  const m = {
    concrete: matte('#686b6b'), wall: matte('#303538'), ink: matte('#202326'),
    trim: standard('#4b4b4b', .54, .13), teal: matte('#0f5c58'), forest: matte('#155744'),
    sage: matte('#4d6b5c'), chair: matte('#44494c'), rug: matte('#17484a'),
    cream: matte('#d7c9b6'), paper: matte('#a69e91'), binding: matte('#c3bbab'),
    pot: matte('#313639'), soil: matte('#3a3129'),
    leaf: ['#354b22', '#547437', '#7f9a4a'].map(matte),
    led: new THREE.MeshBasicMaterial({color: '#fff4e7', toneMapped: false}),
    glass: new THREE.MeshStandardMaterial({
      color: '#a7ddd3', transparent: true, opacity: .15, depthWrite: false, side: THREE.DoubleSide, roughness: .24,
    }),
  };
  for (const surface of [m.rug, m.teal, m.forest, m.chair]) {
    surface.bumpMap = fabric.bumpMap;
    surface.bumpScale = .018;
  }
  const rail = architecture(g, m);
  signage(g);
  library(g, m);
  cabin(g, m);
  finance(g, m, agendaGroup);
  meeting(g, m);
  lounge(g, m);
  const seats = workstations(g, m, monitor());
  for (const [x, z, size] of [[-11.64, -6.58, 1.14], [-11.82, 2.10, 1.02], [12.11, -6.45, 1.19], [10.03, 6.83, 1.27]]) {
    planta(g, m, x, z, size);
  }

  const fills = [[-6, -4.4, 42], [-5.6, 4.64, 39], [2.62, 3.47, 39], [8.35, -4.4, 45], [-9.64, -7.42, 26]]
    .map(([x, z, intensity]) => {
      const light = new THREE.PointLight('#dff5ee', intensity, 7, 2);
      light.position.set(x, 3.60, z);
      g.add(light);
      return {light, intensity};
    });
  const surfaces = Object.values(m).flat().filter(material => material.isMeshStandardMaterial && !material.transparent);
  function setLighting({sun, ambient, exposure}) {
    const boost = THREE.MathUtils.clamp(1.03 / exposure - .30 * sun - .25 * ambient, .22, 1);
    for (const material of surfaces) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = boost * .32;
    }
    for (const {light, intensity} of fills) light.intensity = intensity * (.62 + boost * .51);
  }
  return {seats, rail, setLighting};
}

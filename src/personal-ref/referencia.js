import * as THREE from 'three';
import {block} from '../proyectos-ref/arquitectura.js';
import {pivot, rounded, standard} from '../ted-neon/geometria.js';
import {planta} from '../tinta-rosa-ref/muebles.js';
import {room} from './arquitectura.js';
import {fallingPlant, garden, spirituality, wellbeing} from './muebles.js';
import {signage} from './pantallas.js';

export const PERSONAL_HOME = {emiliano: [-5.37, -1.04], luna: [4.70, -2.36]};

export function montarPersonal(floor, fabric) {
  const g = pivot(floor, 0, .30, 0);
  g.name = 'PB Personal';
  const matte = color => standard(color, .89);
  const lit = color => new THREE.MeshBasicMaterial({color, toneMapped: false});
  const m = {
    floor: matte('#767075'), wall: matte('#37313b'), ink: matte('#29262d'),
    trim: standard('#504952', .58, .14), monitor: matte('#161a19'),
    sage: matte('#838867'), sageBack: matte('#747b58'), sageRug: matte('#858a6a'),
    forest: matte('#505c3d'), lavender: matte('#b49abb'), mauve: matte('#887090'),
    mauveRug: matte('#78637e'), crystal: standard('#8456a5', .34, .1),
    moon: standard('#c2a8a7', .49, .17), cream: matte('#e7d8c7'), pot: matte('#867671'),
    soil: matte('#4e4339'), wood: matte('#6d4b2f'),
    leaf: ['#465625', '#667a31', '#81923b'].map(matte),
    sageLed: lit('#d6eab1'), violetLed: lit('#e9b6f2'), warm: lit('#fff1d8'),
  };
  for (const surface of [m.sage, m.sageBack, m.sageRug, m.mauve, m.mauveRug]) {
    surface.bumpMap = fabric.bumpMap;
    surface.bumpScale = .018;
  }
  const {rail, pendants} = room(g, m);
  signage(g, m);
  rounded(g, m.ink, -.54, .60, -7.72, 3.64, 1.19, 1.19, .074);
  rounded(g, m.trim, -.54, 1.22, -7.72, 3.72, .11, 1.22, .051);
  for (const y of [.32, .66, 1.01]) block(g, m.trim, -.54, y, -7.11, 3.46, .28, .055);
  block(g, m.sageLed, -.54, .043, -7.10, 3.44, .033, .045);
  planta(g, m, -1.45, -7.76, .67, false, 1.28);
  fallingPlant(g, m, .35, 1.28, -7.59, .61);
  const seats = [wellbeing(g, m), spirituality(g, m)];
  garden(g, m);

  const lights = [
    [-7.38, 3.82, -3.55, '#fbe5c2', 37], [7.13, 3.82, -4.12, '#f4dbea', 37],
    [-8.6, 3.5, 3.8, '#e7efca', 32], [7.6, 3.6, 4.35, '#f8dfef', 35],
    [-6.34, .5, -7.98, '#bddd83', 12], [7.21, .46, -7.11, '#d59ee4', 13],
    [-1.41, 2.9, 4.25, '#ffe2bd', 29],
  ].map(([x, y, z, color, strength]) => {
    const light = new THREE.PointLight(color, strength, y < 1 ? 4 : 7, 2);
    light.position.set(x, y, z);
    g.add(light);
    return {light, strength};
  });
  const surfaces = Object.values(m).flat().filter(value => value.isMeshStandardMaterial);
  function setLighting({sun, ambient, exposure}) {
    const boost = THREE.MathUtils.clamp(1.01 / exposure - .32 * sun - .25 * ambient, .25, 1);
    for (const material of surfaces) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = boost * .28;
    }
    for (const {light, strength} of lights) light.intensity = strength * (.56 + boost * .56);
  }
  return {seats, rail, pendants, setLighting};
}

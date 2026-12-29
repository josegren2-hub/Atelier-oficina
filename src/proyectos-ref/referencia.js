import * as THREE from 'three';
import {pivot, standard} from '../ted-neon/geometria.js';
import {block, racks, room} from './arquitectura.js';
import {lounge, meeting, plants, workstations} from './muebles.js';
import {charts, projectWall} from './pantallas.js';

export const PROYECTOS_HOME = {
  ceo: [-9.20, -5.30],
  libro: [-3.05, -5.30],
  apps: [-8.4, 1.25],
  luca: [3.25, -2.55],
};

export function montarProyectos(floor, structure, fabric) {
  const floorY = .30;
  const g = pivot(floor, 0, floorY, 0);
  g.name = '02 Proyectos';
  const matte = color => standard(color, .86);
  const glow = color => new THREE.MeshBasicMaterial({color, toneMapped: false});
  const m = {
    concrete: matte('#766f6b'), wall: matte('#36312f'), ink: standard('#242020', .56, .09),
    trim: standard('#645853', .46, .19), orange: matte('#b94b08'), rust: matte('#963a21'),
    gold: matte('#b57124'), cream: matte('#fff0dc'), peach: matte('#edb684'), pot: matte('#e7d4bf'),
    rug: matte('#ac624b'), soil: matte('#3b281e'),
    leaf: ['#3c5316', '#657b24', '#879630'].map(matte),
    chairOrange: matte('#b04305'), chairRust: matte('#923717'), chairOchre: matte('#b66c14'),
    amber: glow('#ff9c49'), warm: glow('#fff4e9'),
  };
  for (const surface of [m.rust, m.rug, m.gold, m.orange, m.chairOrange, m.chairRust, m.chairOchre]) {
    surface.bumpMap = fabric.bumpMap;
    surface.bumpScale = .015;
  }

  const rail = room(g, m);
  // Keep the sill LEDs visible through the full-height façade in the exterior view.
  const sill = pivot(floor, 0, floorY, 0);
  for (const x of [-5.6, 6.83]) block(sill, m.amber, x, .043, 8.78, 5.8, .037, .073);
  for (const z of [-5.6, .05, 5.7]) block(sill, m.amber, 12.77, .043, z, .073, .037, 4.95);
  block(structure, m.ink, 0, .295, 8.86, 25.9, .067, .12);
  block(structure, m.ink, 12.86, .295, 0, .12, .067, 17.83);
  racks(g, m);
  projectWall(g, m);
  const seats = workstations(g, m, charts(), floorY);
  meeting(g, m);
  lounge(g, m);
  plants(g, m);

  const pools = [
    [-8.4, 3.7, -4.3, 39], [-3.05, 3.7, -3.5, 35],
    [-7.5, 3.9, 4.0, 50], [7.5, 3.43, -4.35, 51], [7.2, 3.9, 4.8, 46],
    [7.25, .5, -8.16, 13], [10.7, .5, -8.16, 13],
  ].map(([x, y, z, intensity]) => {
    const light = new THREE.PointLight(y < 1 ? '#ff7119' : '#ffd8b4', intensity, y < 1 ? 3.4 : 7, 2);
    light.position.set(x, y, z);
    g.add(light);
    return [light, intensity];
  });
  const surfaces = Object.values(m).flat().filter(material => material.isMeshStandardMaterial);
  function setLighting({sun, ambient, exposure}) {
    const boost = THREE.MathUtils.clamp(1.08 / exposure - .32 * sun - .27 * ambient, .28, 1);
    for (const material of surfaces) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = boost * (material === m.concrete ? .23 : .42);
    }
    for (const [light, base] of pools) light.intensity = base * (.61 + boost * .57);
  }
  return {seats, setLighting, rail};
}

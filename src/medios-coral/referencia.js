import * as THREE from 'three';
import {canvasTexture, pivot, rounded, standard} from '../ted-neon/geometria.js';
import {lucesReferencia} from '../ted-neon/referencia-luz.js';
import {cabina} from './cabina.js';
import {archivo, estacion, jardinera, planta, revision} from './muebles.js';
import {pantalla, pantallas} from './pantallas.js';

export const MEDIOS_HOME = {
  director: [-2.36, -5.76],
  rulo: [-6.34, 2.55],
  vale: [-.42, 3.28],
};

const luz = color => new THREE.MeshBasicMaterial({color, toneMapped: false});

function materiales() {
  const m = {
    slate: standard('#646975', .96),
    rug: standard('#222733', .98),
    wall: standard('#252A34', .88),
    ink: standard('#151A24', .72),
    graphite: standard('#313846', .84),
    desk: standard('#3F4857', .77),
    gray: standard('#84909E', .91),
    cobalt: standard('#2459DA', .88),
    indigo: standard('#23366E', .86),
    steelBlue: standard('#354E74', .86),
    metal: standard('#99A7B6', .48, .36),
    soil: standard('#30363D', .99),
    lens: standard('#34404e', .19, .45),
    paper: standard('#A5B2C1', .92),
    cyan: luz('#32E4FF'),
    ice: luz('#D7F9FF'),
    spill: '#16AFFF',
    blueLight: '#72D9FF',
    warmWhite: luz('#FFF5E8'),
  };
  const grain = canvasTexture(128, 128, (ctx, w, h) => {
    const data = ctx.createImageData(w, h);
    for (let i = 0; i < data.data.length; i += 4) {
      const tone = 100 + (Math.imul(i ^ (i >>> 5), 1831565813) >>> 26);
      data.data.set([tone, tone, tone, 255], i);
    }
    ctx.putImageData(data, 0, 0);
  });
  grain.colorSpace = THREE.NoColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(7, 5);
  for (const [material, bump] of [[m.slate, .021], [m.rug, .044], [m.cobalt, .017]]) {
    material.bumpMap = grain;
    material.bumpScale = bump;
  }
  return m;
}

function arquitectura(g, m, l) {
  rounded(g, m.slate, 0, -.08, 0, 26, .16, 18, .015);
  rounded(g, m.wall, 0, 2.01, -8.77, 25.92, 4.02, .27, .034);
  rounded(g, m.ink, 0, 4.025, -8.76, 26, .12, .31);
  for (const [x, w, shade] of [[-11.47, 2.94, m.indigo], [.73, 2.71, m.indigo], [11.72, 2.39, m.indigo]]) {
    rounded(g, shade, x, 2.08, -8.603, w, 3.78, .09, .025);
  }
  for (const x of [-9.97, -.66, 10.49]) {
    rounded(g, m.ink, x, 2.06, -8.552, .099, 3.84, .045);
    rounded(g, m.cyan, x, 2.06, -8.517, .041, 3.79, .026);
    const halo = l.wash(g, x, 2.06, -8.50, 4.15, .79, .53, m.spill, l.radial);
    halo.rotation.z = Math.PI / 2;
    l.point(g, m.blueLight, 8, x, 1.87, -8.2, 2.3);
  }
  for (const z of [-8.59, 8.91]) {
    rounded(g, m.ink, 0, .061, z, 25.93, .122, .13);
    rounded(g, m.cyan, 0, .031, z + (z > 0 ? -.077 : .077), 25.55, .023, .018);
  }
  for (const x of [-12.91, 12.91]) {
    rounded(g, m.ink, x, .077, 0, .145, .154, 17.86);
    rounded(g, m.cyan, x * .993, .031, 0, .022, .022, 17.55);
  }
  l.pool(g, -10.9, .01, -7.96, 4.1, 1.5, m.spill, .40);
  l.pool(g, 11.06, .01, -7.96, 4.0, 1.5, m.spill, .46);
  l.pool(g, 0, .009, 8.77, 25.55, .78, m.spill, .46);
}

export function montarMediosCoral(floor, makeAgendaGroup) {
  const g = pivot(floor, 0, .30, 0);
  g.name = 'Estudio Medios y Producción';
  const m = materiales(), l = lucesReferencia(), displays = pantallas();
  arquitectura(g, m, l);
  pantalla(makeAgendaGroup(g, 'director'), m.ink, displays.montaje, -5.4, 2.26, -8.45, 8.75, 2.91);
  cabina(g, m, l);
  const seats = [
    revision(g, m, l),
    estacion(g, m, l, displays.onda, -9.34, 5.16, '3-rulo', makeAgendaGroup(g, 'rulo')),
    estacion(g, m, l, displays.onda, -3.40, 5.16, '3-vale', makeAgendaGroup(g, 'vale')),
  ];
  archivo(g, m, l, 11.08, 2.96);
  planta(g, m, l, -11.65, -7.16, .87);
  planta(g, m, l, 11.75, -7.4, .79);
  planta(g, m, l, 8.96, 7.46, .86);
  jardinera(g, m, l, -11.77, .08, Math.PI / 2, true);
  jardinera(g, m, l, 6.98, 3.62, -.12);

  // Buffer the room materials against the global night transition. Short
  // range overhead fills add form without illuminating another floor.
  for (const [x, z] of [[-6.2, -4.0], [6.2, -4.0], [-8, 4.2], [-2.4, 4.4], [7.8, 4.0]]) {
    const spot = new THREE.SpotLight('#D6E8FF', 75, 4.65, 1.03, .74, 2);
    spot.position.set(x, 3.56, z);
    spot.target.position.set(x, 0, z);
    g.add(spot, spot.target);
  }
  const fixtures = g.children.filter(o => o.isLight).map(o => [o, o.intensity]);
  function setLighting({sun, ambient, exposure}) {
    const fill = THREE.MathUtils.clamp(1.08 / exposure - .36 * sun - .35 * ambient, .20, .98);
    for (const material of Object.values(m)) {
      if (material?.isMeshStandardMaterial) {
        material.emissive.copy(material.color);
        material.emissiveIntensity = fill * .56;
      }
    }
    for (const [light, base] of fixtures) light.intensity = base * (.64 + fill * .46);
  }
  return {seats, setLighting};
}

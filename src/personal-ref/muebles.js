import * as THREE from 'three';
import {block} from '../proyectos-ref/arquitectura.js';
import {cylinder, mesh, oval, pipe, pivot, rounded} from '../ted-neon/geometria.js';
import {planta} from '../tinta-rosa-ref/muebles.js';

function disc(g, material, x, z, width, depth) {
  const rug = cylinder(g, material, x, .008, z, 1, .016);
  rug.scale.set(width / 2, 1, depth / 2);
}

function dome(g, m, x, z, y, height) {
  cylinder(g, m.trim, x, y + .055, z, .19, .11);
  cylinder(g, m.trim, x, y + height / 2, z, .047, height);
  oval(g, m.trim, x, y + height, z, .36, .18, .36);
  cylinder(g, m.warm, x, y + height - .075, z, .343, .055).castShadow = false;
}

function chair(g, m, x, z, color, angle, id = null) {
  const seat = pivot(g, x, 0, z, angle);
  const cushion = rounded(seat, color, 0, .61, 0, 1.07, .25, .97, .115);
  rounded(seat, color, 0, 1.01, .4, 1.08, .85, .27, .13).rotation.x = -.13;
  for (const side of [-1, 1]) {
    rounded(seat, color, side * .49, .79, .08, .21, .32, .77, .098);
    for (const zz of [-.31, .32]) {
      block(seat, m.trim, side * .36, .27, zz, .073, .54, .071).rotation.z = side * .11;
    }
  }
  if (!id) return seat;
  seat.userData.motionSeat = `0-${id}`;
  return {id: seat.userData.motionSeat, position: [x, z], angle, height: .30 + cushion.position.y + .125};
}

function pillow(g, m, x, y, z, color = m.cream) {
  rounded(g, color, x, y, z, .70, .59, .24, .115).rotation.set(-.31, 0, .18);
}

export function fallingPlant(g, m, x, y, z, size = 1) {
  planta(g, m, x, z, size, false, y);
  for (let i = 0; i < 13; i++) {
    const dy = i * .075 * size;
    const xx = x + Math.sin(i * .91) * .32 * size;
    oval(g, m.leaf[i % 3], xx, y + .40 * size - dy, z + (.48 + .016 * i) * size,
      .14 * size, .063 * size, .10 * size).rotation.z = i % 2 ? .53 : -.5;
  }
}

function lavender(g, m, x, z, y = 0, scale = 1) {
  const pot = pivot(g, x, y, z);
  pot.scale.setScalar(scale);
  cylinder(pot, m.pot, 0, .25, 0, .39, .5, .30);
  for (let i = 0; i < 8; i++) {
    const stalk = pivot(pot, 0, .37, 0, i * 2.4);
    stalk.rotation.x = .15 + (i % 4) * .16;
    const h = .65 + (i % 3) * .19;
    cylinder(stalk, m.leaf[0], 0, h / 2, 0, .013, h);
    for (let j = 0; j < 4; j++) {
      oval(stalk, j % 2 ? m.lavender : m.mauve, .023 * (-1) ** j, h - j * .09, 0, .068, .083, .057);
    }
  }
}

export function wellbeing(g, m) {
  const desk = pivot(g, -8.3, 0, -2.96);
  for (const [y, h, material, scale] of [[.065, .071, m.sageLed, 1], [.58, .999, m.ink, 1], [1.12, .13, m.trim, 1.04]]) {
    const slab = cylinder(desk, material, 0, y, 0, 1, h);
    slab.scale.set(2.35 * scale, 1, 1.02 * scale);
    if (material === m.sageLed) slab.castShadow = false;
  }
  for (const [x, angle] of [[-.48, .15], [.73, -.13]]) {
    const monitor = pivot(desk, x, 0, -.12, angle);
    block(monitor, m.ink, 0, 1.22, 0, .43, .05, .34);
    block(monitor, m.ink, 0, 1.41, 0, .086, .35, .081);
    rounded(monitor, m.ink, 0, 1.74, 0, 1.12, .68, .093);
    rounded(monitor, m.monitor, 0, 1.74, -.049, 1.03, .59, .009);
  }
  dome(desk, m, -1.63, -.12, 1.18, .65);
  const seat = chair(g, m, -8.3, -4.99, m.sage, Math.PI, 'emiliano');

  planta(g, m, -11.42, -6.9, 1.58);
  planta(g, m, -11.75, 3.02, 1.13);
  planta(g, m, -4.82, -7.18, .60);
  const roll = cylinder(g, m.sage, -3.78, .21, -6.85, .21, 1.05);
  roll.rotation.set(Math.PI / 2, 0, -.58);
  for (const [r, material, z] of [[.166, m.forest, -6.39], [.119, m.sage, -6.376], [.076, m.forest, -6.36]]) {
    cylinder(g, material, -4.07, .21, z, r, .024).rotation.copy(roll.rotation);
  }
  cylinder(g, m.cream, -2.94, .33, -6.80, .115, .65);
  cylinder(g, m.trim, -2.94, .684, -6.80, .084, .07);

  disc(g, m.sageRug, -8.57, 4.62, 5.0, 4.35);
  const armchair = chair(g, m, -8.51, 4.45, m.sage, -2.41);
  armchair.scale.setScalar(1.3);
  pillow(armchair, m, -.10, .93, .14);
  dome(g, m, -10.31, 4.92, 0, 1.63);
  return seat;
}

function curvedPiece(g, material, x, y, z, height, shape) {
  const profile = new THREE.Shape();
  profile.moveTo(...shape.start);
  for (const points of shape.curves) profile.bezierCurveTo(...points);
  profile.closePath();
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: height, bevelThickness: .065, bevelSize: .067, bevelSegments: 3, curveSegments: 18,
  });
  mesh(g, geometry, material, x, y, z).rotation.x = -Math.PI / 2;
}

export function garden(g, m) {
  disc(g, m.sageRug, -.63, 5.46, 10.76, 5.88);
  const planter = {
    start: [-2.05, -.49], curves: [[-2.24, .21, -1.44, 1.33, -.12, 1.52],
      [1.14, 1.75, 2.12, 1.02, 1.99, .37], [1.68, -.21, .59, .50, -.25, .27],
      [-1.18, .08, -1.85, -.92, -2.05, -.49]],
  };
  curvedPiece(g, m.warm, -1.81, .094, 4.33, .024, planter);
  curvedPiece(g, m.ink, -1.81, .20, 4.33, .57, planter);
  curvedPiece(g, m.soil, -1.81, .766, 4.33, .018, planter);
  for (let i = 0; i < 18; i++) {
    const x = -3.53 + (i % 9) * .39;
    const z = 4.08 - Math.sin((i % 9) * .34) * 1.00 + (i < 9 ? -.14 : .17);
    oval(g, i % 2 ? m.trim : m.pot, x, .84, z, .16, .085 + .024 * (i % 3), .13);
  }
  for (const [x, z, size] of [[-3.40, 4.02, .80], [-2.93, 3.77, .72], [-2.57, 3.46, .52], [-1.19, 3.43, .64], [-.61, 3.69, .67], [-.36, 4.0, .51]]) {
    planta(g, m, x, z, size, false, .63);
  }
  const tree = pivot(g, -1.92, .81, 3.34);
  tree.scale.set(1.21, 1.36, 1.26);
  pipe(tree, m.wood, [[0, 0, 0], [.01, .55, 0], [.18, 1.21, .04], [.13, 1.7, .06]], .079, 16);
  for (let i = 0; i < 12; i++) {
    const b = pivot(tree, .08, .90 + (i % 4) * .17, 0, i * 2.39);
    pipe(b, m.wood, [[0, 0, 0], [.26, .25, 0], [.61, .51, .06]], .032, 10);
    for (let j = 0; j < 9; j++) {
      oval(b, m.leaf[(i + j) % 3], .24 + j * .095, .35 + (j % 4) * .12, .28 * Math.sin(j * 2),
        .24, .091, .14).rotation.z = .38;
    }
  }
  const couch = {
    start: [-2.70, -.74], curves: [[-2.91, -.44, -2.47, .60, -1.39, .92],
      [-.28, 1.31, 1.94, 1.21, 2.64, .34], [3.01, -.11, 2.75, -.92, 2.22, -.93],
      [1.21, -.88, .72, -.48, -.48, -.50], [-1.49, -.53, -2.35, -1.14, -2.70, -.74]],
  };
  const sofa = pivot(g, .14, 0, 5.46);
  sofa.name = 'Sofá curvo PB';
  curvedPiece(sofa, m.sage, 0, .15, 0, .61, couch);
  sofa.children[0].name = 'Asiento';
  curvedPiece(sofa, m.sageBack, .06, .68, -.25, .58, {
    start: [-2.61, -.15], curves: [[-2.62, .36, -2.01, .79, -1.21, .95],
      [.07, 1.26, 1.92, .94, 2.55, .25], [2.75, -.14, 2.48, -.36, 2.25, -.26],
      [1.64, .13, .65, .47, -.44, .42], [-1.49, .39, -2.13, -.16, -2.61, -.15]],
  });
  sofa.children[1].name = 'Respaldo';
  pillow(sofa, m, .34, 1.04, -.34);
  pillow(sofa, m, 1.29, 1.01, -.29);
  const table = cylinder(g, m.trim, .65, .245, 7.37, 1, .40);
  table.scale.set(1.62, 1, .75);
  table.name = 'Mesa de centro PB';
  planta(g, m, .0, 7.34, .49, false, .44);
  rounded(g, m.cream, 1.17, .48, 7.33, .73, .062, .49, .025).rotation.y = -.13;
}

function crystals(g, m, x, y, z, size) {
  for (const [dx, dz, height, angle] of [[0, 0, .66, .16], [.22, .08, .43, -.4], [-.24, .07, .34, .38]]) {
    const crystal = pivot(g, x + dx * size, y, z + dz * size);
    crystal.rotation.z = angle;
    const h = height * size;
    mesh(crystal, new THREE.CylinderGeometry(.125 * size, .14 * size, h, 6), m.crystal, 0, h / 2, 0);
    mesh(crystal, new THREE.ConeGeometry(.125 * size, .25 * size, 6), m.lavender, 0, h + .12 * size, 0);
  }
}

function moonPhases(g, m) {
  for (let i = 0; i < 5; i++) {
    const x = 4.93 + i * .75;
    const phase = new THREE.Shape();
    phase.absarc(0, 0, .264, -Math.PI / 2, Math.PI / 2, false);
    if (i === 2) phase.absarc(0, 0, .264, Math.PI / 2, 3 * Math.PI / 2, false);
    else phase.quadraticCurveTo(i % 3 === 1 ? -.15 : .34, 0, 0, -.264);
    const shape = new THREE.ExtrudeGeometry(phase, {depth: .052, bevelEnabled: false, curveSegments: 22});
    mesh(g, shape, m.moon, x, 2.60, -8.59).rotation.y = i > 2 ? Math.PI : 0;
  }
}

function altar(g, m) {
  const a = pivot(g, 6.96, 0, -7.52);
  rounded(a, m.violetLed, 0, .086, 0, 5.9, .062, 1.24, .030).castShadow = false;
  rounded(a, m.ink, 0, .57, 0, 6.12, .98, 1.46, .32);
  rounded(a, m.trim, 0, 1.07, 0, 6.14, .112, 1.49, .055);
  const emblem = pivot(a, 0, 1.80, .03);
  mesh(emblem, new THREE.TorusGeometry(.54, .027, 9, 60), m.moon);
  const points = Array.from({length: 5}, (_, i) => {
    const angle = Math.PI / 2 + i * Math.PI * .8;
    return [Math.cos(angle) * .5, Math.sin(angle) * .5];
  });
  for (const [i, [x, y]] of points.entries()) {
    const [xx, yy] = points[(i + 1) % 5];
    const rod = cylinder(emblem, m.moon, (x + xx) / 2, (y + yy) / 2, 0, .017, Math.hypot(xx - x, yy - y));
    rod.rotation.z = -Math.atan2(xx - x, yy - y);
  }
  block(a, m.trim, 0, 1.17, .035, .52, .1, .33);
  lavender(a, m, -2.26, 0, 1.12, .69);
  crystals(a, m, -1.20, 1.12, .08, .79);
  for (const [x, z, h] of [[-1.62, .35, .25], [1.07, .15, .48], [1.55, .31, .31], [-.56, -.31, .23]]) {
    cylinder(a, m.cream, x, 1.12 + h / 2, z, .093, h);
    oval(a, m.warm, x, 1.147 + h, z, .045, .10, .047).castShadow = false;
  }
  cylinder(a, m.trim, 2.37, 1.19, .23, .27, .14, .16);
  const smoke = new THREE.MeshBasicMaterial({color: '#dad0df', transparent: true, opacity: .16, depthWrite: false});
  pipe(a, smoke, [[2.37, 1.3, .23], [2.24, 1.56, .24], [2.42, 1.83, .24], [2.52, 2.02, .17], [2.36, 2.23, .21]], .025, 24).castShadow = false;
}

export function spirituality(g, m) {
  moonPhases(g, m);
  altar(g, m);
  disc(g, m.mauveRug, 6.65, -3.06, 6.15, 4.29);
  oval(g, m.mauve, 7.50, .26, -3.44, 1.04, .27, .91);
  for (let i = 0; i < 9; i++) {
    const angle = i * Math.PI * 2 / 9;
    const x = 7.50 + Math.cos(angle) * .78, z = -3.44 + Math.sin(angle) * .67;
    oval(g, m.lavender, x, .37, z, .20, .024, .104).rotation.y = -angle;
  }

  const shelf = pivot(g, 11.18, 0, -7.18);
  rounded(shelf, m.ink, 0, 1.68, 0, 2.84, 3.36, 1.12, .053);
  rounded(shelf, m.trim, 0, 3.38, 0, 2.92, .12, 1.18, .045);
  for (const [i, y] of [.26, .99, 1.72, 2.45].entries()) {
    block(shelf, m.trim, 0, y, .22, 2.60, .087, .94);
    for (let j = 0; j < (i === 2 ? 4 : 7); j++) {
      const height = .34 + .07 * ((i + j) % 4);
      rounded(shelf, [m.lavender, m.trim, m.mauve, m.pot][(j + i) % 4], -1.09 + j * .263,
        y + .049 + height / 2, .65, .22, height, .44, .019).rotation.z = j % 5 === 4 ? .10 : 0;
    }
  }
  oval(shelf, m.warm, .72, 2.00, .67, .207, .207, .207).castShadow = false;
  fallingPlant(shelf, m, -.52, 3.4, .22, .64);
  const reader = chair(g, m, 10.91, -3.25, m.mauve, 2.45);
  reader.scale.setScalar(1.28);
  pillow(reader, m, -.13, .94, .12, m.lavender);
  for (let i = 0; i < 6; i++) rounded(reader, m.cream, .43 + i * .035, .61, -.28, .049, .53, .09, .024);

  const desk = pivot(g, 7.73, 0, 4.20);
  rounded(desk, m.trim, 0, 1.09, 0, 4.36, .16, 1.57, .079);
  for (const dx of [-1.71, 1.61]) rounded(desk, m.ink, dx, .52, 0, .88, 1.04, 1.34, .085);
  const cabinet = pivot(desk, 1.61, 0, 0);
  cabinet.name = 'Archivero PB Personal · luna';
  cabinet.userData.archivero = 'luna';
  for (const y of [.23, .51, .79]) {
    rounded(cabinet, m.trim, 0, y, .68, .78, .24, .055, .025);
    block(cabinet, m.ink, 0, y + .045, .714, .26, .024, .016);
  }
  dome(desk, m, 1.1, -.25, 1.17, .60);
  crystals(desk, m, 1.66, 1.17, .35, .43);
  cylinder(desk, m.ink, -1.45, 1.30, -.18, .145, .26);
  for (const x of [-1.53, -1.46, -1.38]) block(desk, m.moon, x, 1.53, -.18, .021, .33, .021).rotation.z = (x + 1.46) * 2;
  for (const side of [-1, 1]) {
    const page = rounded(desk, m.cream, side * .40, 1.215, .20, .79, .074, .61, .032);
    page.rotation.z = side * .095;
    for (let i = 0; i < 4; i++) block(desk, m.pot, side * .40, 1.256, .027 + i * .104, .47, .008, .018);
  }
  lavender(g, m, 5.05, 7.83, 0, .79);
  return chair(g, m, 7.73, 6.17, m.mauve, 0, 'luna');
}

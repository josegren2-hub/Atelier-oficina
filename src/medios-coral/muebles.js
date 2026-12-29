import * as THREE from 'three';
import {cylinder, mesh, oval, pivot, rounded} from '../ted-neon/geometria.js';
import {tropical} from '../ted-neon/referencia-muebles.js';
import {pantalla} from './pantallas.js';

export function barra(g, m, from, to, radius, segments = 12) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const delta = b.clone().sub(a);
  const bar = mesh(g, new THREE.CylinderGeometry(radius, radius, delta.length(), segments), m);
  bar.position.copy(a.lerp(b, .5));
  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return bar;
}

export function planta(g, m, l, x, z, size, y = 0) {
  return tropical(pivot(g, x, y, z), {planter: m.graphite, joint: m.soil}, l, 0, 0, size);
}

export function jardinera(g, m, l, x, z, angle = 0, lit = false) {
  const box = pivot(g, x, 0, z, angle);
  rounded(box, m.graphite, 0, .34, 0, 2.0, .65, .82, .065);
  rounded(box, m.soil, 0, .674, 0, 1.84, .04, .69);
  for (const [px, pz, size] of [[-.62, -.07, .38], [-.10, .10, .43], [.54, -.04, .37]]) {
    const leaves = planta(box, m, l, px, pz, size, .68 - size);
    // The rectangular container covers these nursery pots.
    leaves.children.find(o => o.isMesh && o.geometry.type === 'LatheGeometry').visible = false;
  }
  if (lit) {
    rounded(box, m.cyan, 0, .037, .407, 1.89, .026, .022);
    l.pool(box, 0, .008, .43, 2.94, 1.35, m.spill, .48);
  }
}

export function revision(g, m, l) {
  // A shallow extrusion keeps the visible corner radius independent of rug thickness.
  const path = new THREE.Shape();
  const w = 4.62, d = 2.825, r = .58;
  path.moveTo(-w + r, -d);
  path.lineTo(w - r, -d); path.quadraticCurveTo(w, -d, w, -d + r);
  path.lineTo(w, d - r); path.quadraticCurveTo(w, d, w - r, d);
  path.lineTo(-w + r, d); path.quadraticCurveTo(-w, d, -w, d - r);
  path.lineTo(-w, -d + r); path.quadraticCurveTo(-w, -d, -w + r, -d);
  const rug = mesh(g, new THREE.ExtrudeGeometry(path, {depth: .014, bevelEnabled: false}), m.rug, -5.78, .003, -4.23);
  rug.rotation.x = -Math.PI / 2;
  rug.castShadow = false;

  const sofa = pivot(g, -6.48, 0, -2.60);
  const cushions = pivot(sofa);
  cushions.userData.motionSeat = '3-review';
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.43;
    rounded(cushions, m.indigo, x, .31, 0, 1.40, .48, 1.24, .20);
    rounded(cushions, m.cobalt, x, .58, -.12, 1.40, .30, 1.04, .148);
    rounded(sofa, m.cobalt, x, .76, .72, 1.42, 1.32, .48, .23).rotation.x = .08;
    if (i) rounded(sofa, m.cobalt, x + i * .59, .67, .12, .29, .66, 1.03, .13);
  }
  const lamp = pivot(g, -10.34, 0, -3.84);
  cylinder(lamp, m.ink, 0, .055, 0, .30, .11);
  rounded(lamp, m.metal, 0, 1.26, 0, .095, 2.49, .096);
  rounded(lamp, m.metal, .57, 2.48, 0, 1.21, .075, .096);
  rounded(lamp, m.ice, .58, 2.436, .008, 1.13, .028, .065);
  rounded(lamp, m.cyan, .051, 1.28, 0, .014, 2.31, .041);
  l.point(lamp, m.blueLight, 12, .53, 2.30, .11, 2.19);

  const side = pivot(g, -3.04, 0, -2.08);
  cylinder(side, m.ink, 0, .385, 0, .43, .77);
  cylinder(side, m.desk, 0, .78, 0, .59, .12);
  cylinder(side, m.metal, 0, .92, -.09, .055, .19);
  const dome = mesh(side, new THREE.SphereGeometry(.243, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m.warmWhite, 0, 1.015, -.09);
  dome.castShadow = false;
  cylinder(side, m.warmWhite, 0, 1.015, -.09, .243, .029);
  rounded(side, m.metal, .18, .85, .25, .27, .043, .19).rotation.y = -.22;
  l.point(side, '#FFF1DB', 5, 0, 1.23, -.09, 2.1);

  const camera = pivot(g, .28, 0, -3.60, -2.22);
  for (const a of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) {
    const x = Math.sin(a) * .61, z = Math.cos(a) * .61;
    barra(camera, m.ink, [x, .05, z], [x * .2, 1.58, z * .2], .033);
    barra(camera, m.graphite, [x * .72, .50, z * .72], [0, .85, 0], .017);
  }
  cylinder(camera, m.metal, 0, 1.62, 0, .13, .13);
  rounded(camera, m.ink, 0, 1.84, 0, .51, .35, .56, .041);
  cylinder(camera, m.graphite, 0, 1.85, .31, .154, .22).rotation.x = Math.PI / 2;
  cylinder(camera, m.lens, 0, 1.85, .425, .119, .02).rotation.x = Math.PI / 2;
  rounded(camera, m.ink, 0, 2.10, 0, .19, .074, .40);
  rounded(camera, m.graphite, -.33, 1.87, -.07, .14, .24, .35);
  return {id: '3-review', position: [-6.48, -3.12], height: 1.03, angle: 0};
}

export function estacion(g, m, l, display, x, z, id, panel) {
  const desk = pivot(g, x, 0, z);
  rounded(desk, m.desk, 0, 1.09, 0, 3.72, .19, 1.75, .094);
  for (const side of [-1, 1]) rounded(desk, m.graphite, side * 1.61, .52, 0, .39, 1.04, 1.53, .12);
  rounded(desk, m.graphite, 0, .78, -.49, 3.26, .39, .16);
  rounded(desk, m.cyan, 0, .958, .86, 2.91, .060, .070, .024);
  l.pool(desk, 0, .013, .89, 3.64, 1.77, m.spill, .63);
  l.point(desk, m.blueLight, 3.5, 0, .80, .91, 1.8);
  for (const dx of [-.77, .77]) {
    const monitor = pivot(panel, x + dx, 0, z - .31, -dx * .09);
    rounded(monitor, m.ink, 0, 1.21, .04, .38, .049, .32);
    rounded(monitor, m.ink, 0, 1.38, 0, .074, .32, .083);
    pantalla(monitor, m.ink, display, 0, 1.84, 0, 1.48, .76);
  }
  rounded(desk, m.ink, -.16, 1.201, .42, .98, .031, .32);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) {
    rounded(desk, m.graphite, -.615 + i * .076, 1.221, .32 + row * .068, .059, .008, .048, .004);
  }
  oval(desk, m.ink, .65, 1.225, .44, .086, .042, .13);
  cylinder(desk, m.ink, -1.44, 1.30, .34, .10, .23);
  for (const [i, dx] of [-.047, .003, .046].entries()) {
    barra(desk, i === 1 ? m.cobalt : m.metal, [-1.44 + dx, 1.31, .34], [-1.44 + dx * 1.6, 1.56 + i * .025, .32], .012);
  }

  const chairZ = z + 2.02;
  const chair = pivot(g, x, 0, chairZ);
  chair.userData.motionSeat = id;
  rounded(chair, m.gray, 0, .66, 0, 1.05, .19, .93, .09);
  const back = rounded(chair, m.gray, 0, 1.05, .44, .94, .78, .17, .082);
  back.rotation.x = .13;
  rounded(chair, m.graphite, 0, 1.01, .516, .75, .57, .066, .025).rotation.x = .13;
  cylinder(chair, m.metal, 0, .39, 0, .064, .51);
  for (const side of [-1, 1]) {
    rounded(chair, m.ink, side * .51, .82, .21, .046, .26, .058);
    rounded(chair, m.gray, side * .53, .935, .06, .13, .065, .52);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, wx = Math.sin(a) * .48, wz = Math.cos(a) * .48;
    barra(chair, m.ink, [0, .20, 0], [wx, .095, wz], .031);
    oval(chair, m.ink, wx, .071, wz, .069, .067, .069);
  }
  return {id, position: [x, chairZ], height: 1.055, angle: 0};
}

export function archivo(g, m, l, x, z) {
  const cabinet = pivot(g, x, 0, z);
  cabinet.name = 'Archivero de Rulo';
  cabinet.userData.archivero = 'rulo';
  rounded(cabinet, m.graphite, 0, .83, 0, 1.38, 1.64, .94, .07);
  rounded(cabinet, m.ink, 0, .78, .471, 1.29, 1.44, .044);
  for (const y of [.31, .78, 1.25]) {
    rounded(cabinet, m.desk, 0, y, .501, 1.25, .426, .08, .042);
    rounded(cabinet, m.ink, 0, y + .105, .545, .46, .065, .038);
    rounded(cabinet, m.metal, 0, y + .103, .566, .42, .024, .043, .011);
  }
  rounded(cabinet, m.cyan, 0, .072, .521, 1.25, .052, .040);
  l.pool(cabinet, 0, .009, .43, 2.60, 1.14, m.spill, .64);
  for (const x of [-.31, 0, .31]) {
    rounded(cabinet, m.ink, x, 2.01, .01, .25, .72, .53, .026);
    rounded(cabinet, m.paper, x, 2.365, .006, .16, .028, .43, .009);
    rounded(cabinet, m.metal, x, 2.13, .281, .105, .24, .011, .005);
    cylinder(cabinet, m.metal, x, 1.81, .28, .038, .013).rotation.x = Math.PI / 2;
    cylinder(cabinet, m.ink, x, 1.81, .289, .024, .013).rotation.x = Math.PI / 2;
  }
}

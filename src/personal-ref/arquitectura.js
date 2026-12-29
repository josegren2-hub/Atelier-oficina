import * as THREE from 'three';
import {block} from '../proyectos-ref/arquitectura.js';
import {mesh, pivot, rounded} from '../ted-neon/geometria.js';

export function room(g, m) {
  block(g, m.floor, 0, -.08, 0, 26, .16, 18);
  block(g, m.wall, 0, 2.08, -8.83, 26, 4.16, .26);
  block(g, m.trim, 0, 4.18, -8.83, 26, .14, .30);
  for (const x of [-11.4, -7.9, -4.4, -.9, 2.6, 6.1, 9.6]) block(g, m.ink, x, 2.1, -8.687, .022, 4.08, .025);
  block(g, m.sageLed, -11.16, 3.34, -8.55, .05, 1.5, .06);
  block(g, m.violetLed, 11.98, 3.39, -8.55, .055, 1.4, .065);
  for (const [x, width, led] of [[-6.63, 12.1, m.sageLed], [6.39, 12.65, m.violetLed]]) {
    block(g, led, x, .044, -8.54, width, .038, .063);
  }

  const glass = new THREE.MeshStandardMaterial({
    color: '#817488', transparent: true, opacity: .23, depthWrite: false,
    roughness: .24, side: THREE.DoubleSide,
  });
  const divider = pivot(g, 2.62, .015, -8.52, -Math.PI / 2);
  divider.name = 'Mampara de vidrio ahumado';
  const run = 7.35, backTop = 3.89, frontTop = 2.42;
  const profile = new THREE.Shape();
  profile.moveTo(0, 0);
  profile.lineTo(0, backTop);
  profile.quadraticCurveTo(.6, backTop, 1.2, backTop - .3);
  profile.lineTo(run - .72, frontTop + .51);
  profile.quadraticCurveTo(run, frontTop + .32, run, frontTop);
  profile.lineTo(run, 0);
  profile.closePath();
  mesh(divider, new THREE.ShapeGeometry(profile), glass);
  const edge = new THREE.CurvePath();
  const outline = profile.getPoints(12);
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1], b = outline[i];
    if (!a.equals(b)) edge.add(new THREE.LineCurve3(new THREE.Vector3(a.x, a.y, 0), new THREE.Vector3(b.x, b.y, 0)));
  }
  mesh(divider, new THREE.TubeGeometry(edge, 72, .053, 8), m.ink);
  for (const [x, h] of [[2.25, 3.45], [4.68, 3.06]]) block(divider, m.ink, x, h / 2, 0, .058, h, .078);
  block(divider, m.sageLed, .81, 2.27, .045, .028, 1.68, .025);
  block(divider, m.violetLed, 1.05, 2.27, -.045, .028, 1.68, .025);

  const rail = pivot(g);
  rail.name = 'Barandal PB Personal';
  for (const [x, z, width, turn, bays] of [[0, 8.86, 25.72, 0, 7],
    [-12.86, 0, 17.7, Math.PI / 2, 5], [12.86, 0, 17.7, Math.PI / 2, 5]]) {
    const span = pivot(rail, x, 0, z, turn);
    block(span, glass, 0, .52, 0, width, .9, .028);
    for (const y of [.058, .985]) block(span, m.ink, 0, y, 0, width, .064, .072);
    for (let i = 0; i <= bays; i++) block(span, m.ink, width * (i / bays - .5), .52, 0, .059, 1, .065);
  }

  const pendants = pivot(g);
  pendants.name = 'Barras suspendidas PB Personal';
  for (const [x, z] of [[-7.25, -7.45], [7.11, -7.27]]) {
    rounded(pendants, m.trim, x, 5.39, z, 6.4, .19, .24, .09);
    rounded(pendants, m.warm, x, 5.33, z + .042, 6.27, .078, .22, .038).castShadow = false;
    for (const dx of [-2.14, 2.14]) block(pendants, m.trim, x + dx, 5.66, z, .023, .41, .023);
  }
  return {rail, pendants};
}

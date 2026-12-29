import * as THREE from 'three';
import {canvasTexture, cylinder, mesh, pivot, rounded} from '../ted-neon/geometria.js';
import {display} from './pantallas.js';

const leaf = new THREE.SphereGeometry(1, 10, 7);

export function planta(g, m, x, z, size = 1, square = false, y = 0) {
  const pot = pivot(g, x, y, z);
  if (square) rounded(pot, m.cream, 0, .33, 0, 1.25, .66, 1.16, .07);
  else cylinder(pot, m.pot, 0, .28, 0, .43, .56, .36);
  cylinder(pot, m.soil, 0, square ? .67 : .565, 0, square ? .48 : .375, .026);
  for (let i = 0; i < 11; i++) {
    const angle = i * 2.4, height = .68 + (i % 5) * .16;
    const branch = pivot(pot, 0, .55, 0, angle);
    branch.rotation.x = .23 + (i % 4) * .23;
    cylinder(branch, m.leaf[0], 0, height / 2, 0, .014, height);
    const blade = mesh(branch, leaf, m.leaf[i % 3], 0, height, .07);
    blade.scale.set(.15 + i % 3 * .036, .38 + i % 4 * .048, .039);
    blade.rotation.x = .24;
  }
  pot.scale.setScalar(size);
}

export function lampara(g, m, x, z) {
  cylinder(g, m.ink, x, .035, z, .17, .07);
  cylinder(g, m.ink, x, 1.09, z, .024, 2.14);
  cylinder(g, m.pot, x, 2.17, z, .325, .07, .295);
  cylinder(g, m.warm, x, 2.21, z, .302, .045).castShadow = false;
}

function silla(g, m, x, z, swivel, id, floorY, angle = 0) {
  const chair = pivot(g, x, 0, z, angle);
  const upholstery = swivel ? m.blush : m.meetingPink;
  rounded(chair, upholstery, 0, .64, 0, .91, .23, .86, .104);
  rounded(chair, upholstery, 0, .99, .385, .94, .67, .192, .092).rotation.x = -.12;
  for (const side of [-1, 1]) {
    rounded(chair, upholstery, side * .45, .76, .085, .12, .22, .67, .053);
  }
  if (swivel) {
    cylinder(chair, m.ink, 0, .35, 0, .065, .53);
    for (let i = 0; i < 5; i++) {
      const base = pivot(chair, 0, 0, 0, i * Math.PI * 2 / 5);
      rounded(base, m.ink, 0, .105, .28, .055, .052, .52, .017);
      cylinder(base, m.ink, 0, .06, .49, .056, .062);
    }
  } else {
    for (const xx of [-.34, .34]) for (const zz of [-.31, .32]) {
      rounded(chair, m.wine, xx, .29, zz, .105, .58, .105, .032);
    }
  }
  if (id) {
    chair.userData.motionSeat = `4-${id}`;
    return {id: chair.userData.motionSeat, position: [x, z], angle, height: floorY + .755};
  }
}

export function archivo(g, m, x, z, id) {
  const cabinet = pivot(g, x, 0, z);
  cabinet.name = `Archivero Tinta Rosa · ${id}`;
  cabinet.userData.archivero = id;
  rounded(cabinet, m.ink, 0, .056, 0, .92, .11, .82);
  rounded(cabinet, m.cream, 0, .93, 0, 1.02, 1.77, .97, .051);
  for (let i = 0; i < 3; i++) {
    const y = .37 + i * .54;
    rounded(cabinet, m.drawers, 0, y, .495, .94, .515, .042, .027);
    rounded(cabinet, m.ink, 0, y + .08, .529, .27, .031, .039, .014);
  }
  rounded(cabinet, m.rose, .02, 1.836, .025, .46, .033, .38, .014);
  rounded(cabinet, m.paper, .02, 1.859, .025, .41, .018, .34, .01);
}

export function estacion(g, m, displays, x, z, id, floorY, makeAgendaGroup, privateOffice = false) {
  const desk = pivot(g, x, 0, z);
  rounded(desk, m.cream, 0, 1.13, 0, 3.18, .13, 1.34, .054);
  for (const xx of [-1.48, 1.48]) for (const zz of [-.54, .54]) {
    rounded(desk, privateOffice ? m.drawers : m.ink, xx, .54, zz, .075, 1.08, .075, .015);
  }
  for (const [i, dx] of [-.69, .69].entries()) {
    const monitor = pivot(desk, dx, 0, -.36, i === 0 ? .055 : -.055);
    rounded(monitor, m.ink, 0, 1.219, 0, .47, .037, .29, .015);
    rounded(monitor, m.ink, 0, 1.39, 0, .07, .32, .066, .014);
    display(i === 0 ? makeAgendaGroup(monitor, id) : monitor,
      m.ink, displays[i], 0, 1.845, .009, 1.32, .79);
  }
  rounded(desk, m.paper, -.23, 1.213, .29, .92, .027, .26, .021);
  for (const y of [.222, .281, .34]) rounded(desk, m.drawers, -.23, 1.231, y, .81, .008, .013, .003);
  rounded(desk, m.paper, .48, 1.221, .3, .17, .05, .26, .034);
  return silla(g, m, x, z + (privateOffice ? 1.54 : 1.66), true, privateOffice ? null : id, floorY);
}

function rug(g, m, x, z, width, depth, pile, binding) {
  // Thick rounded corners use a flat extrusion so the pile can stay thin.
  const w = width / 2, d = depth / 2, r = .45;
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d - r);
  shape.quadraticCurveTo(w, d, w - r, d);
  shape.lineTo(-w + r, d);
  shape.quadraticCurveTo(-w, d, -w, d - r);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);
  const edge = mesh(g, new THREE.ExtrudeGeometry(shape, {depth: .014, bevelEnabled: false}), binding, x, .004, z);
  edge.rotation.x = -Math.PI / 2;
  const surface = mesh(g, new THREE.ShapeGeometry(shape), pile, x, .019, z);
  surface.rotation.x = -Math.PI / 2;
  surface.castShadow = false;
}

export function juntas(g, m, floorY) {
  const x = -5.3, z = -3.45;
  rug(g, m, x, z - .1, 10.64, 5.55, m.raspberry, m.wine);
  const table = pivot(g, x, 0, z);
  const radius = 1.18, straight = 3.07;
  const profile = new THREE.Shape();
  profile.absarc(straight, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  profile.absarc(-straight, 0, radius, Math.PI / 2, 3 * Math.PI / 2, false);
  profile.closePath();
  const top = new THREE.ExtrudeGeometry(profile, {
    depth: .10, bevelThickness: .025, bevelSize: .035, bevelSegments: 3, curveSegments: 22,
  });
  mesh(table, top, m.table, 0, 1.1, 0).rotation.x = -Math.PI / 2;
  for (const xx of [-2.58, 0, 2.58]) rounded(table, m.table, xx, .57, 0, 1.01, 1.05, 1.01, .13);
  rounded(table, m.ink, -1.42, 1.24, -.28, .99, .054, .69, .029).rotation.y = -.11;
  rounded(table, m.paper, -1.41, 1.278, -.3, .92, .022, .6, .014).rotation.y = -.11;
  for (const [xx, zz, turn] of [[2.5, .49, .22], [2.92, .29, -.22]]) {
    rounded(table, m.rose, xx, 1.23, zz, .43, .014, .31, .007).rotation.y = turn;
  }

  const ringRadius = 1.8, ringY = 3.54;
  const core = new THREE.MeshBasicMaterial({color: '#fff8f3', toneMapped: false});
  for (const [y, material, tube] of [[ringY - .053, m.led, .049], [ringY, core, .059]]) {
    const ring = mesh(table, new THREE.TorusGeometry(ringRadius, tube, 12, 112), material, 0, y, 0);
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = false;
  }
  const haloRadius = 2.08;
  const glowMap = canvasTexture(512, 512, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    glow.addColorStop(0, 'rgba(255,115,163,0)');
    glow.addColorStop((ringRadius - .24) / haloRadius, 'rgba(255,115,163,0)');
    glow.addColorStop(ringRadius / haloRadius, 'rgba(255,132,177,.64)');
    glow.addColorStop(1, 'rgba(255,115,163,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
  const halo = mesh(table, new THREE.PlaneGeometry(2 * haloRadius, 2 * haloRadius),
    new THREE.MeshBasicMaterial({map: glowMap, transparent: true, depthWrite: false, toneMapped: false}),
    0, ringY, 0);
  halo.rotation.x = -Math.PI / 2;
  for (const angle of [Math.PI / 6, 5 * Math.PI / 6, 3 * Math.PI / 2]) {
    cylinder(table, m.wire, 1.8 * Math.cos(angle), 3.86, 1.8 * Math.sin(angle), .009, .63).castShadow = false;
  }
  return [[-8.78, 'mateo'], [-6.48, null], [-4.16, null], [-1.82, 'tr-cm']]
    .map(([xx, id]) => silla(g, m, xx, -5.59, false, id, floorY, Math.PI)).filter(Boolean);
}

export function puf(g, m, x, z) {
  const profile = [[0, .025], [.42, .025], [.53, .07], [.57, .17],
    [.55, .34], [.48, .50], [.43, .55], [.29, .59], [0, .59]];
  return mesh(g, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32), m.rose, x, 0, z);
}

export function lounge(g, m) {
  const x = -1.75, z = 5.55;
  rug(g, m, x, 6.53, 8.15, 4.12, m.lounge, m.drawers);
  rounded(g, m.rose, x, .38, z, 6.1, .63, 1.79, .19);
  for (const dx of [-2.72, 2.72]) rounded(g, m.table, x + dx, .62, z, .52, 1.16, 1.9, .17);
  for (const dx of [-1.67, 0, 1.67]) {
    rounded(g, m.rose, x + dx, .95, z - .68, 1.65, .89, .48, .18).rotation.x = -.14;
    rounded(g, m.sofa, x + dx, .53, z + .18, 1.65, .37, 1.32, .16);
  }
  for (const [dx, tilt] of [[-1.75, -.15], [1.73, .23]]) {
    const pillow = rounded(g, m.cream, x + dx, .97, z - .34, .77, .66, .245, .12);
    pillow.rotation.set(-.35, 0, tilt);
  }
  rounded(g, m.drawers, x, .16, 7.38, 2.56, .30, .92, .13);
  rounded(g, m.cream, x, .42, 7.38, 3.11, .24, 1.33, .115);
  rounded(g, m.table, x - .59, .57, 7.39, .86, .07, .57, .027).rotation.y = -.14;
  planta(g, m, x + .64, 7.27, .41, false, .54);
}
